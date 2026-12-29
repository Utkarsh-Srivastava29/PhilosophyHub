"""Export the TF-IDF + logistic regression classifier as JSON, so the website's API can run it in Node.

The exported model is trained on all 23 books (the held-out evaluation numbers come from baseline_tfidf.py).
The JSON holds the vocabulary, IDF weights, class coefficients and intercepts; server/utils/schoolModel.js
reproduces scikit-learn's tokenizer, sublinear TF, L2 normalisation and softmax.

    python export_web.py   ->   ../../server/ml/school_model.json
"""
from __future__ import annotations

import json
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

from common import load_passages

OUT = Path(__file__).resolve().parents[2] / "server" / "ml" / "school_model.json"


def main() -> None:
    rows = load_passages()
    vec = TfidfVectorizer(sublinear_tf=True, ngram_range=(1, 2), min_df=2, max_features=20_000, strip_accents="unicode")
    X = vec.fit_transform([r["text"] for r in rows])
    clf = LogisticRegression(alpha=0.25, max_iter=2000, class_weight="balanced").fit(X, [r["label"] for r in rows])
    vocab = sorted(vec.vocabulary_, key=vec.vocabulary_.get)
    model = {
        "classes": list(clf.classes_),
        "vocab": vocab,
        "idf": [round(float(x), 4) for x in vec.idf_],
        "coef": [[round(float(x), 4) for x in row] for row in clf.coef_],
        "intercept": [round(float(x), 4) for x in clf.intercept_],
        "trained_on": {"books": len({r["book_id"] for r in rows}), "passages": len(rows)},
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(model, separators=(",", ":")))
    # Reference predictions for the Node test, so both implementations are checked against each other.
    samples = [r["text"] for r in rows[::997]][:6]
    ref = [{"text": t, "label": clf.predict(vec.transform([t]))[0],
            "proba": [round(float(p), 4) for p in clf.predict_proba(vec.transform([t]))[0]]} for t in samples]
    (OUT.parent / "school_model_reference.json").write_text(json.dumps(ref))
    print(f"saved {OUT} ({OUT.stat().st_size // 1024} KB), {len(vocab)} features")


if __name__ == "__main__":
    main()
