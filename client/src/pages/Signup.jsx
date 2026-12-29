import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FiCheck, FiEdit2 } from "react-icons/fi";
import { useAuth } from "../contexts/AuthContext";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/ui/PasswordInput";
import { Spinner } from "../components/ui/States";
import { api } from "../lib/api";
import { toast } from "../utils/toast";

const EXPERTISE = [
  "Ethics",
  "Metaphysics",
  "Logic",
  "Epistemology",
  "Political Philosophy",
  "Philosophy of Mind",
  "Aesthetics",
  "Eastern Philosophy",
  "Western Philosophy",
  "Philosophy of Religion",
  "Philosophy of Science",
  "Other",
];

function Steps({ step }) {
  return (
    <ol className="mb-8 flex items-center gap-3 text-xs font-medium">
      {["Email", "Code", "Profile"].map((s, i) => (
        <li key={s} className="flex items-center gap-2">
          <span className={`grid h-6 w-6 place-items-center rounded-full ${i < step ? "bg-sage text-white" : i === step ? "bg-ink text-paper" : "bg-paper-2 text-muted"}`}>
            {i < step ? <FiCheck /> : i + 1}
          </span>
          <span className={i === step ? "text-ink" : "text-muted"}>{s}</span>
          {i < 2 && <span className="h-px w-6 bg-line" />}
        </li>
      ))}
    </ol>
  );
}

export default function Signup() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", phone: "", password: "", confirm: "", userType: "normal", expertise: [], bio: "" });
  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  useEffect(() => {
    if (timer <= 0) return;
    const t = setTimeout(() => setTimer((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [timer]);

  const run = async (fn) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const sendCode = (e) => {
    e?.preventDefault();
    run(async () => {
      await api("/api/auth/send-otp", { method: "POST", body: { email: email.trim() } });
      toast.success("We sent a 6-digit code to your email");
      setStep(1);
      setTimer(60);
    });
  };

  const verify = (e) => {
    e.preventDefault();
    run(async () => {
      await api("/api/auth/verify-otp", { method: "POST", body: { email: email.trim(), otp: otp.trim() } });
      toast.success("Email verified");
      setStep(2);
    });
  };

  const submit = (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return setError("The passwords do not match.");
    if (form.password.length < 8) return setError("Use at least 8 characters for your password.");
    run(async () => {
      const philosopher = form.userType === "philosopher";
      const d = await api("/api/auth/signup", {
        method: "POST",
        body: {
          email: email.trim(),
          name: form.name.trim(),
          password: form.password,
          phone: form.phone.trim(),
          userType: form.userType,
          expertise: philosopher ? form.expertise : [],
          bio: philosopher ? form.bio : "",
        },
      });
      await login(d.token, d.user);
      localStorage.setItem("userType", d.user.userType);
      toast.success("Welcome to PhilosophyHub");
      navigate(philosopher ? "/philosopher-profile" : "/profile");
    });
  };

  const ErrorNote = () => (error ? <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark">{error}</p> : null);

  return (
    <AuthShell title="Create your account" subtitle="Free, and it takes a minute." quote="Knowing yourself is the beginning of all wisdom." author="Aristotle">
      <Steps step={step} />

      {step === 0 && (
        <form onSubmit={sendCode} className="space-y-5">
          <div>
            <label htmlFor="su-email" className="label">Email</label>
            <input id="su-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@example.com" />
          </div>
          <ErrorNote />
          <button type="submit" disabled={busy} className="btn-primary w-full !py-3">{busy && <Spinner />} Send verification code</button>
        </form>
      )}

      {step === 1 && (
        <form onSubmit={verify} className="space-y-5">
          <p className="flex items-center justify-between rounded-xl bg-paper-2 px-4 py-3 text-sm">
            <span>Code sent to <b>{email}</b></span>
            <button type="button" onClick={() => { setStep(0); setOtp(""); setError(""); }} className="inline-flex items-center gap-1 text-accent">
              <FiEdit2 /> Change
            </button>
          </p>
          <div>
            <label htmlFor="su-otp" className="label">6-digit code</label>
            <input id="su-otp" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} className="input text-center font-mono text-2xl tracking-[0.5em]" placeholder="••••••" />
          </div>
          <ErrorNote />
          <button type="submit" disabled={busy || otp.length !== 6} className="btn-primary w-full !py-3">{busy && <Spinner />} Verify email</button>
          <p className="text-center text-sm text-muted">
            {timer > 0 ? `You can resend the code in ${timer}s` : (
              <button type="button" onClick={sendCode} className="font-semibold text-accent">Resend code</button>
            )}
          </p>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={submit} className="space-y-5">
          <fieldset>
            <legend className="label">I am joining as</legend>
            <div className="grid grid-cols-2 gap-3">
              {[
                ["normal", "A reader", "Read, ask and join seminars"],
                ["philosopher", "A philosopher", "Also write and host seminars"],
              ].map(([v, t, d]) => (
                <label key={v} className={`cursor-pointer rounded-2xl border p-4 transition ${form.userType === v ? "border-ink bg-white shadow" : "border-line hover:border-ink/30"}`}>
                  <input type="radio" name="userType" value={v} checked={form.userType === v} onChange={set} className="sr-only" />
                  <span className="block font-semibold">{t}</span>
                  <span className="mt-0.5 block text-xs text-muted">{d}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="su-name" className="label">Full name</label>
              <input id="su-name" name="name" autoComplete="name" required value={form.name} onChange={set} className="input" />
            </div>
            <div>
              <label htmlFor="su-phone" className="label">Phone</label>
              <input id="su-phone" name="phone" type="tel" autoComplete="tel" required pattern="[0-9+\-\s]{7,16}" value={form.phone} onChange={set} className="input" placeholder="+91 98765 43210" />
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="su-pass" className="label">Password</label>
              <PasswordInput id="su-pass" name="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={set} />
            </div>
            <div>
              <label htmlFor="su-confirm" className="label">Confirm password</label>
              <PasswordInput id="su-confirm" name="confirm" autoComplete="new-password" required value={form.confirm} onChange={set} />
            </div>
          </div>
          {form.userType === "philosopher" && (
            <>
              <fieldset>
                <legend className="label">Areas of expertise</legend>
                <div className="flex flex-wrap gap-1.5">
                  {EXPERTISE.map((x) => (
                    <button
                      type="button"
                      key={x}
                      aria-pressed={form.expertise.includes(x)}
                      onClick={() => setForm((f) => ({ ...f, expertise: f.expertise.includes(x) ? f.expertise.filter((y) => y !== x) : [...f.expertise, x] }))}
                      className={`chip ${form.expertise.includes(x) ? "chip-active" : ""}`}
                    >
                      {x}
                    </button>
                  ))}
                </div>
              </fieldset>
              <div>
                <label htmlFor="su-bio" className="label">Short bio</label>
                <textarea id="su-bio" name="bio" rows={3} maxLength={500} value={form.bio} onChange={set} className="input" placeholder="What do you teach, study or care about?" />
              </div>
            </>
          )}
          <ErrorNote />
          <button type="submit" disabled={busy} className="btn-primary w-full !py-3">{busy && <Spinner />} Create account</button>
        </form>
      )}

      <p className="mt-8 text-center text-sm text-ink-soft">
        Already have an account? <Link to="/login" className="font-semibold text-accent hover:text-accent-dark">Log in</Link>
      </p>
    </AuthShell>
  );
}
