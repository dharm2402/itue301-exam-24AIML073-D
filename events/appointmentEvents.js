import { EventEmitter } from "node:events";

class AppointmentEvents extends EventEmitter {}

export const appointmentEvents = new AppointmentEvents();
