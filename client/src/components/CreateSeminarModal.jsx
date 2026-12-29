import { useState } from "react";
import Modal from "./ui/Modal";
import { Spinner } from "./ui/States";
import { api } from "../lib/api";
import { toast } from "../utils/toast";

const fromSeminar = (s) => ({
  title: s?.title || "",
  description: s?.description || "",
  imageUrl: s?.image || s?.imageUrl || "",
  place: s?.place || "",
  date: s?.date ? s.date.split("T")[0] : "",
  startTime: s?.timing?.startTime || "",
  endTime: s?.timing?.endTime || "",
  maxAttendees: s?.maxAttendees || 50,
});

const CreateSeminarModal = ({ isOpen, onClose, onSeminarCreated, seminarToEdit = null }) => {
  const editing = Boolean(seminarToEdit);
  const [form, setForm] = useState(() => fromSeminar(seminarToEdit));
  const [busy, setBusy] = useState(false);
  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.endTime && form.startTime && form.endTime <= form.startTime) {
      return toast.error("The seminar must end after it starts");
    }
    setBusy(true);
    try {
      const body = { ...form, maxAttendees: Number(form.maxAttendees) || 50 };
      const d = editing
        ? await api(`/api/seminars/${seminarToEdit._id}`, { method: "PUT", body })
        : await api("/api/seminars/create", { method: "POST", body });
      toast.success(editing ? "Seminar updated" : "Seminar created");
      onSeminarCreated(d.seminar);
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <Modal open={isOpen} onClose={onClose} title={editing ? "Edit seminar" : "Host a seminar"} subtitle="Readers can reserve a seat as soon as it is published." wide>
      <form onSubmit={submit} className="space-y-5">
        <div>
          <label htmlFor="sm-title" className="label">Title</label>
          <input id="sm-title" name="title" required value={form.title} onChange={set} className="input font-serif text-lg" placeholder="The Philosophy of Life" />
        </div>
        <div>
          <label htmlFor="sm-desc" className="label">What will you discuss?</label>
          <textarea id="sm-desc" name="description" required rows={4} value={form.description} onChange={set} className="input" />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="sm-place" className="label">Place</label>
            <input id="sm-place" name="place" required value={form.place} onChange={set} className="input" placeholder="Hall, city or online link" />
          </div>
          <div>
            <label htmlFor="sm-date" className="label">Date</label>
            <input id="sm-date" name="date" type="date" min={editing ? undefined : today} required value={form.date} onChange={set} className="input" />
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <label htmlFor="sm-start" className="label">Starts</label>
            <input id="sm-start" name="startTime" type="time" required value={form.startTime} onChange={set} className="input" />
          </div>
          <div>
            <label htmlFor="sm-end" className="label">Ends</label>
            <input id="sm-end" name="endTime" type="time" required value={form.endTime} onChange={set} className="input" />
          </div>
          <div>
            <label htmlFor="sm-seats" className="label">Seats</label>
            <input id="sm-seats" name="maxAttendees" type="number" min={1} max={1000} value={form.maxAttendees} onChange={set} className="input" />
          </div>
        </div>
        <div>
          <label htmlFor="sm-img" className="label">Cover image URL <span className="font-normal text-muted">(optional)</span></label>
          <input id="sm-img" name="imageUrl" type="url" value={form.imageUrl} onChange={set} className="input" placeholder="https://…" />
        </div>
        <div className="flex justify-end gap-3 border-t border-line pt-5">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="submit" disabled={busy} className="btn-primary">{busy && <Spinner />} {editing ? "Save changes" : "Publish seminar"}</button>
        </div>
      </form>
    </Modal>
  );
};

export default CreateSeminarModal;
