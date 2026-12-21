/* dc-lite: draait de ontwerppagina's van De Wildeman zelfstandig.
   Ondersteunt {{ waarde }} in tekst en attributen, <sc-for list as>, <sc-if value>,
   onClick/onScroll/onPointer*-handlers, setState en de levenscyclus
   (componentDidMount, componentDidUpdate, componentWillUnmount).
   Kan ook in Node draaien (zonder DOM) om de eerste weergave vooraf te renderen. */
(function (root) {
  'use strict';
  var EVENTS = ['click', 'scroll', 'pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'keydown', 'input', 'change'];
  var VOID = { area: 1, base: 1, br: 1, col: 1, embed: 1, hr: 1, img: 1, input: 1, link: 1, meta: 1, source: 1, track: 1, wbr: 1 };
  var BOOL = { autoplay: 1, muted: 1, loop: 1, playsinline: 1, disabled: 1, checked: 1, hidden: 1, open: 1, controls: 1, selected: 1, required: 1 };

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function get(scope, expr) {
    expr = expr.trim();
    if (expr === 'true') return true; if (expr === 'false') return false;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    if (/^'.*'$/.test(expr)) return expr.slice(1, -1);
    var parts = expr.split('.'), v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) return ''; v = v[parts[i]]; }
    return v;
  }
  var ONE = /^\s*\{\{([^}]+)\}\}\s*$/;
  function interp(str, scope) {
    return str.replace(/\{\{([^}]+)\}\}/g, function (m, e) { var v = get(scope, e); return v == null || v === false ? '' : String(v); });
  }

  /* Sjabloon als boom: {t:'el', name, attrs:[[k,v]], kids} | {t:'text', v} */
  function fromDom(node) {
    var out = [];
    node.childNodes.forEach(function (n) {
      if (n.nodeType === 3) out.push({ t: 'text', v: n.nodeValue });
      else if (n.nodeType === 1) {
        var attrs = [];
        for (var i = 0; i < n.attributes.length; i++) attrs.push([n.attributes[i].name, n.attributes[i].value]);
        var kids = n.tagName.toLowerCase() === 'template' ? fromDom(n.content) : fromDom(n);
        out.push({ t: 'el', name: n.tagName.toLowerCase(), attrs: attrs, kids: kids });
      }
    });
    return out;
  }

  function render(nodes, scope, H) {
    var html = '';
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.t === 'text') { html += esc(interp(n.v, scope)); continue; }
      if (n.name === 'sc-if') {
        var a = attr(n, 'value'), m = a && a.match(ONE);
        if (m && get(scope, m[1])) html += render(n.kids, scope, H);
        continue;
      }
      if (n.name === 'sc-for') {
        var l = attr(n, 'list'), as = attr(n, 'as') || 'item', lm = l && l.match(ONE), list = lm ? get(scope, lm[1]) : [];
        (list || []).forEach(function (it, idx) { var s = Object.create(scope); s[as] = it; s.$index = idx; html += render(n.kids, s, H); });
        continue;
      }
      html += '<' + n.name;
      var small = n.name === 'img' && attr(n, 'data-small') !== null;
      for (var j = 0; j < n.attrs.length; j++) {
        var k = n.attrs[j][0], v = n.attrs[j][1];
        if (k.indexOf('hint-') === 0 || k === 'data-small') continue;
        if (small && k === 'src') { var sv = v.match(ONE) ? get(scope, v.match(ONE)[1]) : interp(v, scope); html += ' src="' + esc(String(sv || '').replace(/\.jpg$/, '-s.jpg')) + '"'; continue; }
        var one = v.match(ONE);
        if (one) {
          var val = get(scope, one[1]);
          if (typeof val === 'function') {
            if (k.indexOf('on') === 0 && H) { var id = H.push(val) - 1; html += ' data-on-' + k.slice(2) + '="' + id + '"'; }
            continue;
          }
          if (BOOL[k]) { if (val) html += ' ' + k; continue; }
          if (val == null || val === false) continue;
          html += ' ' + k + '="' + esc(val) + '"';
        } else {
          html += ' ' + k + (v === '' && BOOL[k] ? '' : '="' + esc(interp(v, scope)) + '"');
        }
      }
      html += '>';
      if (!VOID[n.name]) html += render(n.kids, scope, H) + '</' + n.name + '>';
    }
    return html;
  }
  function attr(n, k) { for (var i = 0; i < n.attrs.length; i++) if (n.attrs[i][0] === k) return n.attrs[i][1]; return null; }

  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (patch) {
    var self = this;
    Object.assign(this.state, typeof patch === 'function' ? patch(this.state) : patch);
    if (this._mounted && !this._queued) {
      this._queued = true;
      (root.requestAnimationFrame || setTimeout)(function () { self._queued = false; self._paint(); });
    }
  };
  DCLogic.prototype._paint = function () {
    var H = [], vals = this.renderVals(), html = render(this._tpl, vals, H);
    this._handlers = H;
    var next = this._el.cloneNode(false); next.innerHTML = html;
    root.morphdom(this._el, next, {
      childrenOnly: true,
      onBeforeElUpdated: function (from, to) {
        if (from.tagName === 'VIDEO' || from.tagName === 'CANVAS') {
          // laat lopende video en WebGL-canvas met rust, werk alleen attributen bij die ertoe doen
          ['class', 'style', 'data-src', 'aria-label'].forEach(function (a) { var v = to.getAttribute(a); if (v == null) from.removeAttribute(a); else if (from.getAttribute(a) !== v) from.setAttribute(a, v); });
          Array.prototype.slice.call(to.attributes).forEach(function (at) { if (at.name.indexOf('data-on-') === 0) from.setAttribute(at.name, at.value); });
          return false;
        }
        return true;
      }
    });
    if (this.componentDidUpdate && this._did) this.componentDidUpdate();
  };

  function mount(el, tplEl, Component) {
    var c = new Component({});
    c._tpl = fromDom(tplEl.content || tplEl);
    c._el = el;
    c._paint();
    c._mounted = true; c._did = true;
    EVENTS.forEach(function (ev) {
      el.addEventListener(ev, function (e) {
        var t = e.target;
        while (t && t !== el.parentNode) {
          if (t.getAttribute && t.hasAttribute('data-on-' + ev)) {
            var fn = c._handlers[+t.getAttribute('data-on-' + ev)];
            if (fn) { var cur = e.currentTarget; try { Object.defineProperty(e, 'currentTarget', { value: t, configurable: true }); } catch (er) {} fn(e); }
            if (ev !== 'scroll') return;
            return;
          }
          if (ev === 'scroll') return; // scroll bubbelt niet: alleen het element zelf
          t = t.parentNode;
        }
      }, ev === 'scroll' ? true : false);
    });
    if (c.componentDidMount) c.componentDidMount();
    root.addEventListener && root.addEventListener('pagehide', function () { if (c.componentWillUnmount) c.componentWillUnmount(); });
    return c;
  }

  /* Node: eerste weergave als HTML (voor zoekmachines en een snelle eerste opbouw) */
  function prerender(tree, Component) {
    var c = new Component({});
    return render(tree, c.renderVals(), null);
  }

  var api = { DCLogic: DCLogic, mount: mount, render: render, fromDom: fromDom, prerender: prerender };
  root.DCLite = api; root.DCLogic = DCLogic;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
