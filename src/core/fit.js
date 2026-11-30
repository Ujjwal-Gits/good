// Names that fit. A family types the couple's names as long as they are ("Shreemati Bishnukumari Shrestha",
// "उज्ज्वलविक्रम शाह रुपाखेती"), and every design sets them as display type, often on one line. This keeps every
// element that shows only the names (the gate, the first screen, the families, the closing, a borrowed part ...)
// inside its box and the screen, at any width, in both languages:
//   1. the design's own size whenever the names fit;
//   2. otherwise the font size comes down just enough, to FLOOR of the design's size at most;
//   3. only then may the names wrap: between the two names first, then at a space (a single word longer than the line
//      may come down to LAST of the size before it breaks, which is the last resort).
// It needs no theme markup: the elements are found by the couple's words (src/config.js shape), and fitted again on a
// resize, a language switch, fonts arriving, a gate opening and a live-preview edit (src/core/live-preview.js
// rewrites the words in place). Nothing animates: a fit is set in one go, before the frame is painted.
// Started by data.js once the invitation is loaded; the styles it switches on are in base.css ([data-nimtto-fit]).
import { config } from '../config.js';

const FLOOR = 0.58;
const LAST = 0.42;
const TOL = 1; // px of overshoot nobody sees (antialiasing, subpixel layout)
const EDGE = 2; // px kept clear of the screen's edge
const SKIP = 'script, style, noscript, template, svg, canvas, textarea, select, input, [data-nimtto-ring], [data-nimtto-hover], [data-nimtto-unavailable], [data-nimtto-showcase]';
const HIDDEN = '.sr-only, .visually-hidden';
// the words that may stand between the two names
const JOIN = ['and', 'weds', 'with', 'र', 'तथा', 'सँग', 'संग', 'अनि', 'एवं'];

const flat = (s) => String(s ?? '').toLowerCase().replace(/\s+/g, '');
const units = new Set();
const state = new WeakMap(); // unit -> { s, mode, orig: Map<el, [value, priority, applied]> }
const dirty = new Set();
let names = [];
let all = false;
let raf = 0;
let timer = 0;
let settleT = 0;
let ro = null;
let io = null;

/** The couple's names, full names and hashtag as the page may show them (no spaces, lower case), longest first. */
function readNames() {
  const out = new Set();
  const c = config.couple || {};
  for (const who of ['bride', 'groom']) {
    for (const k of ['name', 'fullName']) {
      for (const l of ['en', 'ne']) {
        const s = flat(c[who]?.[k]?.[l]);
        if (s.length >= 2) out.add(s);
      }
    }
  }
  const tag = flat(c.hashtag);
  if (tag.length >= 4) out.add(tag);
  names = [...out].sort((a, b) => b.length - a.length);
}

const holdsName = (t) => names.some((n) => t.includes(n));

/** An element that shows nothing but the names (and "&", "and", "र" ... between them). */
function namesOnly(el) {
  let t = flat(el.textContent);
  if (!t || t.length > 400) return false;
  let found = 0;
  for (const n of names) if (t.includes(n)) { t = t.split(n).join(' '); found += 1; }
  if (!found) return false;
  for (const j of JOIN) t = t.split(j).join(' ');
  return !/[\p{L}\p{N}]/u.test(t);
}

/** Finds the elements that show the names under `root` and starts fitting them. */
function discover(root) {
  if (!names.length || !root || root.nodeType !== 1 || !root.isConnected) return;
  if (root.closest(SKIP)) return;
  const hits = [];
  const consider = (el) => {
    if (el.closest(SKIP)) return;
    const t = flat(el.textContent);
    if (t.length < 2 || !holdsName(t)) return;
    // the deepest element holding a whole name
    for (const ch of el.children) if (holdsName(flat(ch.textContent))) return;
    hits.push(el);
  };
  consider(root);
  for (const el of root.querySelectorAll('*')) consider(el);
  for (const el of hits) {
    let u = null;
    for (let e = el; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
      if (namesOnly(e)) u = e; else break;
    }
    if (u) adopt(u);
  }
}

