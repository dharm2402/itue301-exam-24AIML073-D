import { useCallback, useEffect, useState } from "react";
import { apiRequest, getApiData } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function DoctorPanel() {
  const { token } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = getApiData(await apiRequest("/doctor/appointments", { token }));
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

  async function updateStatus(appointmentNo, status) {
    setError("");
    try {
      await apiRequest(`/appointments/${encodeURIComponent(appointmentNo)}/status`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ status }),
      });
      await loadAppointments();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div><p className="eyebrow">Doctor workspace</p><h1>Today’s appointments</h1></div>
        <span className="heading-icon" aria-hidden="true">＋</span>
      </div>
      {loading ? (
        <p className="loading-state" role="status">Loading appointments…</p>
      ) : error ? (
        <p className="error-message" role="alert">{error}</p>
      ) : appointments.length === 0 ? (
        <div className="empty-state"><h2>No appointments to show</h2><p>New patient bookings will appear here.</p></div>
      ) : (
        <div className="panel table-panel">
          {error && <p className="error-message" role="alert">{error}</p>}
          <div className="table-scroll">
            <table>
              <thead><tr><th>Appointment</th><th>Patient</th><th>Date &amp; time</th><th>Visit</th><th>Status</th><th>Update</th></tr></thead>
              <tbody>
                {appointments.map((appointment) => (
                  <tr key={appointment.appointmentNo}>
                    <td>{appointment.appointmentNo}</td>
                    <td>{appointment.patientId?.name || "Patient"}</td>
                    <td>{new Date(appointment.date).toLocaleDateString("en-GB")} · {appointment.timeSlot}</td>
                    <td>{appointment.visitType}</td>
                    <td>{appointment.status.replaceAll("-", " ")}</td>
                    <td>
                      <select
                        aria-label={`Update ${appointment.appointmentNo} status`}
                        disabled={["completed", "cancelled"].includes(appointment.status)}
                        onChange={(event) => updateStatus(appointment.appointmentNo, event.target.value)}
                        value={appointment.status}
                      >
                        {["booked", "checked-in", "in-consultation", "completed", "cancelled"].map((status) => (
                          <option key={status} value={status}>{status.replaceAll("-", " ")}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
