"""Writes the two Kaggle notebooks and their kernel-metadata.json files.

  python ml/kaggle/make_notebooks.py                     # metadata ids use YOUR_KAGGLE_USERNAME
  python ml/kaggle/make_notebooks.py --user alice        # ready for `kaggle kernels push`
"""
import argparse
import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPO = "https://github.com/Utkarsh-Srivastava29/PhilosophyHub.git"


def md(text):
    return {"cell_type": "markdown", "metadata": {}, "source": text.strip("\n").splitlines(keepends=True)}


def code(text):
    return {"cell_type": "code", "metadata": {}, "execution_count": None, "outputs": [],
            "source": text.strip("\n").splitlines(keepends=True)}


def notebook(cells):
    return {"nbformat": 4, "nbformat_minor": 5, "cells": cells,
            "metadata": {"kernelspec": {"name": "python3", "display_name": "Python 3", "language": "python"},
                         "language_info": {"name": "python"},
                         "kaggle": {"accelerator": "nvidiaTeslaT4", "isInternetEnabled": True, "isGpuEnabled": True}}}


SETUP = f"""
import os, socket, shutil
# Kaggle turns off internet and GPUs for accounts that are not phone-verified. Stop early with a clear message.
try:
    socket.create_connection(("github.com", 443), timeout=5).close()
except OSError:
    raise SystemExit("No internet. Turn on Settings > Internet (needs a phone-verified Kaggle account), then run again.")
if not shutil.which("nvidia-smi"):
    print("WARNING: no GPU. Choose Settings > Accelerator > GPU T4 x1 (needs phone verification); on CPU this takes hours.")
else:
    !nvidia-smi --query-gpu=name,memory.total --format=csv
if not os.path.exists("/kaggle/working/PhilosophyHub"):
    !git clone --depth 1 {REPO} /kaggle/working/PhilosophyHub
"""

SCHOOL = notebook([
    md("""
# PhilosophyHub: school-of-thought classifier on a GPU

Fine-tunes **XLM-RoBERTa** (multilingual transformer) to name a passage's school of thought, and compares it
with the **TF-IDF + logistic regression** baseline on **six books never seen in training**.

**Before you run:** Settings (right panel) → Accelerator **GPU T4 x1** (or P100), and **Internet on**
(needs a phone-verified Kaggle account). Then *Run all*. It takes about 20–30 minutes.

Outputs (in the *Output* tab): `results/` (scores as JSON), `mlflow.db` (experiment log) and the trained
model `school-classifier.zip`.
"""),
    code(SETUP + "%cd /kaggle/working/PhilosophyHub/ml/school_classifier\n!pip install -q mlflow"),
    md("## 1. Build the dataset\nDownloads the 23 public-domain books from Project Gutenberg and cuts them into ~200-word passages."),
    code("!python data.py\n!wc -l data/passages.jsonl"),
    md("## 2. Baseline: TF-IDF + logistic regression\nFixed split (6 unseen books) and leave-one-book-out."),
    code("!python baseline_tfidf.py"),
    md("## 3. Fine-tune XLM-RoBERTa\nSame split as the baseline. Mixed precision is turned on automatically on the GPU."),
    code("""
EPOCHS, MAX_LEN, BATCH, LR = 5, 320, 32, 2e-5
!python train_transformer.py --model xlm-roberta-base --epochs {EPOCHS} --max-len {MAX_LEN} --batch {BATCH} --lr {LR} --run-name kaggle-xlmr-base
"""),
    md("## 4. Compare on the unseen books"),
    code("""
import json
t = json.load(open("results/tfidf.json"))
x = json.load(open("results/transformer.json"))
rows = [
    ("TF-IDF + logistic regression", t["fixed_split"]["accuracy"], t["fixed_split"]["macro_f1"],
     f'{t["fixed_split"]["book_level"]["correct"]}/{t["fixed_split"]["book_level"]["books"]}'),
    (f'XLM-R ({x["epochs"]:g} epochs, {x["device"]})', x["accuracy"], x["macro_f1"],
     f'{x["book_level"]["correct"]}/{x["book_level"]["books"]}'),
]
print(f'{"model":38} {"accuracy":>9} {"macro-F1":>9} {"books":>6}')
for r in rows:
    print(f"{r[0]:38} {r[1]:9.3f} {r[2]:9.3f} {r[3]:>6}")
better = x["macro_f1"] > t["fixed_split"]["macro_f1"]
print("\\nXLM-R", "BEATS" if better else "does not beat", "the TF-IDF baseline on macro-F1.")
"""),
    md("## 5. Save the outputs\nDownload them from the *Output* tab, or keep this notebook version as a record."),
    code("""
!mkdir -p /kaggle/working/output
!cp -r results mlflow.db /kaggle/working/output/
!cd checkpoints && zip -qr /kaggle/working/output/school-classifier.zip school-classifier
!ls -lh /kaggle/working/output
"""),
    md("""
### Optional: try a bigger model
`xlm-roberta-large` usually scores higher but needs about 3× longer; lower the batch size to fit in memory:

```
!python train_transformer.py --model xlm-roberta-large --epochs 3 --max-len 320 --batch 8 --lr 1e-5 --run-name kaggle-xlmr-large
```
"""),
])

