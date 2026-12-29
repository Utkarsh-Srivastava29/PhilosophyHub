import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/ui/PasswordInput";
import { Spinner } from "../components/ui/States";
import { api } from "../lib/api";
import { toast } from "../utils/toast";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { login } = useAuth();
  const set = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const d = await api("/api/auth/login", { method: "POST", body: { ...form, email: form.email.trim() } });
      await login(d.token, d.user);
      localStorage.setItem("userType", d.user.userType);
      toast.success(`Welcome back, ${d.user.name?.split(" ")[0] || "friend"}`);
      navigate(d.user.userType === "philosopher" ? "/philosopher-profile" : "/profile");
    } catch (err) {
      setError(err.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Log in to continue the conversation." quote="Wonder is the beginning of wisdom." author="Socrates">
      <form onSubmit={submit} className="space-y-5">
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" required value={form.email} onChange={set} className="input" placeholder="you@example.com" />
        </div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <PasswordInput id="password" name="password" autoComplete="current-password" required value={form.password} onChange={set} />
        </div>
        {error && <p role="alert" className="rounded-xl bg-accent-soft px-4 py-3 text-sm text-accent-dark">{error}</p>}
        <button type="submit" disabled={loading} className="btn-primary w-full !py-3">
          {loading && <Spinner />} Log in
        </button>
      </form>
      <p className="mt-8 text-center text-sm text-ink-soft">
        New to PhilosophyHub? <Link to="/signup" className="font-semibold text-accent hover:text-accent-dark">Create an account</Link>
      </p>
    </AuthShell>
  );
}
