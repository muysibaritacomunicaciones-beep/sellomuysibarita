// Datos del evento y generador del archivo de calendario (.ics).
// Hora de Madrid en febrero = UTC+1: 20:00 -> 19:00Z, 00:30 -> 23:30Z.
export const EVENTO = {
  titulo: "Gala Sello Muy Sibarita",
  inicioUTC: "20270208T190000Z",
  finUTC: "20270208T233000Z",
  lugar: "Teatro La Latina, Plaza de la Cebada, 2, 28005 Madrid",
  descripcion:
    "Una noche para celebrar el buen gusto con productores, marcas y Sibaritas. Llegada y cóctel de bienvenida a las 20:00 h.",
};

const esc = (s) =>
  String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

export function crearICS() {
  const ahora = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Muy Sibarita//Gala del Sello//ES",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    "UID:gala-sello-2027-02-08@sellomuysibarita.com",
    `DTSTAMP:${ahora}`,
    `DTSTART:${EVENTO.inicioUTC}`,
    `DTEND:${EVENTO.finUTC}`,
    `SUMMARY:${esc(EVENTO.titulo)}`,
    `LOCATION:${esc(EVENTO.lugar)}`,
    `DESCRIPTION:${esc(EVENTO.descripcion)}`,
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    "DESCRIPTION:Mañana es la Gala del Sello Muy Sibarita",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function enlaceGoogleCalendar() {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: EVENTO.titulo,
    dates: `${EVENTO.inicioUTC}/${EVENTO.finUTC}`,
    location: EVENTO.lugar,
    details: EVENTO.descripcion,
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
