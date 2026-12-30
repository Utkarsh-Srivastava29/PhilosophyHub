"""LoRA fine-tuning of a small instruction model to output argument maps as JSON.

Only the LoRA adapter (a few MB) is trained and saved; the base model stays frozen. Loss is computed on the
assistant's JSON only, not on the prompt. Params, loss and scores are logged to MLflow.

Data: data/train.jsonl and data/dev.jsonl (built by data/build_dataset.py from held-apart arguments) and the
hand-written test set data/seed.jsonl, which is never trained on. The rule-based mapper is scored on the same
test set, so the result says directly whether the model beats it.

  python data/build_dataset.py && python train_lora.py     # full run (GPU: about 10 minutes on a T4)
  python train_lora.py --smoke                             # a few CPU steps to check the pipeline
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
from transformers import AutoModelForCausalLM, AutoTokenizer, get_linear_schedule_with_warmup

from argmap.heuristic import heuristic_map
from argmap.metrics import average, score
from argmap.parse import parse_map
from argmap.prompt import messages

os.environ.setdefault("MLFLOW_TRACKING_URI", "sqlite:///mlflow.db")


def load(path, limit=0):
    rows = [json.loads(l) for l in Path(path).open()]
    return rows[:limit] if limit else rows


def encode(tok, ex, max_len):
    answer = json.dumps(ex["map"], ensure_ascii=False)
    prompt_ids = tok.apply_chat_template(messages(ex["passage"]), add_generation_prompt=True, tokenize=True)
    full_ids = tok.apply_chat_template(messages(ex["passage"], answer), tokenize=True)
    if hasattr(prompt_ids, "input_ids"):
        prompt_ids, full_ids = prompt_ids["input_ids"], full_ids["input_ids"]
    full_ids = full_ids[:max_len]
    labels = [-100] * min(len(prompt_ids), len(full_ids)) + full_ids[len(prompt_ids):]
    return torch.tensor(full_ids), torch.tensor(labels[: len(full_ids)])


@torch.no_grad()
def evaluate(model, tok, examples, max_new_tokens, device):
    model.eval()
    valid, rows = 0, []
    for ex in examples:
        ids = tok.apply_chat_template(messages(ex["passage"]), add_generation_prompt=True, return_tensors="pt")
        if hasattr(ids, "input_ids"):
            ids = ids["input_ids"]
        ids = ids.to(device)
        out = model.generate(ids, attention_mask=torch.ones_like(ids), max_new_tokens=max_new_tokens,
                             do_sample=False, pad_token_id=tok.eos_token_id)
        text = tok.decode(out[0, ids.shape[1]:], skip_special_tokens=True)
        try:
            amap = parse_map(text)
            valid += 1
        except ValueError:
            amap = None
        rows.append(score(amap, ex["map"]))
    model.train()
    return {"valid_json_rate": round(valid / max(1, len(examples)), 4), **average(rows)}


def rules(examples):
    return {"valid_json_rate": 1.0, **average([score(heuristic_map(x["passage"]), x["map"]) for x in examples])}


def main(a):
    random.seed(a.seed)
    torch.manual_seed(a.seed)
    train_set = load(a.train, a.limit)
    dev_set, test_set = load(a.dev, a.eval_limit), load(a.test, a.eval_limit)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    dtype = torch.bfloat16 if device == "cuda" and torch.cuda.is_bf16_supported() else torch.float32
    print(f"device {device}, dtype {dtype}; train {len(train_set)}, dev {len(dev_set)}, test {len(test_set)}")

    tok = AutoTokenizer.from_pretrained(a.model)
    model = AutoModelForCausalLM.from_pretrained(a.model, torch_dtype=dtype).to(device)
    model = get_peft_model(model, LoraConfig(r=a.rank, lora_alpha=2 * a.rank, lora_dropout=0.05, task_type="CAUSAL_LM",
                                             target_modules=["q_proj", "k_proj", "v_proj", "o_proj",
                                                             "gate_proj", "up_proj", "down_proj"]))
    trainable = sum(p.numel() for p in model.parameters() if p.requires_grad)
    total = sum(p.numel() for p in model.parameters())
    print(f"trainable params {trainable:,} of {total:,} ({100 * trainable / total:.2f}%)")

    encoded = [encode(tok, ex, a.max_len) for ex in train_set]
    opt = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=a.lr, weight_decay=0.0)
    total_updates = a.max_steps // a.grad_accum if a.max_steps else (len(encoded) * a.epochs) // a.grad_accum
    sched = get_linear_schedule_with_warmup(opt, max(1, int(0.05 * total_updates)), max(1, total_updates))

    run = None
    if a.mlflow:
        import mlflow
        mlflow.set_experiment("philosophy-argument-maps")
        run = mlflow.start_run(run_name=a.run_name)
        mlflow.log_params({k: v for k, v in vars(a).items() if k != "mlflow"}
                          | {"trainable_params": trainable, "device": device})

    baseline = {"dev": rules(dev_set), "test": rules(test_set)}
    before = evaluate(model, tok, test_set, a.max_new_tokens, device) if a.eval_before else None
    t, step, history = time.time(), 0, []
    model.train()
    for epoch in range(a.epochs):
        random.shuffle(encoded)
        for ids, labels in encoded:
            loss = model(input_ids=ids[None].to(device), labels=labels[None].to(device)).loss / a.grad_accum
            loss.backward()
            step += 1
            if step % a.grad_accum == 0:
                torch.nn.utils.clip_grad_norm_([p for p in model.parameters() if p.requires_grad], 1.0)
                opt.step()
                sched.step()
                opt.zero_grad()
            if step % 20 == 0 or a.smoke:
                print(f"epoch {epoch} step {step} loss {loss.item() * a.grad_accum:.4f}")
                if run:
                    mlflow.log_metric("train_loss", loss.item() * a.grad_accum, step=step)
            if a.max_steps and step >= a.max_steps:
                break
        dev = evaluate(model, tok, dev_set, a.max_new_tokens, device)
        history.append({"epoch": epoch + 1, **dev})
        print(f"epoch {epoch + 1} dev: {dev}")
        if run:
            mlflow.log_metrics({f"dev_{k}": v for k, v in dev.items()}, step=epoch + 1)
        if a.max_steps and step >= a.max_steps:
            break
    train_s = time.time() - t
    test = evaluate(model, tok, test_set, a.max_new_tokens, device)
    result = {"model": a.model, "lora_rank": a.rank, "device": device, "train_examples": len(train_set),
              "dev_examples": len(dev_set), "test_examples": len(test_set), "steps": step,
              "train_seconds": round(train_s, 1), "smoke_test": a.smoke, "dev_by_epoch": history,
              "test": test, "test_before_training": before, "rules": baseline,
              "beats_rules_on_test": test["node_match_f1"] > baseline["test"]["node_match_f1"]
              and test["edge_f1"] > baseline["test"]["edge_f1"]}
    print(json.dumps({k: result[k] for k in ("test", "rules", "beats_rules_on_test")}, indent=2))
    if run:
        mlflow.log_metrics({f"test_{k}": v for k, v in test.items()}
                           | {f"rules_test_{k}": v for k, v in baseline["test"].items()})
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
    ap.add_argument("--train", default="data/train.jsonl")
    ap.add_argument("--dev", default="data/dev.jsonl")
    ap.add_argument("--test", default="data/seed.jsonl", help="hand-written maps, never trained on")
    ap.add_argument("--output", default="checkpoints/argmap-lora")
    ap.add_argument("--rank", type=int, default=16)
    ap.add_argument("--lr", type=float, default=2e-4)
    ap.add_argument("--epochs", type=int, default=3)
    ap.add_argument("--grad-accum", type=int, default=8)
    ap.add_argument("--max-len", type=int, default=1024)
    ap.add_argument("--max-new-tokens", type=int, default=600)
    ap.add_argument("--max-steps", type=int, default=0)
    ap.add_argument("--limit", type=int, default=0, help="use only this many training passages (0 = all)")
    ap.add_argument("--eval-limit", type=int, default=0, help="score only this many dev and test passages")
    ap.add_argument("--eval-before", action="store_true", help="also score the base model before training")
    ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--run-name", default=None)
    ap.add_argument("--no-mlflow", dest="mlflow", action="store_false")
    ap.add_argument("--smoke", action="store_true")
    a = ap.parse_args()
    if a.smoke:
        a.max_steps, a.max_new_tokens, a.grad_accum = a.max_steps or 6, 96, 1
        a.limit, a.eval_limit, a.epochs = a.limit or 12, a.eval_limit or 2, 1
    main(a)
