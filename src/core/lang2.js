// The invitation's second language (docs/GUESTS-PLATFORM.md "Languages"): नेपाली (the default), हिन्दी, मैथिली or
// नेपाल भाषा, beside English. `lang2` lives in the invitation data; the `ne` side of every {en, ne} text holds that
// language's words (the couple's own words stay as typed). This file holds the choice and supplies the fixed words a
// guest sees (src/core/strings/<lang>.js):
//
//   t('rsvp.send', 'Send your reply')        -> { en: 'Send your reply', ne: <the second language's words> }
//   t('count.daysLeft', `${n} days to go`, { n }) -> {n} becomes the number in Devanagari digits
//   phrase(ne)                                -> a design's default Nepali words in the second language, when known
//
// `ne` is read when the page draws it (a getter), so a theme's word tables built at load time still follow the
// invitation's language. On the page, lang2 also sets the `lang` attribute (hi, mai, new) of the second-language
// text, the language switch's label and <html lang> while that side shows (src/core/i18n.js initLang).
// No DOM at import time: the server reads the tables too.
import ne, { cal as neCal } from './strings/ne.js';
import hi, { cal as hiCal, words as hiWords } from './strings/hi.js';
import mai, { cal as maiCal, words as maiWords } from './strings/mai.js';
import nw, { cal as newCal, words as newWords } from './strings/new.js';

export const LANGS = Object.freeze(['ne', 'hi', 'mai', 'new']);
export const isLang2 = (v) => typeof v === 'string' && LANGS.includes(v);
const TABLES = { ne, hi, mai, new: nw };
const CALS = { ne: neCal, hi: hiCal, mai: maiCal, new: newCal };
const WORDS = { ne: {}, hi: hiWords, mai: maiWords, new: newWords };

/** The language's own name (the switch and the studio). */
export const LABEL = Object.freeze({ ne: 'नेपाली', hi: 'हिन्दी', mai: 'मैथिली', new: 'नेपाल भाषा' });
/** Its name in English (screen readers, the studio). */
export const ENGLISH = Object.freeze({ ne: 'Nepali', hi: 'Hindi', mai: 'Maithili', new: 'Nepal Bhasa (Newari)' });
/** What the small language button shows while English is on. */
export const SHORT = Object.freeze({ ne: 'ने', hi: 'हि', mai: 'मै', new: 'नेभा' });

let L2 = 'ne';
/** The page's second language: 'ne' | 'hi' | 'mai' | 'new'. */
export const lang2 = () => L2;
export function setLang2(v) { L2 = isLang2(v) ? v : 'ne'; return L2; }

const DIGITS = '०१२३४५६७८९';
const deva = (v) => (typeof v === 'number' || /^\d+$/.test(String(v)) ? String(v).replace(/\d/g, (d) => DIGITS[d]) : String(v ?? ''));
const fill = (s, vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? deva(vars[k]) : m)) : s);

/** The second language's words for a key (numbers in vars become Devanagari digits). `lang` for the server. */
export const s2 = (key, vars, lang = L2) => fill(TABLES[lang]?.[key] ?? ne[key] ?? '', vars);

/** A fixed bilingual text: { en, ne } with `ne` in the page's second language. */
export function t(key, en, vars) {
  if (!(key in ne)) console.warn(`[lang2] unknown string "${key}"`);
  return Object.freeze({ en: String(en ?? ''), get ne() { return s2(key, vars); } });
}

/** A design's default Nepali words (a theme's text slot) in the second language, when the table knows them. */
export const phrase = (words, lang = L2) => (lang === 'ne' || !words ? words : WORDS[lang]?.[String(words).trim()] ?? words);

/** Date and time words of a language (src/core/i18n.js). */
export const calOf = (lang = L2) => CALS[lang] || neCal;
/** "first", "second" … (i from 0) in the second language; past the list, the number. */
export const ordinal = (i, lang = L2) => calOf(lang).ord[i] ?? deva(i + 1);

/**
 * On the page: the second-language text carries its own `lang` (hi, mai, new), so screen readers and fonts treat it
 * right. bi() writes it directly; this catches markup a design writes by hand (lang="ne") and anything drawn later.
 */
export function startLang2Dom(root = document.documentElement) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.lang2 = L2;
  if (L2 === 'ne') return;
  const fix = (el) => { if (el.getAttribute('lang') === 'ne') el.setAttribute('lang', L2); };
  const sweep = (node) => {
    if (node.nodeType !== 1) return;
    fix(node);
    node.querySelectorAll?.('[lang="ne"]').forEach(fix);
  };
  sweep(root);
  new MutationObserver((list) => {
    for (const r of list) {
      if (r.type === 'attributes') fix(r.target);
      else r.addedNodes.forEach(sweep);
    }
  }).observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['lang'] });
}
