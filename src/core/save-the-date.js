// Save the Date (stream O, docs/GUESTS-PLATFORM.md "Occasions"): a wedding invitation whose occasion is
// 'save-the-date' shows ONE calm screen instead of its design's full page: the names, the date in AD and B.S., the
// city, a countdown, "Formal invitation to follow", add to calendar and share. It works for every wedding design
// without touching any of them: src/core/data.js mounts it in place of the design (whose own code then never renders)
// and it borrows the design's colours and display face from its CSS tokens (the suite's --su-*, the international
// --vw-*, else the shared base tokens), so it looks like the card that will follow.
//
// The couple turns it into the full invitation later by choosing the occasion "Wedding" in the studio; the link
// stays the same. Motion: the date settles in once (transform/opacity); nothing moves under reduced motion.
import { bi, esc, neNum, dateOf, bsDateOf, initLang, timeZone } from './i18n.js';
import { photoUrl } from '../photos.js';
import { madeWith } from './madewith.js';

const W = {
  kicker: { en: 'Save the date', ne: 'मिति सम्झनुहोस्' },
  marry: { en: 'are getting married', ne: 'को शुभ विवाह' },
  follow: { en: 'Formal invitation to follow', ne: 'औपचारिक निम्तो पछि आउनेछ' },
  calendar: { en: 'Add to calendar', ne: 'क्यालेन्डरमा थप्नुहोस्' },
  google: { en: 'Google Calendar', ne: 'गुगल क्यालेन्डर' },
  share: { en: 'Share', ne: 'पठाउनुहोस्' },
  copied: { en: 'Link copied', ne: 'लिङ्क कपी भयो' },
  days: { en: 'Days', ne: 'दिन' }, hours: { en: 'Hours', ne: 'घण्टा' }, minutes: { en: 'Minutes', ne: 'मिनेट' }, seconds: { en: 'Seconds', ne: 'सेकेन्ड' },
  today: { en: 'Today is the day', ne: 'आज शुभ दिन' },
  lang: { en: 'नेपाली', ne: 'English' },
};

