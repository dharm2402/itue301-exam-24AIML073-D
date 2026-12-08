import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest, getApiData } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = getApiData(await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify(form),
      }));
      const user = payload.user || payload;
      if (!payload.token) throw new Error("The server response did not include a token.");
      login({ user, token: payload.token, role: payload.role || user.role });
      navigate(user.role === "doctor" ? "/doctor" : "/book", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-aside">
        <p className="eyebrow">Care, without the waiting room</p>
        <h1>Your health deserves a better schedule.</h1>
        <p>Book a trusted specialist and keep every visit in one place.</p>
        <div className="aside-stat"><strong>08:00</strong><span>Convenient appointment slots</span></div>
      </section>
      <section className="auth-card">
        <p className="eyebrow">Welcome to MediSlot</p>
        <h2>Sign in to your account</h2>
        <p className="muted">Use your registered email and password to continue.</p>
        <form className="form-stack" onSubmit={handleSubmit}>
          <label>
            Email address
            <input
              autoComplete="email"
              name="email"
              onChange={updateField}
              placeholder="you@example.com"
              required
              type="email"
              value={form.email}
            />
          </label>
          <label>
            Password
            <input
              autoComplete="current-password"
              name="password"
              onChange={updateField}
              placeholder="Enter your password"
              required
              type="password"
              value={form.password}
            />
          </label>
          {error && <p className="error-message" role="alert">{error}</p>}
          <button className="button button-primary button-full" disabled={loading} type="submit">
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="auth-switch">New to MediSlot? <Link to="/signup">Create a patient account</Link></p>
        <p className="auth-switch">Are you a clinician? <Link to="/doctor/login">Doctor sign in</Link></p>
      </section>
    </main>
  );
}
