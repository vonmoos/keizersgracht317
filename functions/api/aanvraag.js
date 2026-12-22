// Cloudflare Pages Function: POST /api/aanvraag
// Stuurt een aanvraag (bezichtiging, brochure of bouwhistorisch onderzoek) per e-mail naar de makelaar.
//
// Instellingen (Cloudflare Pages → Settings → Variables and Secrets):
//   MAIL_TO            e-mailadres van de makelaar (ontvanger)
//   MAIL_FROM          afzender op het eigen domein, bv. "De Wildeman <website@keizersgracht317.nl>"
//   RESEND_API_KEY     sleutel van Resend (geheim)
//   TURNSTILE_SECRET   geheime sleutel van Cloudflare Turnstile (geheim)
//   BROCHURE_URL       pad naar de brochure-pdf, bv. /brochure/<code>/De-Wildeman-Keizersgracht-317.pdf

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch (e) { return json({ ok: false, error: 'Ongeldige aanvraag.' }, 400); }

  // honeypot: mensen vullen dit veld niet in
  if (b.website) return json({ ok: true, download: env.BROCHURE_URL || '' });

  const type = ['brochure', 'onderzoek'].includes(b.type) ? b.type : 'bezichtiging';
  const naam = clean(b.naam, 120);
  const email = clean(b.email, 200);
  const telefoon = clean(b.telefoon, 40);
  const bericht = String(b.bericht == null ? '' : b.bericht).replace(/\r/g, '').slice(0, 2000).trim();
  if (!naam) return json({ ok: false, error: 'Vul uw naam in.' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: 'Vul een geldig e-mailadres in.' }, 400);
  if (b.akkoord !== true) return json({ ok: false, error: 'Geef aan dat uw gegevens mogen worden doorgestuurd.' }, 400);

  if (env.TURNSTILE_SECRET) {
    const form = new FormData();
    form.append('secret', env.TURNSTILE_SECRET);
    form.append('response', clean(b.token, 4096));
    const ip = request.headers.get('CF-Connecting-IP'); if (ip) form.append('remoteip', ip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const v = await r.json().catch(() => ({}));
    if (!v.success) return json({ ok: false, error: 'De controle tegen spam is niet gelukt. Probeer het opnieuw.' }, 400);
  }

  const when = new Intl.DateTimeFormat('nl-NL', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Europe/Amsterdam' }).format(new Date());
  const subject = {
    brochure: `Brochure gedownload: ${naam} · De Wildeman`,
    onderzoek: `Aanvraag bouwhistorisch onderzoek: ${naam} · De Wildeman`,
    bezichtiging: `Aanvraag bezichtiging: ${naam} · De Wildeman`
  }[type];
  const intro = {
    brochure: 'Via keizersgracht317.nl is de brochure van De Wildeman gedownload door:',
    onderzoek: 'Via keizersgracht317.nl is het bouwhistorisch onderzoek (VIS Architecten, 2019) aangevraagd door:',
    bezichtiging: 'Via keizersgracht317.nl is een bezichtiging van De Wildeman aangevraagd door:'
  }[type];
  const rows = [['Naam', naam], ['E-mail', email], ['Telefoon', telefoon || '—']];
  if (type === 'bezichtiging') rows.push(['Bericht', bericht || '—']);
  rows.push(['Moment', when]);
  const text = intro + '\n\n' + rows.map(([k, v]) => `${k}: ${v}`).join('\n') + '\n\nU kunt deze e-mail direct beantwoorden om contact op te nemen.';
  const htmlBody = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#22281F;line-height:1.5">
<p>${esc(intro)}</p>
<table cellpadding="6" style="border-collapse:collapse">${rows.map(([k, v]) => `<tr><td style="color:#7D6230;vertical-align:top">${esc(k)}</td><td>${esc(v).replace(/\n/g, '<br>')}</td></tr>`).join('')}</table>
<p style="color:#5E6459;font-size:13px">U kunt deze e-mail direct beantwoorden om contact op te nemen.</p></div>`;

  let sent = false;
  if (env.RESEND_API_KEY && env.MAIL_TO && env.MAIL_FROM) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: env.MAIL_FROM, to: env.MAIL_TO.split(',').map((s) => s.trim()).filter(Boolean), reply_to: email, subject, text, html: htmlBody })
    });
    sent = r.ok;
    if (!r.ok) console.log('Resend fout', r.status, await r.text().catch(() => ''));
  } else {
    console.log('Mail niet ingesteld (RESEND_API_KEY, MAIL_TO, MAIL_FROM)');
  }

  if (type === 'brochure') {
    // de bezoeker krijgt de brochure ook als de mail even niet lukt
    return json({ ok: true, download: env.BROCHURE_URL || '' });
  }
  if (!sent) return json({ ok: false, error: 'Het versturen is niet gelukt. Bel of mail Makelaars Anno Nu.' }, 502);
  return json({ ok: true });
}

export async function onRequest({ request }) {
  if (request.method === 'POST') return json({ ok: false }, 500);
  return json({ ok: false, error: 'Alleen POST.' }, 405);
}
