"""Fine-tune a multilingual transformer to name a passage's school of thought.

Trains on the `train` books in books.yaml and evaluates on the held-out `test` books, the same split as
the TF-IDF baseline, so the two are directly comparable. Runs are logged to MLflow when it is installed.

  python train_transformer.py                                    # xlm-roberta-base, full run (GPU recommended)
  python train_transformer.py --smoke                            # tiny CPU run to check the pipeline end to end
  python train_transformer.py --model distilbert-base-multilingual-cased --epochs 3
"""
from __future__ import annotations

import argparse
import os
import random
import time
from collections import Counter

import numpy as np
import torch
from torch.utils.data import Dataset
from transformers import (AutoModelForSequenceClassification, AutoTokenizer, DataCollatorWithPadding, Trainer,
                          TrainingArguments, set_seed)

from common import book_votes, load_passages, save, scores, split

os.environ.setdefault("MLFLOW_EXPERIMENT_NAME", "philosophy-school-classifier")
os.environ.setdefault("MLFLOW_TRACKING_URI", "sqlite:///mlflow.db")  # `mlflow ui --backend-store-uri sqlite:///mlflow.db`


class Passages(Dataset):
    def __init__(self, rows, tok, label2id, max_len):
        self.enc = tok([r["text"] for r in rows], truncation=True, max_length=max_len)
        self.labels = [label2id[r["label"]] for r in rows]

    def __len__(self):
        return len(self.labels)

    def __getitem__(self, i):
        return {**{k: v[i] for k, v in self.enc.items()}, "labels": self.labels[i]}


class WeightedTrainer(Trainer):
    """Cross-entropy weighted by inverse class frequency (rationalism has far fewer passages)."""

    def __init__(self, *a, class_weights=None, **kw):
        super().__init__(*a, **kw)
        self.class_weights = class_weights

    def compute_loss(self, model, inputs, return_outputs=False, **kw):
        labels = inputs.pop("labels")
        out = model(**inputs)
        loss = torch.nn.functional.cross_entropy(out.logits, labels, weight=self.class_weights.to(out.logits.device))
        return (loss, out) if return_outputs else loss


def sample(rows, n, seed):
    if not n or n >= len(rows):
        return rows
    rng = random.Random(seed)
    return rng.sample(rows, n)


def main(a):
    set_seed(a.seed)
    rows = load_passages()
    labels = sorted({r["label"] for r in rows})
    label2id = {l: i for i, l in enumerate(labels)}
    train, test = split(rows)
    train, test = sample(train, a.max_train, a.seed), sample(test, a.max_test, a.seed)

    tok = AutoTokenizer.from_pretrained(a.model)
    model = AutoModelForSequenceClassification.from_pretrained(
        a.model, num_labels=len(labels), id2label=dict(enumerate(labels)), label2id=label2id)
    tr_ds, te_ds = (Passages(x, tok, label2id, a.max_len) for x in (train, test))

    counts = Counter(r["label"] for r in train)
    weights = torch.tensor([len(train) / (len(labels) * counts[l]) for l in labels], dtype=torch.float)

    report = ["mlflow"] if a.mlflow else []
    steps = int(len(tr_ds) / a.batch * a.epochs) + 1
    warmup = max(1, int(0.06 * steps))  # 6% linear warm-up
    args = TrainingArguments(
        output_dir=a.output, num_train_epochs=a.epochs, learning_rate=a.lr, weight_decay=0.01, warmup_steps=warmup,
        per_device_train_batch_size=a.batch, per_device_eval_batch_size=a.batch * 2, eval_strategy="no",
        save_strategy="no", logging_steps=10, report_to=report, run_name=a.run_name, seed=a.seed,
        fp16=torch.cuda.is_available(), dataloader_num_workers=0,
    )
    trainer = WeightedTrainer(model=model, args=args, train_dataset=tr_ds,
                              data_collator=DataCollatorWithPadding(tok), class_weights=weights)
    t = time.time()
    trainer.train()
    train_s = time.time() - t
    logits = trainer.predict(te_ds).predictions
    preds = [labels[i] for i in np.argmax(logits, axis=-1)]

    result = {
        "model": a.model, "smoke_test": a.smoke, "epochs": a.epochs, "max_len": a.max_len, "lr": a.lr,
        "train_passages": len(train), "test_passages": len(test), "train_seconds": round(train_s, 1),
        "device": "cuda" if torch.cuda.is_available() else "cpu",
        **scores([r["label"] for r in test], preds, labels), "book_level": book_votes(test, preds),
    }
    if a.mlflow:
        import mlflow
        mlflow.log_metrics({"test_accuracy": result["accuracy"], "test_macro_f1": result["macro_f1"],
                            "test_books_correct": result["book_level"]["correct"]})
        mlflow.end_run()
    if not a.smoke:
        trainer.save_model(a.output)
        tok.save_pretrained(a.output)
    print(f"accuracy {result['accuracy']}  macro-F1 {result['macro_f1']}  "
          f"books {result['book_level']['correct']}/{result['book_level']['books']}  ({train_s:.0f}s training)")
    print("saved", save("transformer_smoke" if a.smoke else "transformer", result))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="xlm-roberta-base")
    ap.add_argument("--epochs", type=float, default=3)
    ap.add_argument("--lr", type=float, default=2e-5)
    ap.add_argument("--batch", type=int, default=16)
    ap.add_argument("--max-len", type=int, default=256)
    ap.add_argument("--max-train", type=int, default=0, help="sample this many training passages (0 = all)")
    ap.add_argument("--max-test", type=int, default=0)
    ap.add_argument("--seed", type=int, default=13)
    ap.add_argument("--output", default="checkpoints/school-classifier")
    ap.add_argument("--run-name", default=None)
    ap.add_argument("--no-mlflow", dest="mlflow", action="store_false")
    ap.add_argument("--smoke", action="store_true", help="tiny CPU run: 240 train / 120 test passages, 1 epoch")
    a = ap.parse_args()
    if a.smoke:
        a.max_train, a.max_test, a.epochs, a.max_len, a.batch = a.max_train or 240, a.max_test or 120, 1, 128, 8
    main(a)
