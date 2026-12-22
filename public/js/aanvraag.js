/* Formulier voor een bezichtiging, de brochure of het bouwhistorisch onderzoek.
   Links met href="#bezichtiging", "#brochure" of "#onderzoek" openen het formulier. */
(function () {
  'use strict';
  var dlg = document.getElementById('aanvraag');
  if (!dlg) return;
  var form = document.getElementById('fx-form');
  var $ = function (id) { return document.getElementById(id); };
  var mode = 'bezichtiging', widget = null, tsLoaded = false, busy = false;
  var TEXT = {
    bezichtiging: { label: 'BEZICHTIGING OP AFSPRAAK', title: 'Plan een bezichtiging', intro: 'Laat uw gegevens achter. Iddo Brouwer van Makelaars Anno Nu neemt contact met u op voor een afspraak.', submit: 'Versturen' },
    brochure: { label: 'BROCHURE', title: 'Download de brochure', intro: 'Vul uw gegevens in, dan kunt u de brochure meteen downloaden.', submit: 'Naar de brochure' },
    onderzoek: { label: 'BOUWHISTORISCH ONDERZOEK', title: 'Vraag het onderzoek aan', intro: 'Laat uw gegevens achter. Iddo Brouwer van Makelaars Anno Nu stuurt u het bouwhistorisch onderzoek van VIS Architecten (2019) toe.', submit: 'Versturen' }
  };
  var key = (window.SITE && window.SITE.turnstileKey) || '';

  function loadTurnstile(cb) {
    if (!key) return cb();
    if (tsLoaded) return cb();
    var s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true; s.onload = function () { tsLoaded = true; cb(); };
    document.head.appendChild(s);
  }
  function renderWidget() {
    if (!key || !window.turnstile) return;
    if (widget !== null) { try { window.turnstile.reset(widget); } catch (e) {} return; }
    widget = window.turnstile.render('#fx-turnstile', { sitekey: key, language: 'nl', appearance: 'interaction-only' });
  }

  function open(m) {
    mode = m; var t = TEXT[m];
    $('fx-title').textContent = t.title; $('fx-intro').textContent = t.intro;
    $('fx-submit').textContent = t.submit;
    dlg.classList.toggle('fx-brochure', m !== 'bezichtiging');
    form.classList.remove('fx-is-done'); $('fx-done').hidden = true; $('fx-submit').hidden = false; $('fx-submit').style.display = ''; $('fx-error').hidden = true;
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    loadTurnstile(renderWidget);
    setTimeout(function () { var f = form.querySelector('input[name=naam]'); if (f) f.focus(); }, 30);
  }
  function close() { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href="#bezichtiging"], a[href="#brochure"], a[href="#onderzoek"]');
    if (!a) return;
    e.preventDefault();
    open(a.getAttribute('href').slice(1));
  });
  dlg.addEventListener('click', function (e) {
    if (e.target === dlg || (e.target.closest && e.target.closest('[data-fx-close]'))) close();
  });
  if (TEXT[location.hash.slice(1)]) {
    window.addEventListener('load', function () { open(location.hash.slice(1)); });
  }

  function fail(msg) { var el = $('fx-error'); el.textContent = msg; el.hidden = false; }

  // wacht kort op een verse spamcontrole-code (de controle loopt op de achtergrond)
  function getToken(cb) {
    if (!key || !window.turnstile || widget === null) return cb('');
    var t0 = Date.now();
    (function poll() {
      var t = ''; try { t = window.turnstile.getResponse(widget) || ''; } catch (e) {}
      if (t || Date.now() - t0 > 8000) return cb(t);
      setTimeout(poll, 200);
    })();
  }
  function freshCheck() { if (widget !== null && window.turnstile) { try { window.turnstile.reset(widget); } catch (e) {} } }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (busy) return;
    $('fx-error').hidden = true;
    var d = new FormData(form);
    var naam = (d.get('naam') || '').trim(), email = (d.get('email') || '').trim();
    if (!naam) return fail('Vul uw naam in.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Vul een geldig e-mailadres in.');
    if (!d.get('akkoord')) return fail('Geef aan dat uw gegevens mogen worden doorgestuurd.');
    var btn = $('fx-submit'); busy = true; btn.disabled = true; btn.textContent = 'Bezig…';
    getToken(function (token) {
    if (key && !token) { busy = false; btn.disabled = false; btn.textContent = TEXT[mode].submit; freshCheck(); return fail('De controle tegen spam duurt langer dan normaal. Probeer het zo nog een keer.'); }
    fetch('/api/aanvraag', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: mode, naam: naam, email: email, telefoon: d.get('telefoon') || '', bericht: mode === 'bezichtiging' ? (d.get('bericht') || '') : '', website: d.get('website') || '', akkoord: true, token: token, pagina: location.pathname })
    }).then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        busy = false; btn.disabled = false; btn.textContent = TEXT[mode].submit;
        freshCheck(); // elke code is maar één keer geldig
        if (!res.ok || !res.j.ok) { fail((res.j && res.j.error) || 'Het versturen is niet gelukt. Probeer het later opnieuw.'); return; }
        form.classList.add('fx-is-done'); btn.hidden = true; btn.style.display = 'none'; $('fx-done').hidden = false;
        if (mode === 'brochure') {
          $('fx-done-t').textContent = 'Dank u wel, ' + naam.split(' ')[0] + '.';
          $('fx-done-p').textContent = 'De brochure staat voor u klaar.';
          var dl = $('fx-dl'); dl.href = res.j.download; dl.hidden = false;
        } else if (mode === 'onderzoek') {
          $('fx-done-t').textContent = 'Dank u wel, ' + naam.split(' ')[0] + '.';
          $('fx-done-p').textContent = 'Uw aanvraag is verstuurd. Iddo Brouwer stuurt u het onderzoek toe.';
          $('fx-dl').hidden = true;
        } else {
          $('fx-done-t').textContent = 'Dank u wel, ' + naam.split(' ')[0] + '.';
          $('fx-done-p').textContent = 'Uw aanvraag is verstuurd. Iddo Brouwer neemt contact met u op om een afspraak te maken.';
          $('fx-dl').hidden = true;
        }
      })
      .catch(function () { busy = false; btn.disabled = false; btn.textContent = TEXT[mode].submit; freshCheck(); fail('Het versturen is niet gelukt. Controleer uw verbinding en probeer het opnieuw.'); });
    });
  });
})();
