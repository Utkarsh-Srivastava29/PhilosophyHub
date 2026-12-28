"""TF-IDF + logistic regression baseline, scored on held-out books.

Two evaluations:
  1. The fixed split in books.yaml (one unseen book per school), the same split the transformer uses.
  2. Leave-one-book-out: every book is held out once, trained on all the others.
"""
from __future__ import annotations

import argparse
import time

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

from common import book_votes, load_passages, save, scores, split


def model():
    return make_pipeline(
        TfidfVectorizer(sublinear_tf=True, ngram_range=(1, 2), min_df=2, max_features=200_000, strip_accents="unicode"),
        LogisticRegression(alpha=0.25, max_iter=2000, class_weight="balanced"),
    )


def main(loo: bool) -> None:
    rows = load_passages()
    labels = sorted({r["label"] for r in rows})
    train, test = split(rows)

    t = time.time()
    clf = model().fit([r["text"] for r in train], [r["label"] for r in train])
    preds = list(clf.predict([r["text"] for r in test]))
    fixed = {**scores([r["label"] for r in test], preds, labels), "book_level": book_votes(test, preds),
             "train_passages": len(train), "test_passages": len(test), "seconds": round(time.time() - t, 1)}
    print(f"fixed split: accuracy {fixed['accuracy']}  macro-F1 {fixed['macro_f1']}  "
          f"books {fixed['book_level']['correct']}/{fixed['book_level']['books']}")

    out = {"model": "tfidf-1,2gram + logistic regression", "fixed_split": fixed}
    if loo:
        per_book, y_true, y_pred = [], [], []
        for book in sorted({r["book_id"] for r in rows}):
            tr = [r for r in rows if r["book_id"] != book]
            te = [r for r in rows if r["book_id"] == book]
            p = list(model().fit([r["text"] for r in tr], [r["label"] for r in tr]).predict([r["text"] for r in te]))
            acc = sum(a == r["label"] for a, r in zip(p, te)) / len(te)
            majority = max(set(p), key=p.count)
            per_book.append({"book_id": book, "author": te[0]["author"], "label": te[0]["label"],
                             "passage_accuracy": round(acc, 4), "book_prediction": majority})
            y_true += [r["label"] for r in te]
            y_pred += p
            print(f"  held out {book:>6} {te[0]['author']:16s} {te[0]['label']:16s} acc {acc:.3f} -> {majority}")
        loo_scores = scores(y_true, y_pred, labels)
        out["leave_one_book_out"] = {"accuracy": loo_scores["accuracy"], "macro_f1": loo_scores["macro_f1"],
                                     "books_correct": sum(b["book_prediction"] == b["label"] for b in per_book),
                                     "books": len(per_book), "per_book": per_book}
        print(f"leave-one-book-out: accuracy {loo_scores['accuracy']}  macro-F1 {loo_scores['macro_f1']}  "
              f"books {out['leave_one_book_out']['books_correct']}/{len(per_book)}")
    print("saved", save("tfidf", out))


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--no-loo", action="store_true", help="skip leave-one-book-out (faster)")
    main(loo=not ap.parse_args().no_loo)
