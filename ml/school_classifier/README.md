# School-of-thought classifier

Given a passage of philosophy, name the school of thought it comes from. A multilingual transformer
(XLM-RoBERTa) is fine-tuned on passages from Project Gutenberg books and tested on **books it never
saw**, against a TF-IDF baseline.

> Status: in progress. The fine-tuned transformer now beats the TF-IDF baseline on unseen books
> (55.1% vs 51.0% accuracy, 5 of 6 books vs 4 of 6). Next: a GPU run and more authors per school.

## Data

`books.yaml` lists 23 public-domain books in six schools, by 14 authors. Each school has at least
three books. One book per school is held out as the test set (`split: test`), and no test book is
used in training.

| School | Training books | Held-out test book |
|---|---|---|
| Ancient Greek | Plato: Republic, Apology, Symposium; Aristotle: Nicomachean Ethics | Aristotle: Politics |
| Stoicism | Marcus Aurelius: Meditations; Epictetus: Discourses | Seneca: Morals |
| Rationalism | Descartes: Discourse on Method, Principles | Spinoza: Ethics |
| Empiricism | Locke: Essay; Hume: Treatise, Enquiry | Berkeley: Principles of Human Knowledge |
| German idealism | Kant: three works; Hegel: Logic | Hegel: Philosophy of Mind |
| Social contract | Hobbes: Leviathan; Locke: Second Treatise | Rousseau: Social Contract |

`data.py` downloads the books and strips the Project Gutenberg header, footer and preface. It then cuts
each book into ~200-word passages along paragraph breaks, with at most 400 passages per book:
7,156 passages in total, 4,974 for training and 2,182 for testing.

## Results on unseen books

| Model | Passage accuracy | Macro-F1 | Test books correct (majority vote) |
|---|---|---|---|
| TF-IDF (1–2-grams) + logistic regression | 51.0% | 0.474 | 4 / 6 |
| XLM-RoBERTa base, 2 epochs, 192 tokens (first run) | 49.7% | 0.470 | 4 / 6 |
| **XLM-RoBERTa base, 3 epochs, 256 tokens** | **55.1%** | **0.507** | **5 / 6** |

TF-IDF leave-one-book-out (every book held out once): 60.4% passage accuracy, macro-F1 0.538, 17 of 23 books.

Per-class F1 for the best transformer run:

| School | F1 |
|---|---|
| German idealism | 0.83 |
| Ancient Greek | 0.58 |
| Rationalism | 0.56 |
| Stoicism | 0.55 |
| Empiricism | 0.41 |
| Social contract | 0.11 |

**What the numbers show**
- **Longer inputs fixed Spinoza.** With 256-token passages and a third epoch the transformer now
  places Spinoza's *Ethics* in rationalism (TF-IDF still calls it empiricism), and rationalism F1 rose
  from 0.34 to 0.56. Rousseau is still read as *ancient Greek* by both models.
- **Earlier, both models missed the same two books.** Spinoza came out as *empiricism* and Rousseau as
  *ancient Greek*. The only rationalist training data is Descartes (264 passages), so the models learn
  Descartes's voice more than rationalism as a school. Rousseau's style is far from Hobbes and Locke.
- **Author style leaks into school.** Books by an author who is also in training (Hume, Kant, Plato)
  score 80–98%. A school with a new author scores much lower. Telling unseen authors apart is the real
  test, and it is hard.
- **The transformer runs are still small.** The best run used 3 epochs on CPU with 256-token inputs
  and no tuning (91 minutes). The next steps, in order:
  1. a GPU run with longer inputs and more epochs
  2. more authors per school (Leibniz and Malebranche for rationalism; Cicero and the Stoic fragments
     for stoicism)
  3. balancing passages per author, not just per book
  4. testing cross-lingual transfer on the German Leibniz text (Gutenberg 39441), which is left out today

## Run

```bash
pip install -r requirements.txt
python data.py                       # download books, build data/passages.jsonl
python baseline_tfidf.py             # baseline + leave-one-book-out -> results/tfidf.json
python train_transformer.py --smoke  # 1-minute CPU check of the whole pipeline
python train_transformer.py          # full run (GPU recommended) -> results/transformer.json
mlflow ui --backend-store-uri sqlite:///mlflow.db
```

The run above used `--epochs 2 --max-len 192 --batch 16`. Training uses class-weighted cross-entropy,
because the schools have different amounts of text. Each run logs its parameters, training loss and test
accuracy, macro-F1 and books correct to MLflow.
