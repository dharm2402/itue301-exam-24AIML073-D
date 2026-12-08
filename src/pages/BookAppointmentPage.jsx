import { useEffect, useState } from "react";
import { apiRequest, getApiData } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

const TIME_SLOTS = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30",
];

function formatDoctorName(name) {
  return String(name || "").replace(/^Dr\.?\s*/i, "");
}

export default function BookAppointmentPage() {
  const { token } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [form, setForm] = useState({
    doctorId: "",
    date: "",
    timeSlot: "",
    visitType: "in-person",
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/doctors")
      .then((response) => {
        const result = getApiData(response);
        const list = Array.isArray(result) ? result : result.doctors;
        if (!Array.isArray(list)) throw new Error("The server returned an invalid doctor list.");
        if (active) setDoctors(list.filter((doctor) => doctor.isAvailable));
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const selectedDoctor = doctors.find((doctor) => doctor._id === form.doctorId);
  const payableFee = selectedDoctor
    ? form.visitType === "video"
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : null;

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      const payload = getApiData(await apiRequest("/appointments", {
        method: "POST",
        token,
        body: JSON.stringify(form),
      }));
      const response = payload.appointment || payload;
      if (!response?.appointmentNo) {
        throw new Error("The server did not return an appointment number.");
      }
      setSuccess(`Appointment ${response.appointmentNo} confirmed.`);
      setForm({ doctorId: "", date: "", timeSlot: "", visitType: "in-person" });
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div><p className="eyebrow">Make time for your health</p><h1>Book an appointment</h1></div>
        <span className="heading-icon" aria-hidden="true">✦</span>
      </div>
      <div className="booking-layout">
        <section className="panel booking-panel">
          <h2>Appointment details</h2>
          <p className="muted">Choose a specialist and a time that works for you.</p>
          {loading ? (
            <p className="loading-state" role="status">Loading doctors…</p>
          ) : (
            <form className="form-stack" onSubmit={handleSubmit}>
              <label>
                Doctor
                <select name="doctorId" onChange={updateField} required value={form.doctorId}>
                  <option value="">Select a doctor</option>
                  {doctors.map((doctor) => (
                    <option key={doctor._id} value={doctor._id}>
                      Dr. {formatDoctorName(doctor.name)} · {doctor.specialization} · ₹{doctor.consultationFee}
                    </option>
                  ))}
                </select>
                {doctors.length === 0 && <span className="field-note">No available doctors right now.</span>}
              </label>
              <div className="form-row">
                <label>
                  Date
                  <input
                    min={new Date().toISOString().slice(0, 10)}
                    name="date"
                    onChange={updateField}
                    required
                    type="date"
                    value={form.date}
                  />
                </label>
                <label>
                  Time slot
                  <select name="timeSlot" onChange={updateField} required value={form.timeSlot}>
                    <option value="">Select a time</option>
                    {TIME_SLOTS.map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                  </select>
                </label>
              </div>
              <fieldset className="visit-options">
                <legend>Visit type</legend>
                <label className="radio-option">
                  <input
                    checked={form.visitType === "in-person"}
                    name="visitType"
                    onChange={updateField}
                    type="radio"
                    value="in-person"
                  />
                  <span><strong>In-person</strong><small>Visit the clinic</small></span>
                </label>
                <label className="radio-option">
                  <input
                    checked={form.visitType === "video"}
                    name="visitType"
                    onChange={updateField}
                    type="radio"
                    value="video"
                  />
                  <span><strong>Video</strong><small>Consult from anywhere</small></span>
                </label>
              </fieldset>
              <div className="fee-summary">
                <span>Payable fee</span>
                <strong>₹{payableFee ?? "—"}</strong>
                {selectedDoctor && form.visitType === "video" && <small>20% video visit discount applied</small>}
              </div>
              {error && <p className="error-message" role="alert">{error}</p>}
              {success && <p className="success-message" role="status">{success}</p>}
              <button
                className="button button-primary button-full"
                disabled={submitting || doctors.length === 0}
                type="submit"
              >
                {submitting ? "Booking…" : "Confirm appointment"}
              </button>
            </form>
          )}
          {loading && error && <p className="error-message" role="alert">{error}</p>}
        </section>
        <aside className="booking-aside">
          <div className="tip-card">
            <span className="tip-icon" aria-hidden="true">✚</span>
            <h3>Care that fits your day</h3>
            <p>Appointments are available every 30 minutes from 9:00 AM to 12:30 PM.</p>
          </div>
          <div className="tip-card tip-card-soft">
            <p className="eyebrow">Good to know</p>
            <p>Video consultations are charged at 80% of the doctor’s in-person consultation fee.</p>
          </div>
        </aside>
      </div>
    </main>
  );
}
