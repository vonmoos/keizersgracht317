# De Wildeman · keizersgracht317.nl

Website voor de verkoop van De Wildeman, Keizersgracht 317, Amsterdam.

## Opbouw

- `public/` — de site zoals hij online staat (statische pagina's, beelden, brochure).
- `functions/api/aanvraag.js` — verwerkt het formulier (bezichtiging en brochure) en mailt de makelaar.
- `design/` — de ontwerppagina's (dezelfde als op het ontwerpcanvas).
- `tools/build_site.py` — zet de ontwerppagina's om naar `public/`. Draai `npm install` en daarna `npm run build`.

## Online zetten met Cloudflare Pages

1. Cloudflare → Workers & Pages → Create → Pages → koppel deze GitHub-repository.
2. Build-instellingen: framework **None**, build command **leeg**, output directory **public**.
3. Variables and Secrets (Production):
   - `MAIL_TO` — e-mailadres van Iddo Brouwer
   - `MAIL_FROM` — `De Wildeman <website@keizersgracht317.nl>`
   - `RESEND_API_KEY` — geheim, uit Resend
   - `TURNSTILE_SECRET` — geheim, uit Cloudflare Turnstile
   - `BROCHURE_URL` — `/brochure/74dd37be5053/De-Wildeman-Keizersgracht-317.pdf`
4. Custom domains: voeg `keizersgracht317.nl` en `www.keizersgracht317.nl` toe.
5. Zet de openbare Turnstile-sitekey in `public/js/config.js`.

## E-mail (Resend)

Maak een account op resend.com, voeg het domein `keizersgracht317.nl` toe en zet de DNS-records die Resend geeft in Cloudflare (DNS). Maak daarna een API-key aan en zet die als `RESEND_API_KEY`.
