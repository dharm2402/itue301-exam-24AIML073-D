import { appointmentEvents } from "../events/appointmentEvents.js";
import { performanceCache } from "../src/server/cache.js";

function timestamp() {
  return new Date().toISOString();
}

async function sendReminder(appointment) {
  console.info(
    `[REMINDER] start ${timestamp()} appointment=${appointment.appointmentNo}`,
  );
  await new Promise((resolve) => setTimeout(resolve, 2000));
  console.info(
    `[REMINDER] done ${timestamp()} appointment=${appointment.appointmentNo} doctor=${appointment.doctorName} date=${appointment.date.toISOString().slice(0, 10)} time=${appointment.timeSlot}`,
  );
}

appointmentEvents.on("appointment-booked", (appointment) => {
  const processed = performanceCache.get("appointmentEventsProcessed") || 0;
  performanceCache.set("appointmentEventsProcessed", processed + 1);
  sendReminder(appointment).catch((error) => {
    console.error(
      `[REMINDER] error ${timestamp()} appointment=${appointment.appointmentNo}: ${error.message}`,
    );
  });
});