const CSS = `
html[data-lang='en'] .std .l-ne,html[data-lang='ne'] .std .l-en{display:none!important}
.std .l-ne,.std [lang='ne']{letter-spacing:0!important;text-transform:none!important;font-feature-settings:"locl" 0}
.std .sr-only{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}
.std{--std-bg:#fff;--std-ink:#1d1a1c;--std-dim:#5b5458;--std-accent:#a8123a;--std-accent-ink:#fff;--std-line:rgba(0,0,0,.12);
  --std-display:Georgia,serif;--std-deva:'Mukta','Noto Serif Devanagari',serif;--std-body:'Mukta','Segoe UI',sans-serif;
  position:fixed;inset:0;z-index:2147483000;overflow:auto;overscroll-behavior:contain;background:var(--std-bg);color:var(--std-ink);
  font:400 17px/1.6 var(--std-body);display:grid;place-items:center;padding:max(20px,env(safe-area-inset-top)) 16px max(24px,env(safe-area-inset-bottom))}
.std *{box-sizing:border-box}
.std__card{position:relative;width:min(100%,560px);display:grid;justify-items:center;gap:clamp(14px,2.4vh,22px);text-align:center;padding:clamp(28px,5vh,56px) clamp(18px,5vw,48px)}
.std__card::before{content:"";position:absolute;inset:0;border:1px solid var(--std-line);border-radius:4px;pointer-events:none}
.std__card::after{content:"";position:absolute;inset:7px;border:1px solid var(--std-line);border-radius:2px;pointer-events:none}
.std__kicker{margin:0;font:600 13px/1.3 var(--std-body);letter-spacing:.32em;text-transform:uppercase;color:var(--std-accent)}
.std__kicker .l-ne{letter-spacing:0;text-transform:none;font-size:16px}
.std__pic{margin:0;max-width:min(100%,300px);max-height:28svh;display:flex;justify-content:center}
.std__pic img{display:block;max-width:100%;max-height:28svh;width:auto;height:auto;border-radius:3px}
.std__names{margin:0;font:400 clamp(38px,9vw,64px)/1.08 var(--std-display);letter-spacing:-.01em;overflow-wrap:anywhere}
.std__names .l-ne{font-family:var(--std-deva);line-height:1.35;font-size:.86em}
.std__names i{display:block;font-style:normal;font-size:.42em;line-height:1.6;color:var(--std-accent)}
.std__marry{margin:-6px 0 0;color:var(--std-dim);font-size:17px}
.std__date{display:grid;gap:4px;justify-items:center;padding:14px 0;border-top:1px solid var(--std-line);border-bottom:1px solid var(--std-line);width:min(100%,380px)}
.std__day{font:400 clamp(30px,7vw,44px)/1.15 var(--std-display)}
.std__day .l-ne{font-family:var(--std-deva);font-size:.82em;line-height:1.5}
.std__bs{color:var(--std-dim);font-size:16px}
.std__bs .l-ne{font-size:17px}
.std__city{margin:0;font:500 18px/1.5 var(--std-body)}
.std__count{display:flex;gap:clamp(10px,3vw,22px);list-style:none;margin:0;padding:0}
.std__count li{display:grid;justify-items:center;min-width:56px}
.std__count b{font:400 clamp(26px,6vw,34px)/1.1 var(--std-display);font-variant-numeric:tabular-nums}
.std__count span{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--std-dim)}
.std__count span.l-ne{letter-spacing:0;text-transform:none;font-size:14px}
.std__done{margin:0;font:500 18px/1.4 var(--std-body);color:var(--std-accent)}
.std__follow{margin:0;font:italic 400 18px/1.5 var(--std-display);color:var(--std-dim)}
.std__follow .l-ne{font-style:normal;font-family:var(--std-body)}
.std__acts{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.std__btn{min-height:46px;padding:0 20px;border-radius:999px;border:1px solid var(--std-accent);background:var(--std-accent);color:var(--std-accent-ink);
  font:500 15px/1 var(--std-body);cursor:pointer;display:inline-flex;align-items:center;gap:8px;text-decoration:none;transition:transform .2s cubic-bezier(.2,.8,.2,1),opacity .2s}
.std__btn--line{background:transparent;color:var(--std-accent)}
.std__btn:hover{transform:translateY(-1px)}
.std__btn:focus-visible,.std__lang:focus-visible{outline:2px solid var(--std-accent);outline-offset:3px}
.std__lang{position:fixed;top:max(12px,env(safe-area-inset-top));right:12px;z-index:2;min-height:40px;padding:0 14px;border-radius:999px;border:1px solid var(--std-line);
  background:var(--std-bg);color:var(--std-ink);font:500 14px/1 var(--std-body);cursor:pointer}
.std__note{min-height:1.4em;margin:0;font-size:14px;color:var(--std-dim)}
.std .madewith{margin-top:4px}
.std [data-std-in]{opacity:0;transform:translateY(14px)}
.std.is-in [data-std-in]{opacity:1;transform:none;transition:opacity .7s cubic-bezier(.22,.8,.24,1),transform .7s cubic-bezier(.22,.8,.24,1)}
.std.is-in [data-std-in="2"]{transition-delay:.12s}.std.is-in [data-std-in="3"]{transition-delay:.24s}.std.is-in [data-std-in="4"]{transition-delay:.36s}
@media (max-width:899px){.std{padding-top:max(60px,env(safe-area-inset-top))}}
@media (min-width:900px){
  .std__card.has-pic{width:min(100%,1040px);grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);column-gap:clamp(32px,5vw,72px);align-items:center;text-align:center}
  .std__card.has-pic>*{grid-column:2}
  .std__card.has-pic>.std__pic{grid-column:1;grid-row:1/span 9;max-width:100%;max-height:none;align-self:center}
  .std__card.has-pic>.std__pic img{max-height:min(74svh,640px)}
}
@media (prefers-reduced-motion:reduce){.std [data-std-in]{opacity:1;transform:none;transition:none!important}.std__btn{transition:none}}
`;

