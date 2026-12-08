import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest, getApiData } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function SignupPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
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
      const payload = getApiData(await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify(form),
      }));
      const user = payload.user || payload;
      if (!payload.token) throw new Error("The server response did not include a sign-in token.");
      login({ user, token: payload.token, role: payload.role || user.role });
      navigate("/book", { replace: true });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-aside">
        <p className="eyebrow">A healthier way to plan</p>
        <h1>Make your next appointment a little easier.</h1>
        <p>Create your patient account to book visits and keep track of your care.</p>
      </section>
      <section className="auth-card">
        <p className="eyebrow">Get started</p>
        <h2>Create a patient account</h2>
        <p className="muted">Your account is private and protected.</p>
        <form className="form-stack" onSubmit={handleSubmit}>
          <label>
            Full name
            <input autoComplete="name" maxLength="80" minLength="2" name="name" onChange={updateField} required value={form.name} />
          </label>
          <label>
            Email address
            <input autoComplete="email" name="email" onChange={updateField} required type="email" value={form.email} />
          </label>
          <label>
            Phone number
            <input autoComplete="tel" name="phone" onChange={updateField} pattern="\+?[0-9]{8,15}" required value={form.phone} />
          </label>
          <label>
            Password
            <input autoComplete="new-password" minLength="8" name="password" onChange={updateField} required type="password" value={form.password} />
          </label>
          {error && <p className="error-message" role="alert">{error}</p>}
          <button className="button button-primary button-full" disabled={loading} type="submit">
            {loading ? "Creating account…" : "Create account"}
          </button>
        </form>
        <p className="auth-switch">Already registered? <Link to="/">Sign in</Link></p>
        <p className="auth-switch">Are you a clinician? <Link to="/doctor/register">Apply as a doctor</Link></p>
      </section>
    </main>
  );
}
