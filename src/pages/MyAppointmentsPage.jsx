import { useCallback, useEffect, useState } from "react";
import AppointmentCard from "../components/AppointmentCard.jsx";
import { apiRequest, getApiData } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

function getDoctorName(appointment) {
  return appointment.doctorId?.name || appointment.doctorName || "Doctor";
}

export default function MyAppointmentsPage() {
  const { token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = getApiData(await apiRequest("/appointments/my", { token }));
      const list = Array.isArray(result) ? result : result.appointments;
      if (!Array.isArray(list)) throw new Error("The server returned an invalid appointment list.");
      setAppointments(list);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { loadAppointments(); }, [loadAppointments]);

  async function cancelAppointment(appointmentNo) {
    setError("");
    try {
      await apiRequest(`/appointments/${encodeURIComponent(appointmentNo)}/cancel`, {
        method: "PATCH",
        token,
      });
      await loadAppointments();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div><p className="eyebrow">Your care, all in one place</p><h1>My appointments</h1></div>
        <span className="heading-icon" aria-hidden="true">▦</span>
      </div>
      {loading ? (
        <p className="loading-state" role="status">Loading your appointments…</p>
      ) : error ? (
        <div className="empty-state"><p className="error-message" role="alert">{error}</p><button className="button button-secondary" onClick={loadAppointments}>Try again</button></div>
      ) : appointments.length === 0 ? (
        <div className="empty-state"><span className="empty-icon" aria-hidden="true">♡</span><h2>No appointments yet</h2><p>Your upcoming visits will appear here after you book.</p></div>
      ) : (
        <div className="appointments-grid">
          {appointments.map((appointment) => (
            <AppointmentCard
              key={appointment.appointmentNo}
              appointmentNo={appointment.appointmentNo}
              date={appointment.date}
              doctorName={getDoctorName(appointment)}
              fee={appointment.fee}
              onCancel={cancelAppointment}
              status={appointment.status}
              timeSlot={appointment.timeSlot}
              visitType={appointment.visitType}
            />
          ))}
        </div>
      )}
    </main>
  );
}
