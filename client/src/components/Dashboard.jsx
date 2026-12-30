import { useCallback, useEffect, useState } from "react";
import Solid3D from "./Solid3D";
import { Link, useNavigate } from "react-router-dom";
import { FiBookOpen, FiHelpCircle, FiUsers, FiCpu, FiGitBranch, FiPlus, FiEdit2, FiTrash2, FiMail, FiPhone, FiCalendar, FiMapPin } from "react-icons/fi";
import CreateSeminarModal from "./CreateSeminarModal";
import CreateContentModal from "./CreateContentModal";
import EditContentModal from "./EditContentModal";
import { EmptyState } from "./ui/States";
import { api } from "../lib/api";
import { categoryTone } from "../lib/tone";
import { toast } from "../utils/toast";

const QUOTES = [
  ["The unexamined life is not worth living.", "Socrates"],
  ["We are what we repeatedly do. Excellence, then, is not an act, but a habit.", "Aristotle"],
  ["Man is condemned to be free.", "Jean-Paul Sartre"],
  ["You have power over your mind, not outside events.", "Marcus Aurelius"],
  ["Happiness is not an ideal of reason, but of imagination.", "Immanuel Kant"],
];

function Section({ title, action, children }) {
  return (
    <section className="card glow-card reveal-3d p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">{title}</h2>
        {action}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}

export default function Dashboard({ philosopher = false }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [contents, setContents] = useState([]);
  const [seminars, setSeminars] = useState([]);
  const [writing, setWriting] = useState(false);
  const [editing, setEditing] = useState(null);
  const [seminarModal, setSeminarModal] = useState(null); // null | "new" | seminar
  const [quote] = useState(() => QUOTES[Math.floor(Math.random() * QUOTES.length)]);

  const loadOwn = useCallback(() => {
    api("/api/content/me?limit=50").then((d) => setContents(d.contents || [])).catch(() => {});
    api("/api/seminars/my/seminars").then((d) => setSeminars(d.seminars || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login");
      return;
    }
    api("/api/auth/profile")
      .then((d) => {
        setUser(d.user);
        if (d.user.userType === "philosopher") {
          if (!philosopher) {
            navigate("/philosopher-profile", { replace: true });
            return;
          }
          loadOwn();
        } else if (philosopher) {
          navigate("/profile", { replace: true });
        }
      })
      .catch((err) => {
        if (err.status === 401) {
          localStorage.removeItem("token");
          navigate("/login");
        }
      })
      .finally(() => setLoading(false));
  }, [navigate, philosopher, loadOwn]);

  const removeContent = async (c) => {
    if (!window.confirm(`Delete “${c.title}”? This cannot be undone.`)) return;
    try {
      await api(`/api/content/${c._id}`, { method: "DELETE" });
      setContents((p) => p.filter((x) => x._id !== c._id));
      toast.success("Article deleted");
    } catch (err) {
      toast.error(err.message);
    }
  };

  const removeSeminar = async (s) => {
    if (!window.confirm(`Delete the seminar “${s.title}”?`)) return;
    try {
      await api(`/api/seminars/${s._id}`, { method: "DELETE" });
      setSeminars((p) => p.filter((x) => x._id !== s._id));
      toast.success("Seminar deleted");
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) {
    return <div className="container-page py-16"><div className="card h-64 animate-pulse" /></div>;
  }
  if (!user) {
    return (
      <div className="container-page py-20">
        <EmptyState title="Your profile could not be loaded" action={<Link to="/login" className="btn-primary">Log in again</Link>} />
      </div>
    );
  }

  const actions = [
    [FiBookOpen, "Read articles", "/content"],
    [FiHelpCircle, "Ask a question", "/doubts"],
    [FiUsers, "Join a seminar", "/seminars"],
    [FiCpu, "Analyse a passage", "/analyze"],
    [FiGitBranch, "Map an argument", "/argument-map"],
  ];

  return (
    <>
      <header className="relative -mt-16 overflow-hidden border-b border-line pt-16">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="aurora absolute -right-[10%] -top-[60%] h-[34rem] w-[34rem] rounded-full opacity-60" />
          <div className="grain absolute inset-0" />
        </div>
        <div aria-hidden className="animate-float pointer-events-none absolute right-[5%] top-1/2 hidden h-56 w-56 -translate-y-1/2 opacity-80 lg:block">
          <Solid3D shape={philosopher ? "dodecahedron" : "octahedron"} />
        </div>
        <div className="container-page relative flex flex-col gap-8 py-12 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-5">
            <span className="avatar-3d grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-accent font-serif text-4xl font-semibold text-white shadow-[0_20px_40px_-15px_rgba(180,83,42,0.7)]">
              {user.name?.charAt(0)?.toUpperCase()}
            </span>
            <div>
              <span className={`badge ${philosopher ? "bg-accent-soft text-accent-dark" : "bg-sage-soft text-sage"}`}>
                {philosopher ? "Philosopher" : "Reader"}
              </span>
              <h1 className="mt-2 font-serif text-4xl font-semibold">{user.name}</h1>
              <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
                <span className="inline-flex items-center gap-1.5"><FiMail /> {user.email}</span>
                {user.phone && <span className="inline-flex items-center gap-1.5"><FiPhone /> {user.phone}</span>}
              </p>
            </div>
          </div>
          {philosopher && (
            <div className="flex flex-wrap gap-3">
              <button onClick={() => setWriting(true)} className="btn-primary"><FiPlus /> Write an article</button>
              <button onClick={() => setSeminarModal("new")} className="btn-ghost"><FiPlus /> Host a seminar</button>
            </div>
          )}
        </div>
      </header>

      <div className="container-page grid gap-6 py-10 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          {philosopher ? (
            <>
              <Section title={`Your articles (${contents.length})`}>
                {contents.length === 0 ? (
                  <p className="text-sm text-ink-soft">You have not published anything yet. Your first article appears here.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {contents.map((c) => (
                      <li key={c._id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <Link to={`/content/${c._id}`} className="min-w-0 hover:text-accent-dark">
                          <span className={`badge ${categoryTone(c.category)}`}>{c.category}</span>
                          <p className="mt-1.5 truncate font-serif text-lg font-semibold">{c.title}</p>
                          <p className="text-xs text-muted">{c.likeCount ?? 0} likes · {c.commentCount ?? 0} comments · {c.timeAgo}</p>
                        </Link>
                        <div className="flex shrink-0 gap-2">
                          <button onClick={async () => setEditing((await api(`/api/content/${c._id}`)).content)} className="btn-ghost btn-sm"><FiEdit2 /> Edit</button>
                          <button onClick={() => removeContent(c)} className="btn-ghost btn-sm hover:!text-accent-dark"><FiTrash2 /> Delete</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
              <Section title={`Your seminars (${seminars.length})`}>
                {seminars.length === 0 ? (
                  <p className="text-sm text-ink-soft">Host a seminar and readers can reserve seats straight away.</p>
                ) : (
                  <ul className="grid gap-4 sm:grid-cols-2">
                    {seminars.map((s) => (
                      <li key={s._id} className="rounded-2xl border border-line bg-paper p-5">
                        <p className="font-serif text-lg font-semibold">{s.title}</p>
                        <p className="mt-2 flex items-center gap-1.5 text-sm text-ink-soft"><FiCalendar /> {new Date(s.date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</p>
                        <p className="flex items-center gap-1.5 text-sm text-ink-soft"><FiMapPin /> {s.place}</p>
                        <p className="mt-2 text-xs text-muted">{s.attendees?.length || 0} / {s.maxAttendees} registered</p>
                        <div className="mt-4 flex gap-2">
                          <button onClick={() => setSeminarModal(s)} className="btn-ghost btn-sm"><FiEdit2 /> Edit</button>
                          <button onClick={() => removeSeminar(s)} className="btn-ghost btn-sm"><FiTrash2 /> Delete</button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Section>
            </>
          ) : (
            <Section title="What would you like to do?">
              <div className="grid gap-3 sm:grid-cols-2">
                {actions.map(([Icon, label, to]) => (
                  <Link key={to} to={to} className="flex items-center gap-4 rounded-2xl border border-line bg-paper p-4 transition hover:border-ink/30 hover:bg-white">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-paper-2"><Icon /></span>
                    <span className="font-medium">{label}</span>
                  </Link>
                ))}
              </div>
            </Section>
          )}
        </div>

        <aside className="space-y-6">
          {philosopher && (
            <div className="card p-6">
              <h3 className="text-lg font-semibold">About you</h3>
              <p className="mt-2 text-sm text-ink-soft">{user.bio || "Add a short bio so readers know your interests."}</p>
              {user.expertise?.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {user.expertise.map((x) => <span key={x} className="badge bg-paper-2 text-ink-soft">{x}</span>)}
                </div>
              )}
            </div>
          )}
          <div className="rounded-2xl bg-ink p-6 text-paper">
            <p className="text-xs font-semibold uppercase tracking-widest text-paper/50">A thought for today</p>
            <p className="mt-3 font-serif text-xl leading-snug">“{quote[0]}”</p>
            <p className="mt-3 text-sm text-paper/60">— {quote[1]}</p>
          </div>
          {philosopher && (
            <div className="card p-6">
              <h3 className="text-lg font-semibold">Shortcuts</h3>
              <ul className="mt-3 space-y-1">
                {actions.map(([Icon, label, to]) => (
                  <li key={to}><Link to={to} className="flex items-center gap-3 rounded-xl px-2 py-2 text-sm hover:bg-paper-2"><Icon className="text-muted" /> {label}</Link></li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>

      <CreateContentModal isOpen={writing} onClose={() => setWriting(false)} onContentCreated={(c) => setContents((p) => [c, ...p])} />
      <EditContentModal
        isOpen={Boolean(editing)}
        onClose={() => setEditing(null)}
        contentToEdit={editing}
        onContentUpdated={(u) => setContents((p) => p.map((x) => (x._id === u._id ? { ...x, ...u } : x)))}
      />
      {seminarModal && (
        <CreateSeminarModal
          key={seminarModal === "new" ? "new" : seminarModal._id}
          isOpen
          onClose={() => setSeminarModal(null)}
          seminarToEdit={seminarModal === "new" ? null : seminarModal}
          onSeminarCreated={(s) =>
            setSeminars((p) => (seminarModal === "new" ? [s, ...p] : p.map((x) => (x._id === s._id ? s : x))))
          }
        />
      )}
    </>
  );
}
