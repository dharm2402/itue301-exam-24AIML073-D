import { formatAppointmentTime } from "../time.js";

const STATUS_COLORS = {
  booked: "blue",
  "checked-in": "teal",
  "in-consultation": "orange",
  completed: "green",
  cancelled: "grey",
};

function formatDoctorName(name) {
  return String(name || "").replace(/^Dr\.?\s*/i, "");
}

function formatDate(value) {
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const badgeColor = STATUS_COLORS[status] || "grey";

  return (
    <article className="appointment-card">
      <div className="appointment-heading">
        <div>
          <p className="eyebrow">Appointment {appointmentNo}</p>
          <h3>Dr. {formatDoctorName(doctorName)}</h3>
        </div>
        <span className={`status-pill status-${badgeColor}`}>
          {status.replaceAll("-", " ")}
        </span>
      </div>
      <dl className="appointment-details">
        <div><dt>Date</dt><dd>{formatDate(date)}</dd></div>
        <div><dt>Time</dt><dd>{formatAppointmentTime(timeSlot)}</dd></div>
        <div>
          <dt>Visit type</dt>
          <dd>
            {visitType === "video" && <span className="video-tag">VIDEO</span>}
            {visitType === "video" ? " Video consultation" : "In-person"}
          </dd>
        </div>
        <div><dt>Fee</dt><dd>₹{fee}</dd></div>
      </dl>
      {status === "booked" && (
        <button
          className="button button-danger button-small"
          onClick={() => onCancel?.(appointmentNo)}
        >
          Cancel
        </button>
      )}
    </article>
  );
}