/** The design's tokens: the first family it defines (suite, international, base), as the screen's colours and faces. */
function tokens() {
  const cs = getComputedStyle(document.body);
  const g = (n) => cs.getPropertyValue(n).trim();
  const fam = g('--su-bg') ? 'su' : g('--vw-bg') ? 'vw' : '';
  const pick = (...names) => names.map(g).find(Boolean) || '';
  const t = fam === 'su'
    ? { bg: pick('--su-paper', '--su-bg'), ink: pick('--su-ink'), dim: pick('--su-ink-2', '--su-ink'), accent: pick('--su-accent'), accentInk: pick('--su-accent-ink'), display: pick('--su-f-display'), deva: pick('--su-f-deva'), body: pick('--su-f-body') }
    : fam === 'vw'
      ? { bg: pick('--vw-bg'), ink: pick('--vw-ink'), dim: pick('--vw-ink-2', '--vw-dim', '--vw-ink'), accent: pick('--vw-accent'), accentInk: pick('--vw-accent-ink', '--vw-bg'), display: pick('--vw-f-display', '--vw-display'), deva: '', body: pick('--vw-f-body', '--vw-body') }
      : { bg: pick('--paper', '--bg'), ink: pick('--paper-ink', '--ink'), dim: pick('--paper-dim', '--ink-dim'), accent: pick('--paper-accent', '--accent'), accentInk: pick('--paper', '--btn-ink'), display: pick('--f-display'), deva: pick('--f-deva-display', '--f-deva'), body: pick('--f-body') };
  const out = {};
  for (const [k, v] of Object.entries({ '--std-bg': t.bg, '--std-ink': t.ink, '--std-dim': t.dim, '--std-accent': t.accent, '--std-accent-ink': t.accentInk, '--std-display': t.display, '--std-deva': t.deva, '--std-body': t.body })) {
    if (v && !/url\(|;|[<>{}]/.test(v)) out[k] = v;
  }
  return out;
}

const pad = (n) => String(n).padStart(2, '0');
/** 'YYYYMMDD' of the wedding day at the venue. */
const ymd = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: timeZone() }).format(new Date(iso)).replace(/-/g, '');
const nextDay = (d) => { const t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8) + 1)); return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}`; };
const icsText = (s) => String(s || '').replace(/[\\;,]/g, (m) => `\\${m}`).replace(/\r?\n/g, '\\n');

/** An all-day calendar entry for the wedding day (the times come with the formal invitation). */
function calendarFile(title, place, day) {
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nimtto//Save the Date//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:save-the-date-${day}@nimtto.com`, `DTSTAMP:${now}`, `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${nextDay(day)}`,
    `SUMMARY:${icsText(title)}`, `LOCATION:${icsText(place)}`, `DESCRIPTION:${icsText('Save the date. Formal invitation to follow.')}`, 'END:VEVENT', 'END:VCALENDAR'];
  return new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
}

