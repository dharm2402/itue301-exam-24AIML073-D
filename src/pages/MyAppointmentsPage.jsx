import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppointmentCard from "../components/AppointmentCard.jsx";
import { apiRequest, getApiData } from "../api.js";
import { useAuth } from "../context/AuthContext.jsx";

const LOAD_ERROR = "Unable to load your appointments. Please try again.";
const STATUSES = ["All", "booked", "checked-in", "in-consultation", "completed", "cancelled"];
const VISIT_TYPES = ["All", "in-person", "video"];

function getDoctorName(appointment) {
  return appointment.doctorId?.name || appointment.doctorName || "Doctor";
}

function getAppointmentId(appointment) {
  return appointment._id || appointment.id;
}

export default function MyAppointmentsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [visitTypeFilter, setVisitTypeFilter] = useState("All");

  const handleUnauthorized = useCallback(() => {
    logout();
    navigate("/", { replace: true });
  }, [logout, navigate]);

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = getApiData(await apiRequest("/appointments/my", { token }));
      const list = Array.isArray(result) ? result : result.appointments;
      if (!Array.isArray(list)) throw new Error("The server returned an invalid appointment list.");
      setAppointments(list);
    } catch (requestError) {
      if (requestError.status === 401) {
        handleUnauthorized();
        return;
      }
      setError(LOAD_ERROR);
    } finally {
      setLoading(false);
    }
  }, [handleUnauthorized, token]);

  useEffect(() => { loadAppointments(); }, [loadAppointments]);

  async function cancelAppointment(appointmentNo) {
    setActionError("");
    const appointment = appointments.find((item) => item.appointmentNo === appointmentNo);
    const appointmentId = appointment && getAppointmentId(appointment);

    if (!appointmentId) {
      setActionError("Unable to cancel this appointment because its ID is missing.");
      return;
    }

    try {
      const result = getApiData(await apiRequest(
        `/appointments/${encodeURIComponent(appointmentId)}/cancel`,
        { method: "PATCH", token },
      ));
      const updatedAppointment = result?.appointment || result;
      if (
        !updatedAppointment ||
        typeof updatedAppointment !== "object" ||
        !(
          updatedAppointment._id ||
          updatedAppointment.id ||
          updatedAppointment.appointmentNo ||
          updatedAppointment.status
        )
      ) {
        throw new Error("The server did not return the updated appointment.");
      }

      setAppointments((current) => current.map((item) => {
        const matchesId = getAppointmentId(item) === appointmentId;
        const matchesAppointmentNo =
          updatedAppointment.appointmentNo &&
          item.appointmentNo === updatedAppointment.appointmentNo;
        return matchesId || matchesAppointmentNo
          ? { ...item, ...updatedAppointment }
          : item;
      }));
    } catch (requestError) {
      if (requestError.status === 401) {
        handleUnauthorized();
        return;
      }
      setActionError(requestError.message);
    }
  }

  const filteredAppointments = appointments.filter((appointment) => (
    (statusFilter === "All" || appointment.status === statusFilter) &&
    (visitTypeFilter === "All" || appointment.visitType === visitTypeFilter)
  ));

  return (
    <main className="page-shell">
      <div className="page-heading">
        <div><p className="eyebrow">Your care, all in one place</p><h1>My appointments</h1></div>
        <span className="heading-icon" aria-hidden="true">▦</span>
      </div>
      {loading ? (
        <p className="loading-state" role="status">Loading your appointments…</p>
      ) : error ? (
        <div className="empty-state">
          <p className="error-message" role="alert">{error}</p>
          <button className="button button-secondary" onClick={loadAppointments}>Try again</button>
        </div>
      ) : appointments.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">♡</span>
          <h2>No appointments yet</h2>
          <p>Your upcoming visits will appear here after you book.</p>
        </div>
      ) : (
        <>
          <div className="appointment-filters">
            <label>
              Status
              <select onChange={(event) => setStatusFilter(event.target.value)} value={statusFilter}>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>{status.replaceAll("-", " ")}</option>
                ))}
              </select>
            </label>
            <label>
              Visit type
              <select onChange={(event) => setVisitTypeFilter(event.target.value)} value={visitTypeFilter}>
                {VISIT_TYPES.map((type) => (
                  <option key={type} value={type}>{type.replaceAll("-", " ")}</option>
                ))}
              </select>
            </label>
          </div>
          {actionError && <p className="error-message appointment-action-error" role="alert">{actionError}</p>}
          {filteredAppointments.length === 0 ? (
            <div className="empty-state">
              <h2>No matching appointments</h2>
              <p>Try changing one or both filters.</p>
            </div>
          ) : (
            <div className="appointments-grid">
              {filteredAppointments.map((appointment) => (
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
        </>
      )}
    </main>
  );
}
