import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest, getApiData } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { formatAppointmentTime } from "../time.js";

const NEXT_STATUS = {
  booked: { value: "checked-in", label: "Check in patient" },
  "checked-in": { value: "in-consultation", label: "Start consultation" },
  "in-consultation": { value: "completed", label: "Complete visit" },
};

const STATUS_COLORS = {
  booked: "blue",
  "checked-in": "teal",
  "in-consultation": "orange",
  completed: "green",
  cancelled: "grey",
};

function formatDate(date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
}

function getAppointmentId(appointment) {
  return appointment._id || appointment.id;
}

export default function DoctorPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [updatingId, setUpdatingId] = useState("");

  const handleUnauthorized = useCallback(() => {
    logout();
    navigate("/", { replace: true });
  }, [logout, navigate]);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = getApiData(await apiRequest("/appointments/doctor", { token }));
      const list = Array.isArray(result) ? result : result.appointments;
      if (!Array.isArray(list)) throw new Error("The server returned an invalid appointment list.");
      setAppointments(list);
    } catch (requestError) {
      if (requestError.status === 401) {
        handleUnauthorized();
        return;
      }
      setError("Unable to load your patients' appointments. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized, token]);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  async function advanceAppointment(appointment) {
    const appointmentId = getAppointmentId(appointment);
    const nextStatus = NEXT_STATUS[appointment.status];
    if (!appointmentId || !nextStatus) return;

    setActionError("");
    setUpdatingId(appointmentId);
    try {
      const result = getApiData(await apiRequest(
        `/appointments/${encodeURIComponent(appointmentId)}/status`,
        {
          method: "PATCH",
          token,
          body: JSON.stringify({ status: nextStatus.value }),
        },
      ));
      const updatedAppointment = result?.appointment || result;
      if (!updatedAppointment || !updatedAppointment.status) {
        throw new Error("The server did not return the updated appointment.");
      }
      setAppointments((current) => current.map((item) => (
        getAppointmentId(item) === appointmentId
          ? { ...item, ...updatedAppointment }
          : item
      )));
    } catch (requestError) {
      if (requestError.status === 401) {
        handleUnauthorized();
        return;
      }
      setActionError(requestError.message || "Unable to update this appointment.");
    } finally {
      setUpdatingId("");
    }
  }

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div>
          <p className="eyebrow">Doctor workspace</p>
          <h1>Patient appointments</h1>
        </div>
        <span className="heading-icon" aria-hidden="true">＋</span>
      </div>
      <p className="muted">Appointments booked with you, with patient contact details and visit status.</p>

      {actionError && <p className="error-message appointment-action-error" role="alert">{actionError}</p>}
      {loading ? (
        <p className="loading-state" role="status">Loading patient appointments…</p>
      ) : error ? (
        <div className="empty-state">
          <p className="error-message" role="alert">{error}</p>
          <button className="button button-secondary" onClick={loadAppointments}>Try again</button>
        </div>
      ) : appointments.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">♡</span>
          <h2>No patient appointments yet</h2>
          <p>Appointments booked with you will appear here.</p>
        </div>
      ) : (
        <div className="appointments-grid doctor-appointments-grid">
          {appointments.map((appointment) => {
            const appointmentId = getAppointmentId(appointment);
            const nextStatus = NEXT_STATUS[appointment.status];
            const patient = appointment.patientId || {};
            const badgeColor = STATUS_COLORS[appointment.status] || "grey";

            return (
              <article className="appointment-card doctor-appointment-card" key={appointmentId || appointment.appointmentNo}>
                <div className="appointment-heading">
                  <div>
                    <p className="eyebrow">Appointment {appointment.appointmentNo}</p>
                    <h3>{patient.name || "Patient"}</h3>
                  </div>
                  <span className={`status-pill status-${badgeColor}`}>
                    {appointment.status.replaceAll("-", " ")}
                  </span>
                </div>
                <dl className="appointment-details">
                  <div><dt>Patient phone</dt><dd>{patient.phone || "Not provided"}</dd></div>
                  <div><dt>Date</dt><dd>{formatDate(appointment.date)}</dd></div>
                  <div><dt>Time</dt><dd>{formatAppointmentTime(appointment.timeSlot)}</dd></div>
                  <div><dt>Visit type</dt><dd>{appointment.visitType === "video" ? "Video" : "In-person"}</dd></div>
                  <div><dt>Fee</dt><dd>₹{appointment.fee}</dd></div>
                </dl>
                {nextStatus && (
                  <button
                    className="button button-secondary doctor-status-button"
                    disabled={updatingId === appointmentId}
                    onClick={() => advanceAppointment(appointment)}
                    type="button"
                  >
                    {updatingId === appointmentId ? "Updating…" : nextStatus.label}
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
