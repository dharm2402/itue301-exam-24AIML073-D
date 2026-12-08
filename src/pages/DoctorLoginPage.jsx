import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest, getApiData } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function DoctorLoginPage() {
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
      if (user.role !== "doctor") {
        throw new Error("This sign-in page is for verified doctor accounts. Use patient sign in instead.");
      }
      if (!payload.token) throw new Error("The server response did not include a sign-in token.");
      login({ user, token: payload.token, role: user.role });
      navigate("/doctor", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-aside">
        <p className="eyebrow">MediSlot clinician portal</p>
        <h1>Welcome back to your care team.</h1>
        <p>Sign in after your professional documents have been reviewed and approved.</p>
        <div className="aside-stat"><strong>Secure</strong><span>Private access for verified clinicians</span></div>
      </section>
      <section className="auth-card">
        <p className="eyebrow">Doctor workspace</p>
        <h2>Doctor sign in</h2>
        <p className="muted">Use the email and password from your approved doctor account.</p>
        <form className="form-stack" onSubmit={handleSubmit}>
          <label>
            Email address
            <input autoComplete="email" name="email" onChange={updateField} required type="email" value={form.email} />
          </label>
          <label>
            Password
            <input autoComplete="current-password" name="password" onChange={updateField} required type="password" value={form.password} />
          </label>
          {error && <p className="error-message" role="alert">{error}</p>}
          <button className="button button-primary button-full" disabled={loading} type="submit">
            {loading ? "Signing in…" : "Sign in as doctor"}
          </button>
        </form>
        <p className="auth-switch">Need an account? <Link to="/doctor/register">Start doctor registration</Link></p>
        <p className="auth-switch"><Link to="/">Patient sign in</Link></p>
      </section>
    </main>
  );
}
