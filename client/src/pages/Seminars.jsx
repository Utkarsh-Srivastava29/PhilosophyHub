import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FiCalendar, FiClock, FiMapPin, FiUsers, FiCheck, FiRefreshCw } from "react-icons/fi";
import PageHeader from "../components/ui/PageHeader";
import { Reveal, TiltCard } from "../components/Motion";
import { EmptyState, Spinner } from "../components/ui/States";
import { useAuth } from "../contexts/AuthContext";
import { api } from "../lib/api";
import { toast } from "../utils/toast";

const to12h = (t) => {
  if (!t || /AM|PM/i.test(t)) return t;
  const [h, m = "00"] = t.split(":");
  const hour = Number(h);
  if (Number.isNaN(hour)) return t;
  return `${hour % 12 || 12}:${m} ${hour >= 12 ? "PM" : "AM"}`;
};

function Cover({ src, title }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="relative grid h-44 place-items-center overflow-hidden bg-gradient-to-br from-ink via-ink-soft to-accent-dark">
        <span className="font-serif text-7xl text-paper/20">φ</span>
        <span className="sr-only">{title}</span>
      </div>
    );
  }
  return <img src={src} alt="" loading="lazy" onError={() => setFailed(true)} className="h-44 w-full object-cover" />;
}

function SeminarCard({ s, myId, onRegister, registering, past }) {
  const date = new Date(s.date);
  const taken = s.attendees?.length || 0;
  const full = taken >= s.maxAttendees;
  const mine = Boolean(myId) && (s.attendees || []).some((a) => String(a?._id || a) === String(myId));
  const isHost = Boolean(myId) && String(s.host?._id || s.host) === String(myId);

  return (
    <article className={`card flex flex-col overflow-hidden ${past ? "opacity-75" : ""}`}>
      <div className="relative">
        <Cover src={s.image} title={s.title} />
        <div className="absolute left-4 top-4 rounded-xl bg-paper px-3 py-2 text-center shadow">
          <div className="text-[10px] font-semibold uppercase tracking-widest text-accent">
            {date.toLocaleDateString(undefined, { month: "short" })}
          </div>
          <div className="font-serif text-2xl font-semibold leading-none">{date.getDate()}</div>
        </div>
        {past && <span className="badge absolute right-4 top-4 bg-ink text-paper">Past</span>}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-serif text-xl font-semibold leading-snug">{s.title}</h3>
        <p className="mt-1 text-sm text-muted">Hosted by {s.hostName || s.host?.name}</p>
        <p className="mt-3 line-clamp-3 text-sm text-ink-soft">{s.description}</p>
        <ul className="mt-4 space-y-1.5 text-sm text-ink-soft">
          <li className="flex items-center gap-2"><FiCalendar className="text-muted" /> {date.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</li>
          {s.timing?.startTime && (
            <li className="flex items-center gap-2"><FiClock className="text-muted" /> {to12h(s.timing.startTime)} – {to12h(s.timing.endTime)}</li>
          )}
          <li className="flex items-center gap-2"><FiMapPin className="text-muted" /> {s.place}</li>
        </ul>
        <div className="mt-5">
          <div className="flex justify-between text-xs text-muted">
            <span className="inline-flex items-center gap-1.5"><FiUsers /> {taken} / {s.maxAttendees} registered</span>
            <span>{Math.max(0, s.maxAttendees - taken)} seats left</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper-2">
            <div className="h-full rounded-full bg-sage" style={{ width: `${Math.min(100, (taken / s.maxAttendees) * 100)}%` }} />
          </div>
        </div>
        <div className="mt-6 flex-1" />
        {past ? (
          <button disabled className="btn-ghost w-full">This seminar has ended</button>
        ) : isHost ? (
          <button disabled className="btn-ghost w-full">You are hosting</button>
        ) : mine ? (
          <button disabled className="btn w-full bg-sage-soft text-sage"><FiCheck /> You are registered</button>
        ) : (
          <button onClick={() => onRegister(s)} disabled={full || registering === s._id} className="btn-accent w-full">
            {registering === s._id && <Spinner />} {full ? "Fully booked" : "Reserve a seat"}
          </button>
        )}
      </div>
    </article>
  );
}

export default function Seminars() {
  const navigate = useNavigate();
  const { user, isLoggedIn } = useAuth();
  const myId = user?._id || user?.id;
  const [seminars, setSeminars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [registering, setRegistering] = useState(null);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const d = await api("/api/seminars");
      setSeminars(d.seminars || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const register = async (s) => {
    if (!isLoggedIn) {
      toast.info("Log in to reserve a seat");
      return navigate("/login");
    }
    setRegistering(s._id);
    try {
      const d = await api(`/api/seminars/${s._id}/register`, { method: "POST" });
      setSeminars((prev) => prev.map((x) => (x._id === s._id ? { ...x, attendees: [...(x.attendees || []), myId] } : x)));
      toast.success(d.message || "You are registered");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRegistering(null);
    }
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const upcoming = seminars.filter((s) => new Date(s.date) >= today).sort((a, b) => new Date(a.date) - new Date(b.date));
  const past = seminars.filter((s) => new Date(s.date) < today).sort((a, b) => new Date(b.date) - new Date(a.date));

  return (
    <>
      <PageHeader eyebrow="Seminars" title="Think out loud, together" solid="octahedron">
        Live sessions hosted by philosophers on PhilosophyHub. Reserve a seat, then come ready to question.
        {user?.userType === "philosopher" && " You can host your own from your profile."}
      </PageHeader>

      <section className="container-page py-10">
        {loading ? (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card h-[28rem] animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <EmptyState icon={FiRefreshCw} title="Seminars could not be loaded" action={<button onClick={load} className="btn-primary">Try again</button>}>
            {error}
          </EmptyState>
        ) : (
          <>
            <h2 className="text-2xl font-semibold">Upcoming</h2>
            {upcoming.length ? (
              <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {upcoming.map((s, k) => (
                  <Reveal key={s._id} delay={(k % 3) * 110} className="h-full" variant="slab">
                    <TiltCard max={5} className="h-full rounded-2xl [&>article]:h-full">
                      <SeminarCard s={s} myId={myId} onRegister={register} registering={registering} />
                    </TiltCard>
                  </Reveal>
                ))}
              </div>
            ) : (
              <div className="mt-6">
                <EmptyState icon={FiCalendar} title="No upcoming seminars">
                  New sessions are announced here. Philosophers can host one from their profile.
                </EmptyState>
              </div>
            )}
            {past.length > 0 && (
              <>
                <h2 className="mt-16 text-2xl font-semibold">Past seminars</h2>
                <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {past.map((s, k) => (
                    <Reveal key={s._id} delay={(k % 3) * 110} className="h-full" variant="slab">
                      <TiltCard max={5} className="h-full rounded-2xl [&>article]:h-full">
                        <SeminarCard s={s} myId={myId} past />
                      </TiltCard>
                    </Reveal>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </section>
    </>
  );
}
