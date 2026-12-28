"""LoRA fine-tuning of a small instruction model to output argument maps as JSON.

Only the LoRA adapter (a few MB) is trained and saved; the base model stays frozen. Loss is computed on the
assistant's JSON only, not on the prompt. Params, loss and the eval score are logged to MLflow.

  python train_lora.py --data data/seed.jsonl                     # default: Qwen2.5-0.5B-Instruct
  python train_lora.py --smoke                                    # a few CPU steps to check the pipeline
Evaluation: the share of held-out passages for which the model returns a map that parses and validates,
and the node-type F1 against the reference map.
"""
from __future__ import annotations

import argparse
import json
import os
import random
import time
from pathlib import Path

import torch
from peft import LoraConfig, get_peft_model
from transformers import AutoModelForCausalLM, AutoTokenizer

from argmap.parse import parse_map
from argmap.prompt import messages

os.environ.setdefault("MLFLOW_TRACKING_URI", "sqlite:///mlflow.db")


def load(path):
    return [json.loads(l) for l in Path(path).open()]


def encode(tok, ex, max_len):
    answer = json.dumps(ex["map"], ensure_ascii=False)
    prompt_ids = tok.apply_chat_template(messages(ex["passage"]), add_generation_prompt=True, tokenize=True)
    full_ids = tok.apply_chat_template(messages(ex["passage"], answer), tokenize=True)
    if hasattr(prompt_ids, "input_ids"):
        prompt_ids, full_ids = prompt_ids["input_ids"], full_ids["input_ids"]
    full_ids = full_ids[:max_len]
    labels = [-100] * min(len(prompt_ids), len(full_ids)) + full_ids[len(prompt_ids):]
    return torch.tensor(full_ids), torch.tensor(labels[: len(full_ids)])


def node_f1(pred, ref):
    """F1 over (type) counts: a cheap structural agreement score between two maps."""
    from collections import Counter
    p, r = Counter(n.type for n in pred.nodes), Counter(n["type"] for n in ref["nodes"])
    tp = sum((p & r).values())
    prec, rec = tp / max(1, sum(p.values())), tp / max(1, sum(r.values()))
    return 0.0 if tp == 0 else 2 * prec * rec / (prec + rec)


@torch.no_grad()
def evaluate(model, tok, examples, max_new_tokens):
    model.eval()
    valid, f1s = 0, []
    for ex in examples:
        ids = tok.apply_chat_template(messages(ex["passage"]), add_generation_prompt=True, return_tensors="pt")
        if hasattr(ids, "input_ids"):
            ids = ids["input_ids"]
        out = model.generate(ids, max_new_tokens=max_new_tokens, do_sample=False, pad_token_id=tok.eos_token_id)
        text = tok.decode(out[0, ids.shape[1]:], skip_special_tokens=True)
        try:
            amap = parse_map(text)
            valid += 1
            f1s.append(node_f1(amap, ex["map"]))
        except ValueError:
            f1s.append(0.0)
    model.train()
    return {"valid_json_rate": valid / max(1, len(examples)), "node_type_f1": sum(f1s) / max(1, len(f1s))}


def main(a):
    random.seed(a.seed)
    torch.manual_seed(a.seed)
    data = load(a.data)
    random.shuffle(data)
    n_eval = max(1, int(len(data) * a.eval_frac))
    eval_set, train_set = data[:n_eval], data[n_eval:]

    tok = AutoTokenizer.from_pretrained(a.model)
    model = AutoModelForCausalLM.from_pretrained(a.model, torch_dtype=torch.float32)
    model = get_peft_model(model, LoraConfig(r=a.rank, lora_alpha=2 * a.rank, lora_dropout=0.05, task_type="CAUSAL_LM",
                                             target_modules=["q_proj", "k_proj", "v_proj", "o_proj"]))
    trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
    total = sum(p.numel() for p in model.parameters())
    print(f"trainable params {trainable:,} of {total:,} ({100 * trainable / total:.2f}%)")

    encoded = [encode(tok, ex, a.max_len) for ex in train_set]
    opt = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=a.lr)

    run = None
    if a.mlflow:
        import mlflow
        mlflow.set_experiment("philosophy-argument-maps")
        run = mlflow.start_run(run_name=a.run_name)
        mlflow.log_params({k: v for k, v in vars(a).items() if k not in ("mlflow",)} | {"trainable_params": trainable})

    before = evaluate(model, tok, eval_set, a.max_new_tokens) if a.eval_before else None
    t, step = time.time(), 0
    model.train()
    for epoch in range(a.epochs):
        random.shuffle(encoded)
        for ids, labels in encoded:
            loss = model(input_ids=ids[None], labels=labels[None]).loss / a.grad_accum
            loss.backward()
            step += 1
            if step % a.grad_accum == 0:
                opt.step()
                opt.zero_grad()
            if step % 5 == 0:
                print(f"epoch {epoch} step {step} loss {loss.item() * a.grad_accum:.4f}")
                if run:
                    mlflow.log_metric("train_loss", loss.item() * a.grad_accum, step=step)
            if a.max_steps and step >= a.max_steps:
                break
        if a.max_steps and step >= a.max_steps:
            break
    train_s = time.time() - t
    after = evaluate(model, tok, eval_set, a.max_new_tokens)
    result = {"model": a.model, "lora_rank": a.rank, "train_examples": len(train_set), "eval_examples": len(eval_set),
              "steps": step, "train_seconds": round(train_s, 1), "smoke_test": a.smoke, "before": before, "after": after}
    print(json.dumps(result, indent=2))
    if run:
        mlflow.log_metrics({f"eval_{k}": v for k, v in after.items()})
        mlflow.end_run()
    Path("results").mkdir(exist_ok=True)
    Path(f"results/lora{'_smoke' if a.smoke else ''}.json").write_text(json.dumps(result, indent=2))
    if not a.smoke:
        model.save_pretrained(a.output)
        tok.save_pretrained(a.output)
        print("adapter saved to", a.output)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="Qwen/Qwen2.5-0.5B-Instruct")
    ap.add_argument("--data", default="data/seed.jsonl")
    ap.add_argument("--output", default="checkpoints/argmap-lora")
    ap.add_argument("--rank", type=int, default=16)
    ap.add_argument("--lr", type=float, default=2e-4)
    ap.add_argument("--epochs", type=int, default=3)
    ap.add_argument("--grad-accum", type=int, default=4)
    ap.add_argument("--max-len", type=int, default=768)
    ap.add_argument("--max-new-tokens", type=int, default=512)
    ap.add_argument("--max-steps", type=int, default=0)
    ap.add_argument("--eval-frac", type=float, default=0.2)
    ap.add_argument("--eval-before", action="store_true")
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--run-name", default=None)
    ap.add_argument("--no-mlflow", dest="mlflow", action="store_false")
    ap.add_argument("--smoke", action="store_true")
    a = ap.parse_args()
    if a.smoke:
        a.max_steps, a.max_new_tokens, a.grad_accum = a.max_steps or 8, 128, 1
    main(a)