/** Mounts the Save the Date screen for `config` (a wedding invitation). Returns the element. */
export function mountSaveTheDate(config) {
  const c = config.couple || {};
  const nm = (p) => ({ en: String(p?.name?.en || p?.name?.ne || ''), ne: String(p?.name?.ne || p?.name?.en || '') });
  const bride = nm(c.bride);
  const groom = nm(c.groom);
  const iso = config.weddingDate;
  const ok = Number.isFinite(Date.parse(iso));
  const ad = ok ? dateOf(iso) : { en: '', ne: '' };
  const bs = ok ? bsDateOf(iso, config.weddingDateBS) : { en: '', ne: '' };
  const city = { en: config.city?.en || config.city?.ne || '', ne: config.city?.ne || config.city?.en || '' };
  const photo = (c.portraits || []).find((p) => p?.photo)?.photo || null;
  const title = `${bride.en} & ${groom.en} · Wedding`;

  const style = document.createElement('style');
  style.id = 'std-style';
  style.textContent = CSS;
  document.head.append(style);
  document.body.classList.remove('is-gated');
  for (const g of document.querySelectorAll('body > [id^="gate"], #gate')) g.hidden = true;

  const el = document.createElement('main');
  el.className = 'std';
  el.id = 'top';
  el.setAttribute('aria-label', `Save the date: ${bride.en} and ${groom.en}`);
  for (const [k, v] of Object.entries(tokens())) el.style.setProperty(k, v);
  const cell = (u, label) => `<li><b data-u="${u}">${bi({ en: '00', ne: '००' })}</b><span>${bi(label)}</span></li>`;
  el.innerHTML = `
    <button class="std__lang" type="button" id="lang-toggle" aria-pressed="false"><span class="l-en">${esc(W.lang.en)}</span><span class="l-ne">${esc(W.lang.ne)}</span><span class="sr-only">Switch language between English and Nepali</span></button>
    <article class="std__card${photo ? ' has-pic' : ''}" id="couple">
      <p class="std__kicker" data-std-in="1">${bi(W.kicker)}</p>
      ${photo ? `<figure class="std__pic" data-std-in="1"><img src="${esc(photoUrl(photo, 'sm'))}" srcset="${esc(photoUrl(photo, 'sm'))} 1280w, ${esc(photoUrl(photo, 'lg'))} 2560w" sizes="300px" alt="${esc(`${bride.en} and ${groom.en}`)}" decoding="async" fetchpriority="high" /></figure>` : ''}
      <h1 class="std__names" data-std-in="2">${bi(bride)}<i aria-hidden="true">&amp;</i><span class="sr-only">and</span>${bi(groom)}</h1>
      <p class="std__marry l-en" data-std-in="2">${esc(W.marry.en)}</p>
      <div class="std__date" id="date" data-std-in="3">
        <span class="std__day">${bi(ad)}</span>
        ${bs.en || bs.ne ? `<span class="std__bs">${bi({ en: bs.en, ne: bs.ne })}</span>` : ''}
      </div>
      ${city.en || city.ne ? `<p class="std__city" data-std-in="3">${bi(city)}</p>` : ''}
      ${ok ? `<div data-countdown data-std-in="4"><ol class="std__count" aria-label="Countdown">${cell('d', W.days)}${cell('h', W.hours)}${cell('m', W.minutes)}${cell('s', W.seconds)}</ol><p class="std__done" hidden>${bi(W.today)}</p></div>` : ''}
      <p class="std__follow" data-std-in="4">${bi(W.follow)}</p>
      <div class="std__acts" data-std-in="4">
        ${ok ? `<button class="std__btn" type="button" id="add-calendar">${bi(W.calendar)}</button><a class="std__btn std__btn--line" id="std-google" target="_blank" rel="noopener">${bi(W.google)}</a>` : ''}
        <button class="std__btn std__btn--line" type="button" id="share">${bi(W.share)}</button>
      </div>
      <p class="std__note" id="std-note" role="status" aria-live="polite"></p>
      ${madeWith()}
    </article>`;
  document.body.append(el);
  initLang(el.querySelector('#lang-toggle'));
  document.title = config.share?.title?.trim() || `${bride.en} & ${groom.en} · Save the Date`;

  if (ok) {
    const day = ymd(iso);
    const place = city.en;
    el.querySelector('#add-calendar').addEventListener('click', () => {
      const url = URL.createObjectURL(calendarFile(title, place, day));
      const a = Object.assign(document.createElement('a'), { href: url, download: `${bride.en}-${groom.en}-save-the-date.ics`.toLowerCase().replace(/[^a-z0-9.-]+/g, '-') });
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    });
    const q = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${day}/${nextDay(day)}`, details: 'Save the date. Formal invitation to follow.', location: place });
    el.querySelector('#std-google').href = `https://calendar.google.com/calendar/render?${q}`;
    // the countdown to the day
    const target = Date.parse(iso);
    const box = el.querySelector('[data-countdown]');
    const tick = () => {
      const ms = target - Date.now();
      if (ms <= 0) { box.querySelector('ol').hidden = true; box.querySelector('.std__done').hidden = false; return false; }
      const s0 = Math.floor(ms / 1000);
      const v = { d: Math.floor(s0 / 86400), h: Math.floor((s0 % 86400) / 3600), m: Math.floor((s0 % 3600) / 60), s: s0 % 60 };
      box.querySelectorAll('[data-u]').forEach((b) => { const t = b.dataset.u === 'd' ? String(v.d) : pad(v[b.dataset.u]); b.innerHTML = bi({ en: t, ne: neNum(t) }); });
      return true;
    };
    if (tick()) setInterval(tick, 1000);
  }
  const note = el.querySelector('#std-note');
  el.querySelector('#share').addEventListener('click', async () => {
    const url = location.href;
    try {
      if (navigator.share) { await navigator.share({ title: document.title, url }); return; }
      await navigator.clipboard.writeText(url);
      note.innerHTML = bi(W.copied);
    } catch { /* cancelled */ }
  });
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-in')));
  return el;
}
