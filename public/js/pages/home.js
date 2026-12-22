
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

  constructor(p) { super(p); this.state = { paused: false, solid: false }; }
  componentDidMount() {
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (mq.matches) this.setState({ paused: true });
      this.onMq = (e) => this.setState({ paused: e.matches });
      mq.addEventListener('change', this.onMq); this.mq = mq;
    } catch (e) {}
    this.onScroll = () => { const h = document.querySelector('.r-hero'); const lim = h ? h.offsetHeight - 80 : 400; const s = window.scrollY > lim; if (s !== this.state.solid) this.setState({ solid: s }); };
    try { window.addEventListener('scroll', this.onScroll, { passive: true }); this.onScroll(); } catch (e) {}
    this.kick();
  }
  componentDidUpdate() { this.kick(); }
  componentWillUnmount() { try { this.mq.removeEventListener('change', this.onMq); window.removeEventListener('scroll', this.onScroll); } catch (e) {} }
  kick() { const v = document.getElementById('hero-video'); if (v) { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); } }
  _rv() {
    const paused = this.state.paused;
    const solid = this.state.solid;
    return { paused, playing: !paused, toggle: () => this.setState({ paused: !paused }), hdrBg: solid ? '#2E4034' : 'transparent', hdrShadow: solid ? '0 1px 12px rgba(20,28,22,.22)' : 'none' };
  }
}

window.addEventListener('DOMContentLoaded', function () { DCLite.mount(document.getElementById('app'), document.getElementById('dc-tpl'), Component); });