function adopt(u) {
  if (units.has(u)) { dirty.add(u); return; }
  for (const v of units) {
    if (v.contains(u)) { dirty.add(v); return; }
    if (u.contains(v)) drop(v);
  }
  units.add(u);
  // an element the page took out and put back keeps its state (and the sizes to restore)
  if (!state.has(u)) state.set(u, { s: 1, mode: '', orig: new Map() });
  if (!u.hasAttribute('data-nimtto-fit')) u.setAttribute('data-nimtto-fit', state.get(u).mode);
  const frame = blockOf(u);
  for (const el of [u, frame, frame?.parentElement]) if (el && el !== document.body) ro?.observe(el);
  io?.observe(frame || u);
  dirty.add(u);
}

function drop(u) {
  reset(u);
  u.removeAttribute('data-nimtto-fit');
  units.delete(u);
  dirty.delete(u);
}

/** The element itself or its nearest ancestor that is not inline: the box its words are laid out in. */
function blockOf(el) {
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    const d = getComputedStyle(e).display;
    if (d !== 'inline' && d !== 'contents') return e;
  }
  return null;
}

/** Where a text may go, left to right on screen: its boxes up to the first one taken out of the flow, any box that
 *  clips it, and the screen. */
function boundsOf(p) {
  const out = [];
  let free = false;
  for (let e = p; e && e !== document.body && e !== document.documentElement; e = e.parentElement) {
    if (!(e instanceof HTMLElement)) continue;
    const cs = getComputedStyle(e);
    if (cs.display === 'inline' || cs.display === 'contents') continue;
    if (/auto|scroll/.test(cs.overflowX)) break; // words in a scroller scroll
    const clips = /hidden|clip/.test(cs.overflowX);
    if ((!free || clips) && e.clientWidth >= 8) {
      const r = e.getBoundingClientRect();
      const sx = e.offsetWidth ? r.width / e.offsetWidth : 1;
      const left = r.left + e.clientLeft * sx;
      out.push([left, left + e.clientWidth * sx]);
    }
    if (cs.position === 'absolute' || cs.position === 'fixed') free = true;
  }
  return out;
}

/** 1 when every word of the unit is where it may be; else about the share of the size that would fit. null: unseen. */
function room(u) {
  let need = 1;
  let seen = false;
  const vw = document.documentElement.clientWidth || innerWidth;
  const range = document.createRange();
  const walk = document.createTreeWalker(u, NodeFilter.SHOW_TEXT);
  const bounds = new Map();
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.nodeValue.trim()) continue;
    const p = n.parentElement;
    if (!p || p.closest(HIDDEN) || p.closest(SKIP)) continue;
    range.selectNodeContents(n);
    let L = Infinity;
    let R = -Infinity;
    for (const q of range.getClientRects()) if (q.width > 0.5 && q.height > 0.5) { L = Math.min(L, q.left); R = Math.max(R, q.right); }
    if (!(R > L)) continue;
    seen = true;
    if (!bounds.has(p)) bounds.set(p, boundsOf(p));
    // the screen too, unless the words are wholly off it (a panel not scrolled in yet, a door slid away)
    const screen = R > 0 && L < vw ? [[EDGE, vw - EDGE]] : [];
    for (const [bl, br] of [...bounds.get(p), ...screen]) {
      const over = Math.max(0, bl - L) + Math.max(0, R - br);
      if (over > TOL) need = Math.min(need, Math.max(0.05, (R - L - over) / (R - L)));
    }
  }
  range.detach?.();
  return seen ? need : null;
}

const SIZE = 'font-size';
/** Back to the design's own size and wrapping (keeps a size the theme set inline since). */
function reset(u) {
  const st = state.get(u);
  if (!st) return;
  for (const [el, [value, prio, applied]] of st.orig) {
    if (el.style.getPropertyValue(SIZE) !== applied) continue; // the theme set its own size since: keep it
    if (value) el.style.setProperty(SIZE, value, prio); else el.style.removeProperty(SIZE);
  }
  st.orig.clear();
  st.s = 1;
  setMode(u, '');
}

