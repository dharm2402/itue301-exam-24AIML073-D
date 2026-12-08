import { useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api.js";

const INITIAL_FORM = {
  name: "",
  email: "",
  password: "",
  phone: "",
  licenseNumber: "",
  qualifications: "",
  specialization: "",
  consultationFee: "",
};

const DOCUMENT_FIELDS = [
  { name: "licenseDocument", label: "Professional license", accept: ".pdf,.jpg,.jpeg,.png" },
  { name: "identityDocument", label: "Government identity document", accept: ".pdf,.jpg,.jpeg,.png" },
  { name: "qualificationDocument", label: "Qualification certificate", accept: ".pdf,.jpg,.jpeg,.png" },
];

export default function DoctorRegistrationPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [documents, setDocuments] = useState({});
  const [legalConsent, setLegalConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError("");
  }

  function updateDocument(event) {
    setDocuments((current) => ({
      ...current,
      [event.target.name]: event.target.files?.[0] || null,
    }));
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const body = new FormData();
      for (const [name, value] of Object.entries(form)) body.append(name, value);
      body.append("legalConsent", String(legalConsent));
      for (const field of DOCUMENT_FIELDS) {
        if (documents[field.name]) body.append(field.name, documents[field.name]);
      }
      await apiRequest("/auth/doctor-register", { method: "POST", body });
      setSubmitted(true);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-layout doctor-registration-layout">
      <section className="auth-aside">
        <p className="eyebrow">Verified clinician onboarding</p>
        <h1>Join the MediSlot care team.</h1>
        <p>We review professional credentials before enabling doctor accounts or listing a clinician for booking.</p>
        <div className="aside-stat"><strong>Private</strong><span>Credential files are only available to authorized reviewers.</span></div>
      </section>
      <section className="auth-card doctor-registration-card">
        {submitted ? (
          <div className="application-success" role="status">
            <span className="empty-icon" aria-hidden="true">✓</span>
            <p className="eyebrow">Application received</p>
            <h2>Thank you for applying.</h2>
            <p className="muted">Your documents are awaiting verification. Doctor sign-in will be enabled once an administrator approves the application.</p>
            <Link className="button button-primary button-full button-link" to="/doctor/login">Go to doctor sign in</Link>
          </div>
        ) : (
          <>
            <p className="eyebrow">Doctor application</p>
            <h2>Professional registration</h2>
            <p className="muted">Complete each section and upload the three required documents. Accepted files: PDF, JPEG, or PNG, up to 5 MB each.</p>
            <form className="form-stack" onSubmit={handleSubmit}>
              <div className="registration-section">
                <h3>Account details</h3>
                <label>Full legal name<input autoComplete="name" maxLength="80" minLength="2" name="name" onChange={updateField} required value={form.name} /></label>
                <label>Professional email<input autoComplete="email" name="email" onChange={updateField} required type="email" value={form.email} /></label>
                <label>Phone number<input autoComplete="tel" name="phone" onChange={updateField} pattern="\+?[0-9]{8,15}" required value={form.phone} /></label>
                <label>Create password<input autoComplete="new-password" minLength="8" name="password" onChange={updateField} required type="password" value={form.password} /></label>
              </div>
              <div className="registration-section">
                <h3>Professional details</h3>
                <label>Medical license / registration number<input maxLength="80" name="licenseNumber" onChange={updateField} required value={form.licenseNumber} /></label>
                <label>Qualifications<textarea maxLength="1000" minLength="5" name="qualifications" onChange={updateField} placeholder="Degrees, institutions, and relevant qualifications" required rows="3" value={form.qualifications} /></label>
                <label>Specialization<input maxLength="100" name="specialization" onChange={updateField} required value={form.specialization} /></label>
                <label>Consultation fee (₹)<input max="100000" min="1" name="consultationFee" onChange={updateField} required type="number" value={form.consultationFee} /></label>
              </div>
              <div className="registration-section">
                <h3>Legal documents</h3>
                {DOCUMENT_FIELDS.map((field) => (
                  <label className="file-field" key={field.name}>
                    {field.label}
                    <input accept={field.accept} name={field.name} onChange={updateDocument} required type="file" />
                    <span className="field-note">{documents[field.name]?.name || "Required · PDF, JPEG, or PNG · Max 5 MB"}</span>
                  </label>
                ))}
              </div>
              <label className="legal-consent">
                <input checked={legalConsent} onChange={(event) => setLegalConsent(event.target.checked)} required type="checkbox" />
                <span>I confirm that the information and documents submitted are accurate, belong to me, and may be reviewed by MediSlot administrators to verify my professional eligibility. I understand my account and public doctor listing remain inactive until approval.</span>
              </label>
              {error && <p className="error-message" role="alert">{error}</p>}
              <button className="button button-primary button-full" disabled={loading} type="submit">
                {loading ? "Submitting securely…" : "Submit for verification"}
              </button>
            </form>
            <p className="auth-switch">Already approved? <Link to="/doctor/login">Doctor sign in</Link></p>
          </>
        )}
      </section>
    </main>
  );
}
