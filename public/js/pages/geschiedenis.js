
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

  constructor(p) { super(p); this.state = { x: 0, vw: 1440, rm: false }; this.cur = 0; this.shownCur = -1; }
  componentDidMount() {
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.mq = mq; this.onMq = (e) => this.setState({ rm: e.matches });
      mq.addEventListener('change', this.onMq);
      const el = document.getElementById('tijd');
      this.setState({ rm: mq.matches, vw: el ? el.clientWidth : 1440, vh: window.innerHeight || 900 });
      this.onResize = () => { const t = document.getElementById('tijd'); this.setState({ vw: t ? t.clientWidth : window.innerWidth, vh: window.innerHeight || 900 }); };
      window.addEventListener('resize', this.onResize);
      // pijltjestoetsen: vorige/volgende periode; snel achter elkaar drukken telt door
      this.onKey = (e) => {
        if (e.altKey || e.metaKey || e.ctrlKey || e.target.closest?.('input, textarea, select')) return;
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d || !this.goToIdx) return;
        e.preventDefault();
        const now = Date.now(), base = now - (this.kt || 0) < 900 ? this.ti : this.cur;
        this.ti = Math.max(0, Math.min(this.nStops - 1, base + d)); this.kt = now;
        this.goToIdx(this.ti);
      };
      window.addEventListener('keydown', this.onKey);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => this.measure());
    } catch (e) {}
  }
  // meet hoeveel ruimte de teksten en bijschriften echt nodig hebben, zodat alles boven de rail past
  measure() {
    try {
      let m = 0;
      document.querySelectorAll('#tijd > ol > li').forEach((li) => {
        const t = li.querySelector('.tl-txt'); if (!t) return;
        let c = 0; li.querySelectorAll('.tl-cap').forEach((f) => { c = Math.max(c, f.offsetHeight); });
        m = Math.max(m, t.offsetHeight + (c ? c + 12 : 0) + 28 + 20);
      });
      m = Math.ceil(m);
      if (m && Math.abs(m - (this.state.res || 0)) > 6) this.setState({ res: m });
    } catch (e) {}
  }
  componentDidUpdate() {
    const key = this.state.vw + 'x' + this.state.vh + '|' + this.state.res;
    if (key !== this.mkey) { this.mkey = key; try { requestAnimationFrame(() => this.measure()); } catch (e) {} }
    // de jaartallenbalk schuift vloeiend mee met de tijdlijn (geen sprongen per jaar)
    if (this.railF === this.shownF) return;
    this.shownF = this.railF;
    try {
      const r = document.getElementById('rail'); if (!r) return;
      const RW = (this.state.vw || 1440) < 760 ? 76 : 96, c = 48 + this.railF * RW + RW / 2;
      r.scrollLeft = Math.max(0, c - r.clientWidth / 2);
    } catch (e) {}
  }
  componentWillUnmount() { try { this.mq.removeEventListener('change', this.onMq); window.removeEventListener('resize', this.onResize); window.removeEventListener('keydown', this.onKey); } catch (e) {} }
  _rv() {
    // hl: in de brochure uitgelicht. imgs: r = breedte/hoogte, sc = schaal t.o.v. hoofdbeeld.
    const S = [
      { big: '1615', hl: true, title: 'Een kavel aan de nieuwe gracht', text: 'Hans van der Voorde koopt de kavel en bouwt een huis, een tuinwoning en een stal.',
        imgs: [{ src: '/img/ar_c11.jpg', r: 0.898, alt: 'Register van de uitgegeven kavels aan de Keizersgracht', cap: 'De uitgegeven kavels aan de Keizersgracht en hun eigenaren, 1615 · Stadsarchief Amsterdam' }] },
      { big: '1634', hl: true, title: 'Het huis krijgt een naam: De Wildeman', text: 'Het eerste huis maakt plaats voor een nieuw pand met een voor- en een achterhuis. Het krijgt de naam De Wildeman, die nog altijd op de gevel staat.',
        imgs: [{ src: '/img/naamlint_zw.jpg', r: 1.43, alt: 'Het naamlint De Wildeman op de voorgevel, onder de kroonlijst', cap: 'Het naamlint op de voorgevel, 2019' }] },
      { big: '1655', title: 'Een raadpensionaris op bezoek', text: 'Johan de Witt komt herhaaldelijk bij zijn zwager, bankier Jean Deutz, en diens vrouw Geertruyd Bicker. Zij is de zus van De Witts vrouw Wendela.',
        imgs: [{ src: '/img/dewitt.jpg', r: 0.852, alt: 'Portret van Johan de Witt', cap: 'Johan de Witt, door Adriaen Hanneman, 1652 · Wikimedia Commons' }, { src: '/img/wendela.jpg', r: 0.807, alt: 'Portret van Wendela Bicker', cap: 'Wendela Bicker, door Adriaen Hanneman, 1659 · Wikimedia Commons' }] },
      { big: '1673', hl: true, title: 'Anno 1673', text: 'Het jaarlint “anno 1673” komt op de voorgevel. Nu zit het in de achtergevel, tussen de festoenen.',
        imgs: [{ src: '/img/jl_anno.jpg', r: 1.974, alt: 'Het woord Anno in de achtergevel', cap: 'Het jaarlint in de achtergevel' }, { src: '/img/jl_1673.jpg', r: 1.968, alt: 'Het jaartal 1673 in de achtergevel', cap: '' }] },
      { big: '1712', title: 'Een koopman maakt het huis groot', text: 'Christoffel Brants, die het huis al huurde, wordt op 12 november eigenaar. Hij geeft de gevel zijn attiek en laat in de tuin het tuinhuis bouwen.',
        imgs: [{ src: '/img/ar_b05.jpg', r: 1.24, alt: 'Ets van de voorgevel van het tuinhuis', cap: 'Het tuinhuis van Brants, ets uit 1923 · Stadsarchief Amsterdam' }, { src: '/img/ar_b06.jpg', r: 1.32, sc: 0.62, alt: 'Reliëf boven de deur van het tuinhuis', cap: 'Reliëf boven de tuinhuisdeur' }] },
      { big: '1716', title: 'Een tsaar boven de deur', text: 'In december is tsaar Peter de Grote te gast bij Brants. De buste boven de tuindeur zou hem voorstellen.',
        imgs: [{ src: '/img/peter.jpg', r: 1.689, alt: 'Portret van tsaar Peter de Grote in harnas', cap: 'Peter de Grote, door Jean-Marc Nattier, 1717' }, { src: '/img/buste.jpg', r: 0.892, alt: 'Buste boven de tuindeur', cap: 'De buste boven de tuindeur' }] },
      { big: '1761', hl: true, title: 'De zalen van 1761', text: 'De zalen op de belétage krijgen hun huidige interieur: stucwerk, marmeren schouwen, vergulde spiegellijsten en grisailles.',
        imgs: [{ src: '/img/ar_a03.jpg', r: 1.047, tag: 'TOEN', alt: 'De buffetkast met fontein, oude foto', cap: 'De buffetkast met fontein, toen' }, { src: '/img/ins045.jpg', r: 0.667, tag: 'NU', alt: 'De buffetkast met fontein nu', cap: 'en nu' }, { src: '/img/ar_c02.jpg', r: 0.935, sc: 0.66, alt: 'Plattegrond uit 1761', cap: 'Plattegrond, 1761' }] },
      { big: '1768', title: 'Huis voor huis langs de gracht', text: 'Voor zijn grachtenboek tekent Caspar Philips alle gevels aan de gracht, ook die van De Wildeman, met het attiek van Brants.',
        imgs: [{ src: '/img/grachtenboek.jpg', r: 0.651, alt: 'Tekening van de voorgevel van Keizersgracht 317 uit het grachtenboek', cap: 'Grachtenboek van Caspar Philips, 1767–1771 · Stadsarchief Amsterdam' }] },
      { big: '1814', hl: true, title: 'Bijna een eeuw familie Oyens', text: 'Het huis wordt geveild. Daarna blijft het tot 1911 in de familie Oyens.',
        imgs: [{ src: '/img/ar_c03.jpg', r: 0.948, alt: 'Veilingbiljet uit 1814', cap: 'Het veilingbiljet, 1814' }] },
      { big: '1884', title: 'Een nieuwe pui en een rijker trappenhuis', text: 'Hendrik Jan de Marez Oyens verbouwt de voorgevel en de stenen pui, en geeft het grote trappenhuis ornamenten en lijsten in neorenaissancestijl.',
        imgs: [{ src: '/img/ar_c06.jpg', r: 0.643, alt: 'Tekening voor de verbouwing van de pui', cap: 'Tekening voor de pui met de oude voordeur, 1884' }, { src: '/img/oyens.jpg', r: 0.891, alt: 'Portret van Hendrik Jan de Marez Oyens', cap: 'Hendrik Jan de Marez Oyens (1843–1911) · Mahler Foundation' }] },
      { big: '1904', title: 'Gustav Mahler aan tafel', text: 'Op 21 oktober 1904 is de componist te gast bij Hendrik Jan de Marez Oyens. Twee dagen later dirigeert hij in het Concertgebouw zijn Vierde symfonie, twee keer op één avond.',
        imgs: [{ src: '/img/mahler.jpg', r: 0.838, alt: 'Portretfoto van Gustav Mahler', cap: 'Gustav Mahler, foto Moritz Nähr' }, { src: '/img/programma1904.jpg', r: 0.603, alt: 'Programma van het concert van Gustav Mahler in het Concertgebouw op 23 oktober 1904', cap: 'Programma van zijn concert in het Concertgebouw, 23 oktober 1904' }] },
      { big: '1911', title: 'Een hoogleraar aan de gracht', text: 'Na bijna een eeuw verkoopt de familie Oyens het huis. Van 1911 tot 1939 woont hier prof. Hendrik Burger.',
        imgs: [{ src: '/img/burger.jpg', r: 0.702, alt: 'Portret van prof. H. Burger', cap: 'Prof. H. Burger, 1927 · Stadsarchief Amsterdam' }, { src: '/img/ar_b01.jpg', r: 0.756, alt: 'De achtergevel in 1919', cap: 'De achtergevel in 1919 · Jaarboek Amstelodamum' }] },
      { big: '1936', title: 'Spiegel- en vensterglas', text: 'In 1936 is de glashandel van H. Bergman in het huis gevestigd: spiegelglas, geslepen en geëtst glas, glas in lood.',
        imgs: [{ src: '/img/bergman.jpg', r: 1.263, alt: 'Advertentie van H. Bergman, Keizersgracht 317', cap: 'Advertentie van H. Bergman in De Tampon, 1936' }] },
      { big: '1939', title: 'Van woonhuis naar kantoor', text: 'Na de veiling van 1939 wordt Coenraad Blatt, commissionair in assurantiën, eigenaar. Het huis wordt kantoor, onder meer van de Amsterdamsche Verzekeringsbank.',
        imgs: [{ src: '/img/ar_b09.jpg', r: 0.836, alt: 'De voorgevel in 1939', cap: 'De voorgevel in 1939 · Stadsarchief Amsterdam' }, { src: '/img/ar_a01.jpg', r: 0.773, alt: 'De grote zaal in 1940', cap: 'De grote zaal, 1940' }] },
      { big: '1956', title: 'Op de monumentenlijst', text: 'Het huis komt op de voorlopige lijst van Nederlandse monumenten. Bureau Monumentenzorg ontwerpt een nieuwe eikenhouten voordeur. In juli sluiten de kantoren een dag, wegens een sterfgeval.',
        imgs: [{ src: '/img/telegraaf.jpg', r: 2.16, alt: 'Mededeling in De Telegraaf over de kantoren aan de Keizersgracht 317', cap: 'Mededeling in De Telegraaf, 20 juli 1956' }] },
      { big: '1964', title: 'Hetzelfde tuinhuis, toen en nu', text: 'Het tuinhuis uit 1712, vastgelegd in 1964. Het staat nog altijd over de volle breedte van de tuin.',
        imgs: [{ src: '/img/ar_b04.jpg', r: 1.649, tag: '1964', alt: 'Het tuinhuis in 1964', cap: 'Het tuinhuis in 1964 · Stadsarchief Amsterdam' }, { src: '/img/tuinhuis_nu.jpg', r: 1.649, tag: 'NU', alt: 'Het tuinhuis nu', cap: 'en nu' }] },
      { big: '1972', hl: true, title: 'Werken aan de gracht, wonen aan de tuin', text: 'Het voorhuis wordt kantoor, het achterhuis woning.',
        imgs: [{ src: '/img/ins084.jpg', r: 1.5, alt: 'Kantoor in het voorhuis', cap: 'Het kantoor aan de gracht' }] },
      { big: '2019', title: 'Onderzoek en restauratie', text: 'VIS Architecten brengt de bouwgeschiedenis in kaart. Het onderzoek gaat samen met een restauratie van het huis.',
        imgs: [{ src: '/img/ar_a09.jpg', r: 0.81, alt: 'De kleine zaal tijdens het onderzoek en de restauratie', cap: 'De kleine zaal tijdens de restauratie, 2019' }] },
      { big: 'Nu', title: 'Het volgende hoofdstuk', text: 'De Wildeman is te koop: wonen aan de tuin, werken aan de gracht.', end: true,
        imgs: [{ src: '/img/ins005.jpg', r: 1.503, alt: 'De gevel aan de Keizersgracht', cap: 'De Wildeman aan de Keizersgracht' }] }
    ];
    const vw0 = this.state.vw || 1440, sm = vw0 < 760, vh0 = Math.min(this.state.vh || 1100, 1400);
    const cl = (a, v, b) => Math.max(a, Math.min(b, v));
    // alles van een stop (jaartal, beeld, tekst) past op één scherm
    // grote jaartallen; de voet valt een klein stukje over de beelden
    // op een heel breed scherm staat het jaartal links van de beelden, anders erboven
    const side = !sm && vw0 >= 1700 && vw0 / vh0 >= 1.7, RES = this.state.res || 300;
    let YEAR = sm ? cl(88, Math.round(vh0 * 0.14), 136) : side ? cl(120, Math.round(vh0 * 0.17), 210) : cl(130, Math.round(vh0 * 0.22), 260);
    // bij weinig hoogte wordt het jaartal kleiner, zodat de beelden niet te klein worden
    if (!sm && !side) YEAR = Math.max(110, Math.min(YEAR, Math.floor((vh0 - 72 - (vh0 >= 600 ? (vh0 < 800 ? 66 : 76) : 34) - 32 - RES - 180) / (0.78 * 0.86))));
    const HY = Math.round(YEAR * 0.78), OV = Math.round(HY * 0.14) + 28, VISY = side ? 0 : HY - OV + 28, OVX = Math.round(YEAR * 0.12);
    const yw = (b) => Math.round(YEAR * 0.5 * b.length);
    const PT = sm ? 20 : 32, ARR = sm ? 44 : 56;
    // de rail onderin: bij een laag scherm alleen de lijn met stippen
    const labels = vh0 >= 600, RAILH = labels ? (vh0 < 800 ? 66 : 76) : 34;
    const MAXW = sm ? vw0 - 40 : 1000, ROWH = sm ? cl(180, Math.round(vh0 * 0.34), 320) : cl(140, vh0 - 72 - RAILH - PT - VISY - RES, 440), GAP = sm ? 10 : 20, PAD = sm ? 20 : 160, SPACE = sm ? 56 : 200, MINW = sm ? vw0 - 40 : 520, TXTW = sm ? vw0 - 40 : 600, RW = sm ? 76 : 96, PAR = sm ? 90 : 260;
    const lay = S.map((s) => {
      const yo = side ? yw(s.big) + (s.imgs ? -OVX : 32) : 0;
      if (!s.imgs) return { w: TXTW + yo, body: TXTW, row: 0, ims: [], yo };
      const k = s.imgs.map((m) => m.r * (m.sc || 1)).reduce((a, b) => a + b, 0);
      const h = Math.min(ROWH, (MAXW - GAP * (s.imgs.length - 1)) / k);
      const ims = s.imgs.map((m) => Math.round(m.r * h * (m.sc || 1)));
      const vis = ims.reduce((a, b) => a + b, 0) + GAP * (s.imgs.length - 1);
      const body = Math.max(MINW, vis);
      return { w: body + yo, body, row: Math.round(h), ims, yo };
    });
    const centers = []; let acc = PAD;
    lay.forEach((l) => { centers.push(acc + l.w / 2); acc += l.w + SPACE; });
    const st = this.state, vw = st.vw || 1440, mid = st.x + vw / 2;
    let cur = 0; centers.forEach((c, i) => { if (Math.abs(c - mid) < Math.abs(centers[cur] - mid)) cur = i; });
    this.cur = cur;
    // positie op de rail: precies midden van het jaartal, tussen twee jaren evenredig
    let f = 0;
    if (mid >= centers[centers.length - 1]) f = centers.length - 1;
    else if (mid > centers[0]) { let i = 0; while (mid > centers[i + 1]) i++; f = i + (mid - centers[i]) / (centers[i + 1] - centers[i]); }
    this.railF = Math.round(f * 1000) / 1000;
    this.nStops = S.length; this.goToIdx = (i) => goTo(i)();
    const goTo = (i) => () => { const el = document.getElementById('tijd'); if (el) el.scrollTo({ left: centers[i] - el.clientWidth / 2, behavior: st.rm ? 'auto' : 'smooth' }); };
    const stops = S.map((s, i) => {
      const L = lay[i];
      const d = Math.max(-1.4, Math.min(1.4, (centers[i] - mid) / vw));
      const a = Math.min(1, Math.abs(d));
      const imgs = (s.imgs || []).map((m, j) => {
        const h = Math.round(L.ims[j] / m.r);
        return { src: m.src, alt: m.alt, cap: m.cap || '', w: L.ims[j] + 'px', tag: m.tag || '', hasTag: !!m.tag,
          tagB: (h - 34) + 'px', tagBg: m.tag === 'NU' ? '#F5F2EB' : 'rgba(34,40,31,.78)', tagFg: m.tag === 'NU' ? '#2E4034' : '#F5F2EB' };
      });
      return { big: s.big, title: s.title || '', text: s.text, quote: s.quote || '', imgs,
        w: L.w + 'px', rowH: L.row + 'px', tw: Math.min(L.body, TXTW) + 'px',
        hasImgs: imgs.length > 0, isText: !!s.quote, hasTitle: !!s.title, isEnd: !!s.end,
        yearMb: (side ? 0 : s.imgs || s.quote ? -OV : 0) + 'px', yearMr: (side ? (s.imgs ? -OVX : 32) : 0) + 'px',
        op: st.rm ? 1 : (1 - a * 0.55).toFixed(3),
        tf: st.rm ? 'none' : 'scale(' + (1 - a * 0.08).toFixed(3) + ')',
        yearTf: st.rm ? 'none' : 'translateX(' + Math.round(d * -(side ? 40 : PAR)) + 'px)' };
    });
    const arrowTop = PT + VISY + Math.round(ROWH / 2 - ARR / 2);
    const low = !sm && vh0 < 820;
    return { tFs: low ? '31px' : '38px', txFs: low ? '16px' : '18px', txLh: low ? '1.6' : '1.7', stops, liDir: side ? 'row' : 'column', liGap: side ? '0px' : '28px', pad: PAD + 'px', space: SPACE + 'px', padT: PT + 'px', yearSize: YEAR + 'px',
      arrowTop: arrowTop + 'px', arrowS: ARR + 'px', arrowX: (sm ? 6 : 24) + 'px', fadeW: (sm ? 28 : 140) + 'px',
      prevOp: cur > 0 ? 1 : 0.25, prevPe: cur > 0 ? 'auto' : 'none', nextOp: cur < S.length - 1 ? 1 : 0.25, nextPe: cur < S.length - 1 ? 'auto' : 'none',
      railW: (S.length * RW) + 'px', railLabels: labels, railFs: vh0 < 800 ? '18px' : '20px',
      railPad: labels ? (vh0 < 800 ? '6px 0 4px' : '8px 0 6px') : '10px 0 8px', railMin: labels ? (vh0 < 800 ? '44px' : '52px') : '24px',
      progress: Math.round(RW / 2 + f * RW) + 'px',
      rail: S.map((s, i) => ({ y: s.big, w: RW + 'px', pick: goTo(i), label: s.big + (s.hl ? ', uitgelicht' : ''), current: i === cur ? 'true' : 'false', color: i === cur ? '#2E4034' : '#5E6459', fw: i === cur ? 600 : 400, dot: s.hl ? '#A68A5B' : 'transparent' })),
      onScroll: (e) => this.setState({ x: e.currentTarget.scrollLeft, vw: e.currentTarget.clientWidth }),
      prev: goTo(Math.max(0, cur - 1)), next: goTo(Math.min(S.length - 1, cur + 1)) };
  }
}

window.addEventListener('DOMContentLoaded', function () { DCLite.mount(document.getElementById('app'), document.getElementById('dc-tpl'), Component); });
