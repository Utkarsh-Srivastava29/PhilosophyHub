import { useState } from "react";
import { CATEGORIES } from "../constants/categories";
import { Spinner } from "./ui/States";

const EMPTY = { title: "", description: "", fullContent: "", category: "", tags: "" };

/** Shared form for writing and editing an article. */
export default function ArticleForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState({ ...EMPTY, ...initial });
  const [busy, setBusy] = useState(false);
  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await onSubmit({
        ...form,
        tags: form.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label className="label" htmlFor="af-title">Title</label>
        <input id="af-title" name="title" value={form.title} onChange={set} required maxLength={200} className="input font-serif text-lg" placeholder="What is the good life?" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="af-category">Category</label>
          <select id="af-category" name="category" value={form.category} onChange={set} required className="input">
            <option value="">Choose a category</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="af-tags">Tags <span className="font-normal text-muted">(comma separated)</span></label>
          <input id="af-tags" name="tags" value={form.tags} onChange={set} className="input" placeholder="virtue, happiness" />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="af-desc">Summary</label>
        <textarea id="af-desc" name="description" value={form.description} onChange={set} required maxLength={500} rows={2} className="input" placeholder="One or two sentences readers see on the card" />
        <p className="mt-1 text-right text-xs text-muted">{form.description.length} / 500</p>
      </div>
      <div>
        <label className="label" htmlFor="af-body">Article</label>
        <textarea id="af-body" name="fullContent" value={form.fullContent} onChange={set} required rows={10} className="input font-serif text-base leading-relaxed" placeholder="Write your argument. Blank lines start new paragraphs." />
      </div>
      <div className="flex justify-end gap-3 border-t border-line pt-5">
        <button type="button" onClick={onCancel} className="btn-ghost">Cancel</button>
        <button type="submit" disabled={busy} className="btn-primary">
          {busy && <Spinner />} {submitLabel}
        </button>
      </div>
    </form>
  );
}
