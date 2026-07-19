/* Rep-Eat — tiny render helpers + design-system components (vanilla JS).
   Screens are rendered to HTML strings each state change; interactivity is wired
   through a per-render handler registry so we can keep closures like the original. */
(function () {
  'use strict';

  // ---- handler registry (reset each render) ----
  const handlers = new Map();
  let hid = 0;
  function resetHandlers() { handlers.clear(); hid = 0; }
  // bind(fn) -> id string usable in data-tap / data-change
  function bind(fn) {
    if (typeof fn !== 'function') return '';
    const id = 'h' + (hid++);
    handlers.set(id, fn);
    return id;
  }
  function callHandler(id, ev) {
    const fn = handlers.get(id);
    if (fn) fn(ev);
  }

  // ---- helpers ----
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  // serialize a style object to a CSS string; numeric values for length-ish props get px
  const UNITLESS = new Set(['opacity', 'zIndex', 'fontWeight', 'lineHeight', 'flex', 'flexGrow', 'flexShrink', 'order']);
  function css(obj) {
    if (!obj) return '';
    if (typeof obj === 'string') return obj;
    return Object.keys(obj).map(function (k) {
      let v = obj[k];
      if (v == null || v === false) return '';
      const prop = k.replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); });
      if (typeof v === 'number' && !UNITLESS.has(k)) v = v + 'px';
      return prop + ':' + v;
    }).filter(Boolean).join(';');
  }
  function cx() {
    return Array.prototype.filter.call(arguments, Boolean).join(' ');
  }

  // ---- Icon (inline SVG from vendored Lucide set) ----
  const ICONS = window.REPEAT_ICONS || {};
  function icon(name, opts) {
    opts = opts || {};
    const size = opts.size || 20;
    const color = opts.color || 'currentColor';
    const sw = opts.strokeWidth || 2;
    const inner = ICONS[name] || '';
    const style = 'width:' + size + 'px;height:' + size + 'px;color:' + color + ';' + (opts.style || '');
    return '<svg class="lu" xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + sw +
      '" stroke-linecap="round" stroke-linejoin="round" style="' + style + '">' + inner + '</svg>';
  }

  // ---- Button ----
  function Button(o) {
    o = o || {};
    const variant = o.variant || 'primary';
    const size = o.size || 'md';
    const tap = o.onClick ? ' data-tap="' + bind(o.onClick) + '"' : '';
    const dis = o.disabled ? ' disabled' : '';
    const cls = cx('btn', 'btn--' + variant, 'btn--' + size, o.full && 'btn--full');
    const inner = (o.icon ? icon(o.icon, { size: 18 }) : '') + '<span>' + (o.label != null ? esc(o.label) : (o.html || '')) + '</span>';
    return '<button class="' + cls + '"' + tap + dis + (o.style ? ' style="' + css(o.style) + '"' : '') + '>' + inner + '</button>';
  }

  // ---- IconButton ----
  function IconButton(o) {
    o = o || {};
    const size = o.size || 'md';
    const variant = o.variant || 'secondary';
    const px = { sm: 32, md: 40, lg: 56 }[size] || 40;
    const tap = o.onClick ? ' data-tap="' + bind(o.onClick) + '"' : '';
    const cls = cx('iconbtn', 'iconbtn--' + size, 'iconbtn--' + variant);
    const lbl = o.label ? ' aria-label="' + esc(o.label) + '"' : '';
    return '<button class="' + cls + '"' + tap + lbl + '>' + icon(o.name, { size: Math.round(px * 0.45) }) + '</button>';
  }

  // ---- Badge ----
  function Badge(o) {
    o = o || {};
    const tone = o.tone || 'neutral';
    return '<span class="' + cx('badge', 'badge--' + tone) + '">' + (o.html || esc(o.label)) + '</span>';
  }

  // ---- Card ----
  function Card(o, inner) {
    o = o || {};
    const style = 'padding:' + (o.padding || 'var(--space-5)') + ';' + css(o.style || {});
    const tap = o.onClick ? ' data-tap="' + bind(o.onClick) + '"' : '';
    const cls = cx('card', o.elevated && 'card--elevated', o.className);
    return '<div class="' + cls + '" style="' + style + '"' + tap + '>' + (inner || '') + '</div>';
  }

  // ---- StatNumber ----
  function StatNumber(o) {
    o = o || {};
    const fs = { xl: 'var(--fs-data-xl)', lg: 'var(--fs-data-lg)', md: 'var(--fs-data-md)' }[o.size || 'lg'] || 'var(--fs-data-lg)';
    let h = '<div>';
    if (o.label) h += '<div style="font-size:var(--fs-caption);color:var(--text-tertiary);letter-spacing:var(--ls-wide);text-transform:uppercase;margin-bottom:4px">' + esc(o.label) + '</div>';
    h += '<div style="display:flex;align-items:baseline;gap:6px">' +
      '<span style="font-family:var(--font-mono);font-weight:700;font-size:' + fs + ';color:var(--text-primary);letter-spacing:var(--ls-data);line-height:var(--lh-tight)">' + esc(o.value) + '</span>';
    if (o.unit) h += '<span style="font-family:var(--font-mono);font-size:var(--fs-h3);color:var(--text-tertiary)">' + esc(o.unit) + '</span>';
    h += '</div></div>';
    return h;
  }

  // ---- ProgressRing ----
  function ProgressRing(o) {
    o = o || {};
    const size = o.size || 88, stroke = o.stroke || 8;
    const r = (size - stroke) / 2;
    const c = 2 * Math.PI * r;
    const pct = Math.min(1, Math.max(0, o.value / (o.max || 100)));
    const color = o.accent === 'secondary' ? 'var(--accent-secondary)' : 'var(--accent-primary)';
    let h = '<div style="position:relative;width:' + size + 'px;height:' + size + 'px">';
    h += '<svg width="' + size + '" height="' + size + '" style="transform:rotate(-90deg)">';
    h += '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke="var(--bg-elevated)" stroke-width="' + stroke + '" fill="none"/>';
    h += '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" stroke="' + color + '" stroke-width="' + stroke +
      '" fill="none" stroke-dasharray="' + c + '" stroke-dashoffset="' + (c * (1 - pct)) + '" stroke-linecap="round" style="transition:stroke-dashoffset var(--transition-base)"/>';
    h += '</svg>';
    h += '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">' +
      '<div style="font-family:var(--font-mono);font-weight:700;font-size:var(--fs-body);color:var(--text-primary)">' + esc(o.label) + '</div>';
    if (o.sub) h += '<div style="font-size:10px;color:var(--text-tertiary)">' + esc(o.sub) + '</div>';
    h += '</div></div>';
    return h;
  }

  // ---- Sparkline ----
  function Sparkline(o) {
    o = o || {};
    const points = o.points || [];
    const width = o.width || 160, height = o.height || 44;
    const color = o.accent === 'secondary' ? 'var(--accent-secondary)' : 'var(--accent-primary)';
    const min = Math.min.apply(null, points), max = Math.max.apply(null, points);
    const range = (max - min) || 1;
    const step = width / (points.length - 1 || 1);
    const path = points.map(function (p, i) {
      return (i === 0 ? 'M' : 'L') + ' ' + (i * step) + ' ' + (height - (p - min) / range * height);
    }).join(' ');
    const lastY = height - (points[points.length - 1] - min) / range * height;
    return '<svg width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '" style="max-width:100%">' +
      '<path d="' + path + '" fill="none" stroke="' + color + '" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<circle cx="' + width + '" cy="' + lastY + '" r="3.5" fill="' + color + '"/></svg>';
  }

  // ---- Stepper ----
  function Stepper(o) {
    o = o || {};
    const cls = cx('stepper', 'stepper--' + (o.size || 'lg'));
    return '<div class="' + cls + '">' +
      IconButton({ name: 'minus', variant: 'secondary', size: 'lg', label: 'Disminuir', onClick: o.onDec }) +
      '<div class="stepper__val"><div class="stepper__num">' + esc(o.value) + '</div>' +
      (o.unit ? '<div class="stepper__unit">' + esc(o.unit) + '</div>' : '') + '</div>' +
      IconButton({ name: 'plus', variant: 'primary', size: 'lg', label: 'Aumentar', onClick: o.onInc }) +
      '</div>';
  }

  // ---- Switch ----
  function Switch(o) {
    o = o || {};
    const tap = o.onChange ? ' data-tap="' + bind(function () { o.onChange(!o.checked); }) + '"' : '';
    return '<label class="switch">' +
      (o.label ? '<span class="switch__label">' + esc(o.label) + '</span>' : '') +
      '<span class="switch__track' + (o.checked ? ' on' : '') + '"' + tap + '><span class="switch__knob"></span></span>' +
      '</label>';
  }

  // ---- BottomNav ----
  function BottomNav(o) {
    o = o || {};
    return '<nav class="bottomnav">' + o.items.map(function (it) {
      const tap = ' data-tap="' + bind(function () { o.onChange && o.onChange(it.value); }) + '"';
      return '<button class="bottomnav__item' + (o.active === it.value ? ' active' : '') + '"' + tap + '>' +
        icon(it.icon, { size: 22 }) + '<span>' + esc(it.label) + '</span></button>';
    }).join('') + '</nav>';
  }

  // ---- Toast ----
  function Toast(o) {
    o = o || {};
    const tone = o.tone || 'accent';
    const glow = tone === 'accent' ? 'var(--glow-accent)' : 'none';
    const border = tone === 'accent' ? 'var(--accent-primary)' : 'var(--border-default)';
    return '<div class="toast-wrap" style="display:flex;align-items:center;gap:10px;background:var(--bg-elevated);border:1px solid ' + border +
      ';border-radius:var(--radius-md);padding:12px 18px;color:var(--text-primary);font-size:var(--fs-body);font-weight:500;box-shadow:' + glow + '">' +
      icon('zap', { size: 18, color: 'var(--accent-primary)' }) + '<span>' + esc(o.label) + '</span></div>';
  }

  window.UI = {
    resetHandlers, bind, callHandler, esc, css, cx, icon,
    Button, IconButton, Badge, Card, StatNumber, ProgressRing, Sparkline, Stepper, Switch, BottomNav, Toast
  };
})();