function setMode(u, mode) {
  const st = state.get(u);
  if (st) st.mode = mode;
  if (mode === 'wrap') {
    // each name kept whole on a line while it fits, so the wrap falls between the names first (inline ones, as shown now)
    for (const el of [u, ...u.querySelectorAll('*')]) {
      if (!holdsName(flat(el.textContent)) || [...el.children].some((ch) => holdsName(flat(ch.textContent)))) continue;
      if (getComputedStyle(el).display === 'inline') el.setAttribute('data-nimtto-name', '');
    }
  } else if (!mode) for (const el of [u, ...u.querySelectorAll('[data-nimtto-name]')]) el.removeAttribute('data-nimtto-name');
  if (u.getAttribute('data-nimtto-fit') !== mode) u.setAttribute('data-nimtto-fit', mode);
}

/** Every element's own size in the design (px), read once per fit. */
function sizesOf(u) {
  const out = [];
  for (const el of [u, ...u.querySelectorAll('*')]) {
    if (!(el instanceof HTMLElement)) continue;
    const px = parseFloat(getComputedStyle(el).fontSize);
    if (px > 0) out.push([el, px]);
  }
  return out;
}

function apply(u, sizes, s) {
  const st = state.get(u);
  for (const [el, px] of sizes) {
    if (!st.orig.has(el)) st.orig.set(el, [el.style.getPropertyValue(SIZE), el.style.getPropertyPriority(SIZE), '']);
    el.style.setProperty(SIZE, `${(px * s).toFixed(2)}px`, 'important');
    st.orig.get(el)[2] = el.style.getPropertyValue(SIZE); // as the browser writes it back ("21.5px")
  }
  st.s = s;
}

/** What a fit depends on: the screen, the language, the words, where the unit and its parent sit. */
function keyOf(u) {
  const f = blockOf(u) || u;
  const box = (e) => { const r = e?.getBoundingClientRect(); return r ? `${Math.round(r.left)},${Math.round(r.width)}` : ''; };
  return `${document.documentElement.clientWidth}|${document.documentElement.dataset.lang}|${u.textContent.length}|${box(f)}|${box(f.parentElement)}`;
}

function fit(u) {
  const st = state.get(u);
  if (!st || !u.isConnected) { units.delete(u); return; }
  if (st.s === 1 && !st.mode) {
    const need = room(u);
    if (need === null || need >= 1) return; // the design's own size fits: nothing to write
  } else if (st.key === keyOf(u) && (room(u) ?? 1) >= 1) return; // fitted for this very layout already
  // no transition may carry the sizes (a reduced-motion page gives every property one): set and read them at once
  u.setAttribute('data-nimtto-fitting', '');
  try {
    reset(u);
    let need = room(u);
    if (need === null || need >= 1) return;
    const sizes = sizesOf(u);
    let s = 1;
    // 1. smaller, as designed; 2. wrapping between the names, then at spaces; 3. a word that still cannot fit breaks
    for (let i = 0; i < 14 && need < 1; i++) {
      const min = st.mode ? LAST : FLOOR;
      if (s > min + 0.005) s = Math.max(min, s * need * 0.985);
      else if (!st.mode) setMode(u, 'wrap');
      else if (st.mode === 'wrap') setMode(u, 'break');
      else break;
      apply(u, sizes, s);
      need = room(u) ?? 1;
    }
    st.key = keyOf(u);
  } finally {
    u.removeAttribute('data-nimtto-fitting');
  }
}

function flush() {
  cancelAnimationFrame(raf);
  clearTimeout(timer);
  raf = 0;
  timer = 0;
  if (all) { for (const u of units) dirty.add(u); all = false; }
  const list = [...dirty];
  dirty.clear();
  for (const u of list) {
    try { fit(u); } catch (err) { console.warn('[fit]', err); }
  }
}

/** Fit on the next frame (rAF waits in a hidden tab or a paused preview: a timer stands in). */
function schedule() {
  if (raf || timer) return;
  raf = requestAnimationFrame(flush);
  timer = setTimeout(flush, 150);
}

const refitAll = () => { all = true; schedule(); };

