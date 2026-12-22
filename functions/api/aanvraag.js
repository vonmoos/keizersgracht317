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
    if (!v.success) {
      console.log('Turnstile geweigerd', JSON.stringify(v['error-codes'] || []), v.hostname || '');
      return json({ ok: false, error: 'De controle tegen spam is niet gelukt. Probeer het opnieuw.' }, 400);
    }
  }

  const when = new Intl.DateTimeFormat('nl-NL', { dateStyle: 'full', timeStyle: 'short', timeZone: 'Europe/Amsterdam' }).format(new Date());
  // korte, duidelijke kop: wat er is gebeurd, en van wie
  const kop = { brochure: 'Brochure gedownload', onderzoek: 'Onderzoek aangevraagd', bezichtiging: 'Bezichtiging aangevraagd' }[type];
  const subject = `${kop} · ${naam}`;
  const rows = [['Naam', esc(naam)], ['E-mail', `<a href="mailto:${esc(email)}" style="color:#2E4034">${esc(email)}</a>`]];
  if (telefoon) rows.push(['Telefoon', `<a href="tel:${esc(telefoon.replace(/[^+0-9]/g, ''))}" style="color:#2E4034">${esc(telefoon)}</a>`]);
  if (type === 'bezichtiging' && bericht) rows.push(['Bericht', esc(bericht).replace(/\n/g, '<br>')]);
  const text = `${kop}\n\nNaam: ${naam}\nE-mail: ${email}` + (telefoon ? `\nTelefoon: ${telefoon}` : '')
    + (type === 'bezichtiging' && bericht ? `\nBericht: ${bericht}` : '')
    + `\n\nVia keizersgracht317.nl, ${when}. Antwoorden op deze e-mail gaan naar de aanvrager.`;
  const SERIF = "'Cormorant Garamond',Georgia,'Times New Roman',serif", SANS = "'Inter Tight','Helvetica Neue',Arial,sans-serif";
  const voornaam = naam.split(' ')[0];
  const mailto = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent('De Wildeman, Keizersgracht 317')}`;
  const htmlBody = `<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:#F5F2EB">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F2EB"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="width:560px;max-width:100%">
<tr><td align="center" style="padding-bottom:28px"><div style="font:500 20px/1 ${SERIF};letter-spacing:.32em;color:#2E4034">DE WILDEMAN</div>
<div style="margin:14px auto 0;width:48px;height:1px;background:#A68A5B;line-height:1px;font-size:0">&nbsp;</div></td></tr>
<tr><td align="center" style="padding-bottom:28px;font:500 34px/1.15 ${SERIF};color:#2E4034">${kop}</td></tr>
<tr><td style="background:#ECE8DE;border-radius:8px;padding:24px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.map(([k, v]) => `<tr><td style="padding:6px 16px 6px 0;width:96px;vertical-align:top;font:400 14px/1.6 ${SANS};color:#5E6459">${k}</td><td style="padding:6px 0;vertical-align:top;font:500 15px/1.6 ${SANS};color:#22281F">${v}</td></tr>`).join('')}</table></td></tr>
<tr><td align="center" style="padding:28px 0 36px"><a href="${esc(mailto)}" style="display:inline-block;padding:14px 24px;background:#2E4034;border-radius:6px;font:500 15px/1 ${SANS};color:#F5F2EB;text-decoration:none">Mail ${esc(voornaam)}</a></td></tr>
<tr><td align="center" style="border-top:1px solid #CFC9BA;padding-top:18px;font:400 13px/1.6 ${SANS};color:#5E6459">Via keizersgracht317.nl, ${esc(when)}.<br>Antwoorden op deze e-mail gaan naar de aanvrager.</td></tr>
</table></td></tr></table></body></html>`;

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
