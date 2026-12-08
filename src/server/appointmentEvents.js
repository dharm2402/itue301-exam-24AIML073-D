import { EventEmitter } from "node:events";
import { performanceCache } from "./cache.js";

export const appointmentEvents = new EventEmitter();

appointmentEvents.on("appointment:changed", (event) => {
  const processed = performanceCache.get("appointmentEventsProcessed") || 0;
  performanceCache.set("appointmentEventsProcessed", processed + 1);
  console.info(`[appointment-event] ${event.type}: ${event.appointmentNo}`);
});

export function queueAppointmentEvent(type, appointmentNo) {
  setImmediate(() => {
    appointmentEvents.emit("appointment:changed", { type, appointmentNo });
  });
}
