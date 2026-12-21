const ALLOWED_ORIGINS = new Set([
  'https://momentumnis.com',
  'https://www.momentumnis.com',
]);

const ALLOWED_HOSTNAMES = new Set(['momentumnis.com', 'www.momentumnis.com']);
const SERVICE_LABELS = {
  'masaza-ledja-45': 'Back massage (45 min)',
  'masaza-ledja-30': 'Back massage (30 min)',
  'masaza-celog-tela': 'Full body massage (60 min)',
  'masaza-nogu': 'Leg massage (30 min)',
  'anticelulit-masaza': 'Anti-cellulite massage (40 min)',
  kavitacija: 'Ultrasound cavitation',
  'rf-lifting': 'RF lifting',
  vakum: 'Vacuum treatment',
  presoterapija: 'Pressotherapy',
  'rf-lice': 'RF face lifting',
  'kavitacija-lifting': 'Cavitation + RF lifting',
  'kavitacija-vakuum': 'Cavitation + vacuum',
  'kavitacija-vakum': 'Cavitation + vacuum',
  'preso-kavitacija': 'Pressotherapy + cavitation',
  'preso-anticelulit': 'Pressotherapy + anti-cellulite massage',
  'vakuumfit-anticelulit': 'Vacuum fit + anti-cellulite massage',
  kupon: 'Gift voucher',
};

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
});

const escapeHtml = (value) => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('Origin');
  if (!ALLOWED_ORIGINS.has(origin)) return json({ error: 'Request not allowed.' }, 403);
  if (!request.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    return json({ error: 'Invalid request.' }, 415);
  }

  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (declaredLength > 8192) return json({ error: 'Request too large.' }, 413);

  let data;
  try {
    const raw = await request.text();
    if (raw.length > 8192) return json({ error: 'Request too large.' }, 413);
    data = JSON.parse(raw);
  } catch {
    return json({ error: 'Invalid request.' }, 400);
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return json({ error: 'Invalid request.' }, 400);
  }
  if (typeof data.company === 'string' && data.company.trim()) {
    return json({ error: 'Request not accepted.' }, 400);
  }

  const name = typeof data.name === 'string' ? data.name.trim() : '';
  const email = typeof data.email === 'string' ? data.email.trim() : '';
  const phone = typeof data.phone === 'string' ? data.phone.trim() : '';
  const serviceKey = typeof data.service === 'string' ? data.service : '';
  const date = typeof data.datum === 'string' ? data.datum.trim() : '';
  const time = typeof data.vreme === 'string' ? data.vreme.trim() : '';
  const message = typeof data.message === 'string' ? data.message.trim() : '';
  const language = data.language === 'en' ? 'en' : 'sr';
  const token = typeof data.turnstileToken === 'string' ? data.turnstileToken : '';

  if (name.length < 3 || name.length > 100 || !/^.+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return json({ error: 'Please check your name and email.' }, 400);
  }
  if (!/^[0-9+\-\s()]{7,30}$/.test(phone) || phone.replace(/\D/g, '').length < 7) {
    return json({ error: 'Please check your phone number.' }, 400);
  }
  if (serviceKey && !Object.hasOwn(SERVICE_LABELS, serviceKey)) return json({ error: 'Invalid service.' }, 400);
  if (date) {
    const dateObject = new Date(`${date}T00:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(dateObject.valueOf()) || dateObject.toISOString().slice(0, 10) !== date) {
      return json({ error: 'Invalid date.' }, 400);
    }
  }
  if (time && !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) return json({ error: 'Invalid time.' }, 400);
  if (message.length > 1000 || !token || token.length > 2048) return json({ error: 'Please check the form and try again.' }, 400);

  if (!env.TURNSTILE_SECRET || !env.RESEND_API_KEY) {
    return json({ error: 'Reservation service is temporarily unavailable.' }, 503);
  }

  let verification;
  try {
    const verifyBody = new FormData();
    verifyBody.set('secret', env.TURNSTILE_SECRET);
    verifyBody.set('response', token);
    const ip = request.headers.get('CF-Connecting-IP');
    if (ip) verifyBody.set('remoteip', ip);
    const verifyResponse = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: verifyBody,
    });
    verification = await verifyResponse.json();
  } catch {
    return json({ error: 'Verification is temporarily unavailable. Please try again.' }, 503);
  }
  if (!verification.success || !ALLOWED_HOSTNAMES.has(verification.hostname)) {
    return json({ error: 'Verification failed. Please try again.' }, 400);
  }

  const appointment = [date, time].filter(Boolean).join(' at ') || 'No preferred date/time provided';
  const service = SERVICE_LABELS[serviceKey] || 'Not specified';
  const notifyText = [
    'New reservation request (not confirmed)',
    `Name: ${name}`,
    `Email: ${email}`,
    `Phone: ${phone}`,
    `Service: ${service}`,
    `Preferred date/time: ${appointment}`,
    `Note: ${message || 'None'}`,
  ].join('\n');

  const emails = [
    {
      from: 'Momentum Reservations <reservations@notify.momentumnis.com>',
      to: ['info@momentumnis.com'],
      reply_to: email,
      subject: 'New reservation request',
      text: notifyText,
    },
    {
      from: 'Momentum <reservations@notify.momentumnis.com>',
      to: [email],
      reply_to: 'info@momentumnis.com',
      subject: language === 'en' ? 'We received your reservation request' : 'Primili smo vaš zahtev za termin',
      text: language === 'en'
        ? `Hello ${name},\n\nWe received your reservation request (${appointment}). This is not a confirmed appointment. We will call you to agree on a time.\n\nMomentum Salon`
        : `Zdravo ${name},\n\nPrimili smo vaš zahtev za termin (${appointment}). Ovo još nije potvrđen termin. Pozvaćemo vas da dogovorimo termin.\n\nMomentum Salon`,
      html: language === 'en'
        ? `<p>Hello ${escapeHtml(name)},</p><p>We received your reservation request (${escapeHtml(appointment)}). This is not a confirmed appointment. We will call you to agree on a time.</p><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="vertical-align:middle;padding-right:10px"><img src="https://momentumnis.com/assets/logo/logo.png" alt="" width="36" height="36" style="display:block;object-fit:contain"></td><td style="vertical-align:middle"><strong>Momentum Salon</strong></td></tr></table>`
        : `<p>Zdravo ${escapeHtml(name)},</p><p>Primili smo vaš zahtev za termin (${escapeHtml(appointment)}). Ovo još nije potvrđen termin. Pozvaćemo vas da dogovorimo termin.</p><table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="vertical-align:middle;padding-right:10px"><img src="https://momentumnis.com/assets/logo/logo.png" alt="" width="36" height="36" style="display:block;object-fit:contain"></td><td style="vertical-align:middle"><strong>Momentum Salon</strong></td></tr></table>`,
    },
  ];

  try {
    for (const emailMessage of emails) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(emailMessage),
      });
      if (!response.ok) return json({ error: 'Email delivery failed. Please call the salon.' }, 502);
    }
  } catch {
    return json({ error: 'Email delivery failed. Please call the salon.' }, 502);
  }

  return json({ ok: true });
}