ARGMAP = notebook([
    md("""
# PhilosophyHub: LoRA argument mapper on a GPU

LoRA fine-tuning of **Qwen2.5-0.5B-Instruct** to turn a philosophical passage into an argument map (thesis,
claims, objections, replies) as JSON. Only a small adapter (~35 MB) is trained; MLflow logs every run.

* **Train / dev:** passages written from 44 arguments in `data/topics.py` (`data/build_dataset.py`); dev
  arguments are held out of training.
* **Test:** 12 hand-written maps of famous arguments (`data/seed.jsonl`), never trained on.
* **Baseline:** the rule-based mapper that the live website uses, scored on the same passages.

**Before you run:** Settings → Accelerator **GPU T4 x1**, **Internet on**. Then *Run all* (about 15–25 minutes).
"""),
    code(SETUP + "%cd /kaggle/working/PhilosophyHub/ml/argument_maps\n!pip install -q peft mlflow"),
    md("## 1. Build the dataset"),
    code("!python data/build_dataset.py\n!head -c 700 data/train.jsonl"),
    md("## 2. Baseline: the rule-based mapper"),
    code("!python eval_rules.py data/seed.jsonl data/dev.jsonl"),
    md("## 3. LoRA fine-tuning\n`--eval-before` also scores the untrained model, to show what fine-tuning adds."),
    code("""
EPOCHS, RANK, LR = 3, 16, 2e-4
!python train_lora.py --epochs {EPOCHS} --rank {RANK} --lr {LR} --eval-before --run-name kaggle-qwen05-lora
"""),
    md("## 4. Results on the hand-written test set"),
    code("""
import json
r = json.load(open("results/lora.json"))
rows = [("rule-based mapper", r["rules"]["test"]), ("LoRA model", r["test"])]
if r.get("test_before_training"):
    rows.insert(1, ("base model, no fine-tuning", r["test_before_training"]))
keys = ["valid_json_rate", "node_type_f1", "node_match_f1", "edge_f1", "thesis_f1"]
print(f'{"":28}' + "".join(f"{k:>16}" for k in keys))
for name, s in rows:
    print(f"{name:28}" + "".join(f"{s[k]:16.3f}" for k in keys))
print("\\nLoRA model", "BEATS" if r["beats_rules_on_test"] else "does not beat", "the rule-based mapper.")
"""),
    md("## 5. Try it on your own passage"),
    code("""
import torch, sys
sys.path.insert(0, ".")
from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer
from argmap.prompt import messages
from argmap.parse import parse_map

tok = AutoTokenizer.from_pretrained("checkpoints/argmap-lora")
base = AutoModelForCausalLM.from_pretrained("Qwen/Qwen2.5-0.5B-Instruct").to("cuda")
model = PeftModel.from_pretrained(base, "checkpoints/argmap-lora").eval()

passage = ("We should not fear death. Death is simply the end of experience, and what we never experience "
           "cannot hurt us. Some say death robs us of future goods. But there is no one left to be robbed.")
ids = tok.apply_chat_template(messages(passage), add_generation_prompt=True, return_tensors="pt").to("cuda")
out = model.generate(ids, attention_mask=torch.ones_like(ids), max_new_tokens=500, do_sample=False)
amap = parse_map(tok.decode(out[0, ids.shape[1]:], skip_special_tokens=True))
print(amap.summary())
"""),
    md("## 6. Save the outputs"),
    code("""
!mkdir -p /kaggle/working/output
!cp -r results mlflow.db /kaggle/working/output/
!cd checkpoints && zip -qr /kaggle/working/output/argmap-lora.zip argmap-lora
!ls -lh /kaggle/working/output
"""),
])


def metadata(user, slug, title):
    return {"id": f"{user}/{slug}", "title": title, "code_file": "notebook.ipynb", "language": "python",
            "kernel_type": "notebook", "is_private": True, "enable_gpu": True, "enable_tpu": False,
            "enable_internet": True, "machine_shape": "NvidiaTeslaT4", "dataset_sources": [],
            "competition_sources": [], "kernel_sources": [], "model_sources": []}


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--user", default="YOUR_KAGGLE_USERNAME")
    a = ap.parse_args()
    for folder, nb, slug, title in (
        ("school-classifier", SCHOOL, "philosophyhub-school-classifier", "PhilosophyHub school classifier"),
        ("argument-maps", ARGMAP, "philosophyhub-argument-maps", "PhilosophyHub argument maps"),
    ):
        d = HERE / folder
        d.mkdir(exist_ok=True)
        (d / "notebook.ipynb").write_text(json.dumps(nb, indent=1) + "\n")
        (d / "kernel-metadata.json").write_text(json.dumps(metadata(a.user, slug, title), indent=2) + "\n")
        print("wrote", d.relative_to(HERE.parent.parent))
