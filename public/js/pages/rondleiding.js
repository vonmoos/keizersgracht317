
class Component extends DCLogic {
  // Contactgegevens staan niet als tekst in de pagina: ze worden pas na een klik opgebouwd.
  renderVals() {
    const v = this._rv(), on = !!(this.state && this.state.kc);
    const d = (a) => a.map(n => String.fromCharCode(n - 3)).reverse().join('');
    const K = {"mail": [111, 113, 49, 120, 113, 114, 113, 113, 100, 118, 117, 100, 100, 111, 104, 110, 100, 112, 67, 114, 103, 103, 108], "tel": [56, 58, 35, 57, 55, 35, 55, 51, 35, 53, 53, 35, 57, 35, 52, 54, 46], "telh": [56, 58, 57, 55, 55, 51, 53, 53, 57, 52, 54, 46], "off": [51, 59, 35, 56, 55, 35, 60, 52, 55, 35, 51, 53, 35, 52, 54, 46], "offh": [51, 59, 56, 55, 60, 52, 55, 51, 53, 52, 54, 46]};
    return Object.assign(v, {
      kcOn: on, kcOff: !on, kcShow: () => this.setState({ kc: true }),
      kcMail: on ? d(K.mail) : '', kcMailHref: on ? 'mai' + 'lto:' + d(K.mail) : '#',
      kcTel: on ? d(K.tel) : '', kcTelHref: on ? 'te' + 'l:' + d(K.telh) : '#',
      kcOffice: on ? d(K.off) : '', kcOfficeHref: on ? 'te' + 'l:' + d(K.offh) : '#'
    });
  }

  constructor(p) { super(p); this.state = { zone: 'a0', i: 0, mode: 'foto' }; }

