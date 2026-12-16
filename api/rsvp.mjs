// POST /api/rsvp -> envía dos correos con Resend:
//   1) aviso a Isa con los datos de quien confirma
//   2) confirmación al invitado con el evento (.ics) adjunto
// Variables de entorno (Vercel): RESEND_API_KEY, RSVP_TO, RSVP_FROM
// Opcional: RSVP_REPLY_TO (a dónde van las respuestas del invitado; por defecto, RSVP_TO)
import { crearICS, enlaceGoogleCalendar, EVENTO } from "./_ics.mjs";

const html = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const emailValido = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
const limpio = (v, max = 200) => String(v ?? "").trim().slice(0, max);

async function enviar(apiKey, payload) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!r.ok) throw new Error(`Resend ${r.status}: ${await r.text()}`);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Método no permitido" });

  const apiKey = process.env.RESEND_API_KEY;
  const para = process.env.RSVP_TO;
  const de = process.env.RSVP_FROM || "Muy Sibarita <onboarding@resend.dev>";
  if (!apiKey || !para) return res.status(500).json({ ok: false, error: "Falta configurar el envío de correos." });

  const b = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};

  // Trampa para bots: el campo "web" va oculto y debe llegar vacío.
  if (limpio(b.web)) return res.status(200).json({ ok: true });

  const nombre = limpio(b.nombre, 120);
  const email = limpio(b.email, 160).toLowerCase();
  const empresa = limpio(b.empresa, 120);
  const consentimiento = b.consentimiento === true;

  if (nombre.length < 2) return res.status(400).json({ ok: false, error: "Escribe tu nombre." });
  if (!emailValido(email)) return res.status(400).json({ ok: false, error: "Revisa tu correo electrónico." });
  if (!consentimiento) return res.status(400).json({ ok: false, error: "Necesitamos tu consentimiento para guardar tus datos." });

  const filas = [
    ["Nombre", nombre],
    ["Correo", email],
    ["Empresa o marca", empresa || "—"],
  ];
  const tablaAviso = filas
    .map(([k, v]) => `<tr><td style="padding:6px 14px 6px 0;color:#777">${k}</td><td style="padding:6px 0"><b>${html(v)}</b></td></tr>`)
    .join("");

  const ics = Buffer.from(crearICS(), "utf-8").toString("base64");

  try {
    // 1) Aviso a Isa
    await enviar(apiKey, {
      from: de,
      to: [para],
      reply_to: email,
      subject: `Nueva confirmación para la gala: ${nombre}`,
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;color:#111">
        <p><b>${html(nombre)}</b> ha confirmado su asistencia a la Gala del Sello.</p>
        <table style="border-collapse:collapse">${tablaAviso}</table></div>`,
    });

    // 2) Confirmación al invitado, con el evento adjunto
    await enviar(apiKey, {
      from: de,
      to: [email],
      reply_to: process.env.RSVP_REPLY_TO || para,
      subject: "Confirmado: Gala Sello Muy Sibarita, 8 de febrero",
      html: `<div style="background:#000;padding:32px 20px;font-family:Georgia,serif;color:#fff">
        <div style="max-width:520px;margin:0 auto">
          <p style="letter-spacing:4px;font-size:12px;color:#fff">CONFIRMADO</p>
          <h1 style="font-size:30px;line-height:1.1;margin:8px 0 4px"><span style="color:#E3001B">GALA SELLO</span><br>MUY SIBARITA</h1>
          <p style="font-size:17px;line-height:1.5">${html(nombre.split(" ")[0])}, nos encanta contar contigo en esta noche tan especial.</p>
          <p style="font-size:17px;line-height:1.5"><b>Lunes 8 de febrero de 2027 · 20:00 h</b><br>${html(EVENTO.lugar)}</p>
          <p style="font-size:15px;line-height:1.5;color:#ddd">Te adjuntamos el evento para que lo guardes en tu calendario. También puedes
          <a href="${enlaceGoogleCalendar()}" style="color:#E3001B">añadirlo a Google Calendar</a>.</p>
          <p style="font-size:15px;color:#ddd">Si algo cambia, responde a este correo.</p>
          <p style="font-size:15px;color:#ddd">Muy Sibarita</p>
        </div></div>`,
      attachments: [{ filename: "Gala-Sello-Muy-Sibarita.ics", content: ics, content_type: "text/calendar" }],
    });

    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error(err);
    return res.status(502).json({ ok: false, error: "No hemos podido enviar la confirmación. Inténtalo de nuevo en unos minutos." });
  }
}