const nextFrame = (cb) => {
  let done = false;
  const go = () => { if (!done) { done = true; cb(); } };
  requestAnimationFrame(go);
  setTimeout(go, 100);
};
const spot = (u) => { const r = (blockOf(u) || u).getBoundingClientRect(); return `${Math.round(r.left * 2)},${Math.round(r.width * 2)}`; };
/**
 * Once animations have had time to finish (an opening, a reveal, a panel sliding in), fit again at rest: a unit is
 * fitted when it holds still across sideways frames (scrolling up and down is still), else looked at again shortly.
 */
function settle(ms = 1200, list = null, tries = 0) {
  if (!list) clearTimeout(settleT);
  const t = setTimeout(() => {
    const us = (list || [...units]).filter((u) => u.isConnected && units.has(u));
    const before = new Map(us.map((u) => [u, spot(u)]));
    nextFrame(() => {
      const moving = [];
      for (const u of us) {
        if (spot(u) === before.get(u)) dirty.add(u); else moving.push(u);
      }
      if (dirty.size) flush();
      if (moving.length && tries < 12) settle(300, moving, tries + 1);
    });
  }, ms);
  if (!list) settleT = t;
}

function unitOf(node) {
  for (let e = node?.nodeType === 1 ? node : node?.parentElement; e && e !== document.body; e = e.parentElement) if (units.has(e)) return e;
  return null;
}

/** Starts fitting the couple's names on this page (once). */
export function startFit() {
  if (startFit.on || typeof document === 'undefined' || !document.body) return;
  startFit.on = true;
  readNames();
  const widths = new WeakMap();
  if (typeof ResizeObserver === 'function') {
    ro = new ResizeObserver((entries) => {
      let any = false;
      for (const e of entries) {
        const w = Math.round((e.contentBoxSize?.[0]?.inlineSize ?? e.contentRect.width) * 2) / 2;
        if (widths.get(e.target) === w) continue;
        widths.set(e.target, w);
        any = true;
      }
      if (any) refitAll();
    });
  }
  if (typeof IntersectionObserver === 'function') {
    io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) settle(900);
    });
  }
  const pending = new Set();
  const mo = new MutationObserver((records) => {
    for (const r of records) {
      const u = unitOf(r.target);
      if (u) dirty.add(u);
      if (r.type === 'characterData') { if (!u) pending.add(r.target.parentElement); continue; }
      // only what was added is searched (a find climbs to the element that shows both names)
      for (const n of r.addedNodes) {
        if (unitOf(n)) continue;
        pending.add(n.nodeType === 1 ? n : n.parentElement);
      }
    }
    if (pending.size) {
      readNames();
      for (const el of pending) if (el && el.isConnected && !unitOf(el)) discover(el);
      pending.clear();
    }
    if (dirty.size) schedule();
  });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  // a gate opening, a chapter turning, the language: the page's own state classes (an observer of their own: a second
  // observe() of <body> would replace the one above)
  const states = new MutationObserver(() => settle(400));
  states.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  states.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-lang'] });
  addEventListener('resize', refitAll);
  addEventListener('orientationchange', () => { refitAll(); settle(500); });
  document.addEventListener('langchange', () => { readNames(); discover(document.body); refitAll(); settle(); });
  document.fonts?.ready?.then(() => { refitAll(); settle(); });
  document.fonts?.addEventListener?.('loadingdone', refitAll);
  addEventListener('load', () => { refitAll(); settle(); });
  // the theme renders right after loadInvitation() resolves: look once it has
  queueMicrotask(() => { discover(document.body); schedule(); settle(); });
  if (import.meta.env.DEV) {
    window.__nimttoFit = () => [...units].map((u) => ({ el: `${u.tagName.toLowerCase()}.${String(u.className).trim().split(/\s+/).join('.')}`, s: state.get(u)?.s, mode: state.get(u)?.mode, text: u.textContent.trim().slice(0, 50) }));
    window.__nimttoFit.room = (el) => [room(el), [...el.querySelectorAll('*')].map((p) => [p.className, boundsOf(p)])];
  }
}