  // ---- 360°: equirectangulaire foto op een bol (WebGL), slepen om rond te kijken ----
  componentDidMount() {
    try { const q = new URLSearchParams(location.search).get('plek'); if (['gevel', 'v0', 'v1', 'v2', 'v3', 'v4', 'tro', 'tr', 'a0', 'as', 'a1', 'a2', 'ad', 'tuin', 'th'].indexOf(q) >= 0) this.setState({ zone: q, i: 0, mode: '360' }); } catch (e) {}
    // pijltjestoetsen: vorige/volgende foto (in 360° rondkijken)
    this.onKey = (e) => {
      if (e.altKey || e.metaKey || e.ctrlKey || e.target.closest?.('input, textarea, select, #pano-gl')) return;
      if (e.key === 'ArrowLeft' && this.kPrev) { e.preventDefault(); this.kPrev(); }
      if (e.key === 'ArrowRight' && this.kNext) { e.preventDefault(); this.kNext(); }
    };
    try { window.addEventListener('keydown', this.onKey); } catch (e) {}
    this.syncPano();
  }
  componentDidUpdate() { this.syncPano(); }
  componentWillUnmount() { if (this.pv) this.pv.destroy(); this.pv = null; try { window.removeEventListener('keydown', this.onKey); } catch (e) {} }
  panoTurn(d) { if (this.pv) this.pv.turn(d); }
  syncPano() {
    const c = document.getElementById('pano-gl');
    const src = c ? c.getAttribute('data-src') : '';
    if (this.pv && (!c || this.pv.canvas !== c || this.pv.src !== src)) { this.pv.destroy(); this.pv = null; }
    if (c && src && !this.pv) this.pv = this.makePano(c, src);
  }
  makePano(canvas, src) {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) return null;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 v;uniform sampler2D t;uniform float yaw,pit,f,asp;' +
      'void main(){vec3 d=normalize(vec3(v.x*asp*f,v.y*f,-1.));float c=cos(pit),s=sin(pit);d=vec3(d.x,d.y*c-d.z*s,d.y*s+d.z*c);' +
      'c=cos(yaw);s=sin(yaw);d=vec3(d.x*c-d.z*s,d.y,d.x*s+d.z*c);' +
      'float lon=atan(d.x,-d.z),lat=asin(clamp(d.y,-1.,1.));gl_FragColor=texture2D(t,vec2(lon/6.2831853+.5,.5-lat/3.1415927));}'));
    gl.linkProgram(pr); gl.useProgram(pr);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = (n) => gl.getUniformLocation(pr, n), uy = U('yaw'), upi = U('pit'), uf = U('f'), ua = U('asp');
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) => gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const S = { yaw: 0, pit: 0, fov: 1.35, ready: false, auto: !reduce, raf: 0, last: 0, drag: null, dead: false };
    const draw = (now) => {
      S.raf = 0; if (S.dead || !S.ready) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
      if (S.auto) { const dt = S.last ? Math.min(now - S.last, 50) : 0; S.yaw += dt * 0.00006; }
      S.last = now;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(uy, S.yaw); gl.uniform1f(upi, S.pit); gl.uniform1f(uf, Math.tan(S.fov / 2)); gl.uniform1f(ua, canvas.width / Math.max(1, canvas.height));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (S.auto || S.anim) kick();
    };
    const kick = () => { if (!S.raf && !S.dead) S.raf = requestAnimationFrame(draw); };
    const img = new Image();
    img.onload = () => { if (S.dead) return; gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); S.ready = true; kick(); };
    img.src = src;
    const stop = () => { S.auto = false; };
    const down = (e) => { stop(); S.drag = { x: e.clientX, y: e.clientY, yaw: S.yaw, pit: S.pit }; try { canvas.setPointerCapture(e.pointerId); } catch (er) {} canvas.style.cursor = 'grabbing'; };
    const move = (e) => { if (!S.drag) return; const k = 2 * Math.tan(S.fov / 2) / Math.max(1, canvas.clientHeight);
      S.yaw = S.drag.yaw - (e.clientX - S.drag.x) * k; S.pit = Math.max(-1.35, Math.min(1.35, S.drag.pit + (e.clientY - S.drag.y) * k)); kick(); };
    const up = () => { S.drag = null; canvas.style.cursor = 'grab'; };
    const key = (e) => { const m = { ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key]; if (!m) return; e.preventDefault(); stop(); S.yaw += m[0]; S.pit = Math.max(-1.35, Math.min(1.35, S.pit + m[1])); kick(); };
    canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('keydown', key);
    const ro = window.ResizeObserver ? new ResizeObserver(kick) : null; if (ro) ro.observe(canvas);
    return {
      canvas, src,
      turn: (deg) => { stop(); const from = S.yaw, to = S.yaw + deg * Math.PI / 180, t0 = performance.now();
        if (reduce) { S.yaw = to; kick(); return; }
        S.anim = true; const step = (now) => { const p = Math.min(1, (now - t0) / 450), e = 1 - Math.pow(1 - p, 3); S.yaw = from + (to - from) * e; if (p < 1) requestAnimationFrame(step); else S.anim = false; kick(); }; requestAnimationFrame(step); },
      destroy: () => { S.dead = true; if (S.raf) cancelAnimationFrame(S.raf); if (ro) ro.disconnect();
        canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move);
        canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('keydown', key); }
    };
  }

  _rv() {
    const ph = (k, cap) => ({ src: k, cap });
    const Z = {
      v4: { part: 'VOORHUIS', floor: 'VIERDE VERDIEPING', short: 'Vierde · 47 m²', title: 'Onder de kap', kind: 'kantoor', x: 139, y: 143, w: 272, h: 74, area: 'Kantoor ca. 47 m² GO', text: 'De bovenste verdieping van het voorhuis.', photos: [ph('/img/ins070.jpg', 'Kantoor onder de kap'), ph('/img/ins091.jpg', 'Lichtkoepel boven de trap')] },
      v3: { part: 'VOORHUIS', floor: 'DERDE VERDIEPING', short: 'Derde · 89 m²', title: 'Onder de balken', kind: 'kantoor', x: 139, y: 217, w: 272, h: 72, area: 'Kantoor ca. 89 m² GO', text: 'Kantoorruimte met de oude balken in het zicht.', photos: [] },
      v2: { part: 'VOORHUIS', floor: 'TWEEDE VERDIEPING', short: 'Tweede · 108 m²', title: 'Tweede verdieping', kind: 'kantoor', x: 139, y: 289, w: 272, h: 71, area: 'Kantoor ca. 108 m² GO', text: 'Vergaderkamers en een kantoortuin aan de gracht.', photos: [ph('/img/ins083.jpg', 'Boekenkast in het kantoor')] },
      v1: { part: 'VOORHUIS', floor: 'EERSTE VERDIEPING', short: 'Eerste · 132 m²', title: 'Eerste verdieping', kind: 'kantoor', x: 139, y: 360, w: 272, h: 72, area: 'Kantoor ca. 132 m² GO', text: 'Werkkamers met uitzicht op het water en op Felix Meritis aan de overkant.', photos: [ph('/img/ins084.jpg', 'Kantoor met zicht op de gracht'), ph('/img/ins066.jpg', 'Uitzicht op Felix Meritis')] },
      v0: { part: 'VOORHUIS', floor: 'BEGANE GROND', short: 'Begane grond · 123 m²', title: 'Kantoor aan de gracht', kind: 'kantoor', x: 139, y: 432, w: 272, h: 68, area: 'Kantoor ca. 123 m² GO', text: 'Kantoorruimten met hoge ramen aan de gracht, en een gang met marmer naar achteren.', photos: [ph('/img/ins089.jpg', 'De hal van het voorhuis'), ph('/img/ins092.jpg', 'Gang met marmer'), ph('/img/krk07.jpg', 'Bovenlicht boven de voordeur'), ph('/img/ins082.jpg', 'Gesneden trapleuning')] },
      vs: { mx: 372, part: 'VOORHUIS', floor: 'SOUTERRAIN', short: 'Souterrain · 108 m²', title: 'Souterrain voorhuis', kind: 'berging', x: 139, y: 500, w: 272, h: 75, area: 'Berging ca. 108 m² GO · kelder ca. 17 m²', text: 'Bergruimte onder het voorhuis, met daaronder nog een kelder.', photos: [] },
      tr: { part: 'TRAPPENHUIS', floor: 'BOVEN', short: 'Trappenhuis', title: 'De overloop', kind: 'trap', x: 411, y: 360, w: 96, h: 70, area: 'Verbindt voorhuis en achterhuis', text: 'De bovenste verdieping van het trappenhuis, met een lichtkoepel en de overloop naar voorhuis en achterhuis.', photos: [ph('/img/ins009.jpg', 'Het trappenhuis'), ph('/img/ins006.jpg', 'Glazen kap en boog'), ph('/img/ins038.jpg', 'Beschilderd glazen dak'), ph('/img/ins010.jpg', 'De glazen kap van onderen'), ph('/img/ins029.jpg', 'Vergulde boog naar het trappenhuis')] },
      ad: { my: 335, part: 'TRAPPENHUIS', floor: 'DAKTERRAS', short: 'Dakterras', title: 'Dakterras', kind: 'buiten', x: 411, y: 334, w: 96, h: 26, area: 'Dakterras ca. 32 m²', text: 'Een dakterras naast het glazen dak, tussen voorhuis en achterhuis.', photos: [ph('/img/ins104.jpg', 'Dakterras')] },
      a3: { part: 'ACHTERHUIS', floor: 'DERDE VERDIEPING', short: 'Kap · 34 m²', title: 'Derde verdieping', kind: 'wonen', x: 507, y: 233, w: 154, h: 57, area: 'Wonen ca. 34 m² GO', text: 'De bovenste verdieping van het achterhuis.', photos: [ph('/img/ins100.jpg', 'Woonetage onder de kap')] },
      a2: { part: 'ACHTERHUIS', floor: 'TWEEDE VERDIEPING', short: 'Tweede · 71 m²', title: 'Onder de kap', kind: 'wonen', x: 507, y: 290, w: 154, h: 70, area: 'Wonen ca. 71 m² GO', text: 'Een open woonetage onder de houten kapconstructie.', photos: [ph('/img/ins040.jpg', 'Werkkamer in het achterhuis')] },
      a1: { part: 'ACHTERHUIS', floor: 'EERSTE VERDIEPING', short: 'Eerste · 87 m²', title: 'Slaapkamers aan de tuin', kind: 'wonen', x: 507, y: 360, w: 154, h: 72, area: 'Wonen ca. 87 m² GO', text: 'Slaapkamers met hoge ramen aan de tuin.', photos: [ph('/img/ins042.jpg', 'Hoge ramen')] },
      a0: { part: 'ACHTERHUIS', floor: 'BELÉTAGE', short: 'Belétage · 125 m²', title: 'De zalen van 1761', kind: 'wonen', x: 507, y: 432, w: 154, h: 68, area: 'Wonen ca. 125 m² GO', text: 'Twee zalen met stucwerk, marmeren schouwen en vergulde spiegellijsten. In het stucplafond van de voormalige eetkamer zijn de vier seizoenen te zien.', photos: [ph('/img/ins043.jpg', 'Zaal uit 1761'), ph('/img/ins025.jpg', 'Schouw met penantspiegel'), ph('/img/ins024.jpg', 'Zaal met ramen naar de tuin'), ph('/img/krk16.jpg', 'Zaal met vergulde spiegel'), ph('/img/ins037.jpg', 'Stucplafond met de vier seizoenen'), ph('/img/ins032.jpg', 'Grauwtje met putti'), ph('/img/ins034.jpg', 'Marmeren schouw'), ph('/img/ins021.jpg', 'Gang naar de tuindeur')] },
      as: { part: 'ACHTERHUIS', floor: 'SOUTERRAIN', short: 'Souterrain · 127 m²', title: 'Keuken en woonkamer', kind: 'wonen', x: 507, y: 500, w: 154, h: 75, area: 'Wonen ca. 127 m² GO', text: 'In het souterrain liggen keuken en woonkamer aan de tuin.', photos: [ph('/img/ins018.jpg', 'Woonkamer aan de tuin'), ph('/img/ins013.jpg', 'Keuken'), ph('/img/krk25.jpg', 'Woonkamer')] },
      tuin: { part: 'TUIN', floor: 'CA. 200 M²', short: 'Tuin', title: 'De tuin', kind: 'tuin', x: 661, y: 469, w: 288, h: 95, area: 'Tuin ca. 200 m²', text: 'Een besloten tuin, ruim anderhalf keer zo breed als de gevel aan de gracht. Hier valt de stad weg.', photos: [ph('/img/ins061.jpg', 'Achtergevel met tuinpad'), ph('/img/ins059.jpg', 'Zonnewijzer voor de achtergevel'), ph('/img/krk22.jpg', 'Achtergevel vanuit de tuin'), ph('/img/ins049.jpg', 'Tuin met tuinhuis'), ph('/img/ins027.jpg', 'Zicht op de tuin')] },
      th: { part: 'TUINHUIS', floor: '1712', short: 'Tuinhuis', title: 'Het tuinhuis', kind: 'wonen', x: 949, y: 489, w: 92, h: 75, area: 'Tuinhuis ca. 40,6 m²', text: 'Het tuinhuis uit 1712, met een achtkantige kamer onder een gestucte koepel en twee zijkamers.', photos: [ph('/img/ins048.jpg', 'Het tuinhuis uit 1712'), ph('/img/ins053.jpg', 'De gestucte koepel'), ph('/img/ins050.jpg', 'Reliëf boven de deur')] }
    };
    Z.tro = { part: 'TRAPPENHUIS', floor: 'ONDER', short: 'Trappenhuis onder', title: 'De hal en het trappenhuis', kind: 'trap', x: 411, y: 430, w: 96, h: 70, area: 'Verbindt voorhuis en achterhuis', text: 'Binnenkomen doe je via een stenen bordes in een hal met marmer en een eikenhouten trap. Daarachter het trappenhuis met de marmeren trap en een vergulde boog, onder een beschilderd glazen dak.', photos: [] };
    Z.gevel = { my: 518, part: 'GRACHT', floor: 'DE GEVEL', short: 'Gevel', title: 'Aan de Keizersgracht', kind: 'buiten', x: 35, y: 500, w: 76, h: 62, area: 'Rijksmonument · Keizersgracht 317', text: 'De rondleiding begint aan de gracht, tussen de Wolvenstraat en de Huidenstraat. Aan de overkant ligt Felix Meritis.', photos: [ph('/img/ins005.jpg', 'De gevel aan de Keizersgracht'), ph('/img/ins003.jpg', 'De gevel, staand'), ph('/img/ins064.jpg', 'De gracht voor het huis')] };
    const tour = ['gevel', 'v0', 'tro', 'tr', 'a0', 'as', 'tuin', 'th', 'a1', 'a2', 'ad', 'v1', 'v2', 'v3'];
    const PH = {"gevel": [{"src": "/img/ins005.jpg", "cap": "De Wildeman aan de gracht"}, {"src": "/img/ins002.jpg", "cap": "De gevel aan de Keizersgracht"}, {"src": "/img/ins003.jpg", "cap": "De gevelrij aan de gracht"}, {"src": "/img/krk07.jpg", "cap": "Bovenlicht boven de voordeur, nr. 317"}, {"src": "/img/ins064.jpg", "cap": "De Keizersgracht"}, {"src": "/img/ins065.jpg", "cap": "De gracht voor het huis"}, {"src": "/img/ins001.jpg", "cap": "De Keizersgracht"}], "v0": [{"src": "/img/ins084.jpg", "cap": "Kantoor aan de gracht met lange tafel"}, {"src": "/img/ins086.jpg", "cap": "Werkplek bij de hoge ramen"}, {"src": "/img/ins088.jpg", "cap": "Zitbank in het raam"}, {"src": "/img/ins083.jpg", "cap": "Boekenkast"}], "tro": [{"src": "/img/ins089.jpg", "cap": "De hal met de eikenhouten trap"}, {"src": "/img/ins090.jpg", "cap": "De hal"}, {"src": "/img/ins092.jpg", "cap": "De gang met marmer"}, {"src": "/img/ins082.jpg", "cap": "Gesneden trapleuning"}, {"src": "/img/ins081.jpg", "cap": "Fonteintje bij de trap"}, {"src": "/img/ins091.jpg", "cap": "Lichtkoepel boven de trap"}, {"src": "/img/ins009.jpg", "cap": "Het trappenhuis met de marmeren trap"}, {"src": "/img/ins011.jpg", "cap": "Trap en balustrade"}, {"src": "/img/ins012.jpg", "cap": "Doorkijk naar beneden"}, {"src": "/img/ins007.jpg", "cap": "Vazen op de balustrade"}, {"src": "/img/ins006.jpg", "cap": "Glazen kap en vergulde boog"}], "tr": [{"src": "/img/ins094.jpg", "cap": "Lichtkoepel boven de overloop"}, {"src": "/img/ins093.jpg", "cap": "Overloop"}, {"src": "/img/ins095.jpg", "cap": "Overloop met trap"}], "a0": [{"src": "/img/ins043.jpg", "cap": "Een van de zalen uit 1761"}, {"src": "/img/ins022.jpg", "cap": "Zaal uit 1761"}, {"src": "/img/ins025.jpg", "cap": "Schouw met penantspiegel"}, {"src": "/img/ins024.jpg", "cap": "Zaal met hoge ramen"}, {"src": "/img/ins027.jpg", "cap": "Zicht op de tuin"}, {"src": "/img/ins026.jpg", "cap": "Deur met grauwtje"}, {"src": "/img/ins033.jpg", "cap": "Deur met stucwerk"}, {"src": "/img/ins030.jpg", "cap": "Grauwtje en kroonluchter"}, {"src": "/img/ins037.jpg", "cap": "Stucplafond met de vier seizoenen"}, {"src": "/img/ins029.jpg", "cap": "Vergulde boog naar het trappenhuis"}, {"src": "/img/ins038.jpg", "cap": "Vergulde boog onder het glazen dak"}, {"src": "/img/ins040.jpg", "cap": "Werkkamer"}, {"src": "/img/ins041.jpg", "cap": "Kamer met kroonluchter"}, {"src": "/img/ins042.jpg", "cap": "Kamer met hoge ramen"}, {"src": "/img/ins045.jpg", "cap": "Vaas in een rococo-kastnis"}, {"src": "/img/ins080.jpg", "cap": "Boekenkast met trapje"}], "as": [{"src": "/img/ins015.jpg", "cap": "Keuken met zicht op de tuin"}, {"src": "/img/ins013.jpg", "cap": "Keuken"}, {"src": "/img/ins019.jpg", "cap": "Woonkamer"}, {"src": "/img/ins020.jpg", "cap": "Deur naar de tuin"}], "tuin": [{"src": "/img/krk22.jpg", "cap": "Achtergevel vanuit de tuin"}, {"src": "/img/ins051.jpg", "cap": "Tuinpad naar het tuinhuis"}, {"src": "/img/ins061.jpg", "cap": "Achtergevel met tuinpad"}, {"src": "/img/ins059.jpg", "cap": "Zonnewijzer voor de achtergevel"}, {"src": "/img/krk24.jpg", "cap": "Zicht op de tuin"}], "th": [{"src": "/img/ins048.jpg", "cap": "Het tuinhuis uit 1712"}, {"src": "/img/ins050.jpg", "cap": "Reliëf boven de deur van het tuinhuis"}, {"src": "/img/ins052.jpg", "cap": "Zijkamer van het tuinhuis"}, {"src": "/img/ins054.jpg", "cap": "De koepelkamer"}, {"src": "/img/ins053.jpg", "cap": "De gestucte koepel"}, {"src": "/img/ins056.jpg", "cap": "Doorkijk in het tuinhuis"}], "a1": [{"src": "/img/ins097.jpg", "cap": "Slaapkamer"}, {"src": "/img/ins098.jpg", "cap": "Slaapkamer aan de tuin"}], "a2": [{"src": "/img/ins100.jpg", "cap": "Woonetage onder de kap"}, {"src": "/img/ins101.jpg", "cap": "Onder de kap"}], "ad": [{"src": "/img/ins104.jpg", "cap": "Dakterras naast het glazen dak"}, {"src": "/img/ins102.jpg", "cap": "Dakterras"}, {"src": "/img/ins103.jpg", "cap": "Dakterras tussen de daken"}], "v1": [{"src": "/img/ins068.jpg", "cap": "Kantoor met planten"}, {"src": "/img/ins067.jpg", "cap": "Werkkamer"}, {"src": "/img/ins066.jpg", "cap": "Uitzicht op Felix Meritis"}], "v2": [{"src": "/img/ins076.jpg", "cap": "Kantoortuin"}, {"src": "/img/ins078.jpg", "cap": "Kantoor met balken"}, {"src": "/img/ins073.jpg", "cap": "Kantoor"}, {"src": "/img/ins075.jpg", "cap": "Vergaderkamer met glazen wand"}, {"src": "/img/ins072.jpg", "cap": "Vergaderkamer"}], "v3": [{"src": "/img/ins070.jpg", "cap": "Kantoor onder de balken"}, {"src": "/img/ins071.jpg", "cap": "Kantoor onder de kap"}], "omgeving": [{"src": "/img/ins001.jpg", "cap": "De Keizersgracht"}, {"src": "/img/ins003.jpg", "cap": "De gevelrij aan de gracht"}, {"src": "/img/ins064.jpg", "cap": "De Keizersgracht"}, {"src": "/img/ins065.jpg", "cap": "De gracht voor het huis"}, {"src": "/img/ins105.jpg", "cap": "In De 9 Straatjes"}], "detail": [{"src": "/img/ins062.jpg", "cap": "Tekening aan de wand"}, {"src": "/img/ins063.jpg", "cap": "Ingelijste tekening"}]};
    const PANO = {"tro": "/img/ins107.jpg", "tr": "/img/ins108.jpg", "a1": "/img/ins109.jpg", "a2": "/img/ins110.jpg"};
    Object.keys(Z).forEach(k => { Z[k].photos = PH[k] || []; Z[k].pano = PANO[k] || ''; });

    const st = this.state, cur = Z[st.zone];
    const go = (id) => () => this.setState({ zone: id, i: 0, mode: Z[id].pano ? '360' : 'foto' });
    const tourAll = tour.filter(id => Z[id].photos.length || Z[id].pano);
    const marks = tour.map(id => { const d = Z[id], on = id === st.zone, cx = d.mx || d.x + d.w / 2, cy = d.my || d.y + d.h / 2, right = cx > 700; return {
      name: d.title + (d.pano ? ' · 360°' : ''), aria: d.part.toLowerCase() + ', ' + d.floor.toLowerCase() + ': ' + d.title, pressed: on ? 'true' : 'false', pick: go(id),
      left: ((cx - 22.098) / 1042.054 * 100).toFixed(3) + '%', top: ((cy - 19.152) / 662.946 * 100).toFixed(3) + '%', z: on ? 3 : 2,
      size: on ? '18px' : '12px', off: on ? '-9px' : '-6px', fill: on ? '#2E4034' : '#A68A5B', ring: 'rgba(46,64,52,.45)', anim: on ? 'kpulse' : 'none',
      tipLeft: right ? 'auto' : '38px', tipRight: right ? '38px' : 'auto', tipOp: 0 }; });
    const n = cur.photos.length, i = Math.min(st.i, Math.max(0, n - 1));
    const has = n > 0, hasPano = !!cur.pano, is360 = st.mode === '360' && hasPano;
    const T = tourAll.indexOf(st.zone) >= 0 ? tourAll : tourAll.concat([st.zone]); const k = T.indexOf(st.zone), N = tourAll.length;
    const wrap = (v) => ((v % 50) + 50) % 50;
    this._i = i;
    const step = (d) => () => { this._i = (this._i + d + n) % n; this.setState({ i: this._i }); };
    this.kPrev = is360 ? () => this.panoTurn(-45) : has ? step(-1) : null;
    this.kNext = is360 ? () => this.panoTurn(45) : has ? step(1) : null;
    return {
      z: { ...cur, where: cur.part + ' · ' + cur.floor }, marks,
      photo: has ? { ...cur.photos[i], two: !!cur.photos[i].src2, mw: cur.photos[i].src2 ? 'calc(50% - 6px)' : '100%' } : { src: '', cap: '', two: false, mw: '100%' }, hasPhotos: has, arrowVis: has || is360 ? 'visible' : 'hidden', hasThumbs: has || hasPano,
      showFoto: has && !is360, show360: is360, showEmpty: !has && !is360, hasPano,
      caption: is360 ? '360°-opname' : !has ? '' : (i + 1) + ' / ' + n,
      prev: is360 ? () => this.panoTurn(-45) : step(-1),
      next: is360 ? () => this.panoTurn(45) : step(1),
      prevLabel: is360 ? 'Kijk naar links' : 'Vorige foto', nextLabel: is360 ? 'Kijk naar rechts' : 'Volgende foto',
      cursor: 'default',
      pDown: () => {},
      pMove: () => {},
      pUp: () => { this.drag = null; },
      setFoto: () => this.setState({ mode: 'foto' }), set360: () => hasPano && this.setState({ mode: '360' }),
      fotoPressed: is360 ? 'false' : 'true', panoPressed: is360 ? 'true' : 'false',
      fotoBg: is360 ? 'transparent' : '#2E4034', fotoFg: is360 ? '#2E4034' : '#F5F2EB',
      panoBg: is360 ? '#2E4034' : 'transparent', panoFg: is360 ? '#F5F2EB' : '#2E4034',
      thumbs: (hasPano ? [{ src: cur.pano, cap: '360°-opname van ' + cur.title, two: false, ring: is360 ? '2px solid #A68A5B' : '2px solid transparent', pick: () => this.setState({ mode: '360' }), badge: '360°', badgeOp: 1 }] : []).concat(cur.photos.map((p, j) => ({ ...p, two: !!p.src2, cap: p.src2 ? p.cap + ' en ' + p.cap2 : p.cap, badge: '', badgeOp: 0, ring: j === i && !is360 ? '2px solid #A68A5B' : '2px solid transparent', pick: () => this.setState({ i: j, mode: 'foto' }) }))),
      stopNo: Math.min(k + 1, N), stopTotal: N, nextStopName: Z[T[(k + 1) % T.length]].title.toLowerCase(),
      prevStop: go(T[(k - 1 + T.length) % T.length]), nextStop: go(T[(k + 1) % T.length])
    };
  }
}

window.addEventListener('DOMContentLoaded', function () { DCLite.mount(document.getElementById('app'), document.getElementById('dc-tpl'), Component); });
