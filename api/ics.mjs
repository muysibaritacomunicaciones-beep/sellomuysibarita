// GET /api/ics -> descarga el evento para Apple Calendar, Outlook y Android.
import { crearICS } from "./_ics.mjs";

export default function handler(req, res) {
  res.setHeader("Content-Type", "text/calendar; charset=utf-8");
  res.setHeader("Content-Disposition", 'inline; filename="Gala-Sello-Muy-Sibarita.ics"');
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.status(200).send(crearICS());
}
