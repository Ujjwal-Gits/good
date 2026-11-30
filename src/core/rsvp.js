// RSVP: validated here and again on the server. No cookies or sessions are
// involved, so there is no ambient authority for a CSRF attack to borrow.
//
// Themes write the basic form (name, phone, coming, guests, ceremonies, one meal question, message). This file
// shapes it to what the couple asks (src/core/rsvp-rules.js): the guest count becomes a stepper, the meal question
// becomes one entry per guest (a name for everyone after the person replying, and their own meal from the
// couple's list, none chosen in advance), and the optional "dietary needs" and "song request" fields are added.
// Every new field is built from the theme's own field markup, so it looks like the rest of that theme's form.
//
// initRsvp(events, { mealCounts: true }): a design may ask for head counts instead ("how many vegetarian, how many
// non-vegetarian", their sum the guest count) and no per-guest names. The reply is stored in the same shape
// (rsvp-rules.js partyFromCounts), so nothing else changes.
import { config } from '../config.js';
import { bi, esc } from './i18n.js';
import { rsvpOptions, partyFromCounts, LIMITS, TRAVEL_MODES } from './rsvp-rules.js';
import { t as w2, s2, lang2 } from './lang2.js'; // fixed words in the invitation's second language

const NAME_MIN = 2;
const PHONE_RE = /^[0-9+()\-\s]{6,20}$/;
const COOLDOWN_MS = 30_000;

/** A text field shaped like `tpl` (the theme's own name or message field): wrapper, label and control classes. */
function fieldLike(tpl, { id, name, label, max, multiline = false }) {
  const wrap = tpl ? tpl.cloneNode(false) : Object.assign(document.createElement('div'), { className: 'field' });
  wrap.removeAttribute('id');
  const tLabel = tpl?.querySelector('label');
  const tCtrl = tpl?.querySelector(multiline ? 'textarea' : 'input');
  const lab = document.createElement('label');
  if (tLabel?.className) lab.className = tLabel.className;
  lab.htmlFor = id;
  lab.innerHTML = label;
  const ctrl = document.createElement(multiline ? 'textarea' : 'input');
  if (tCtrl?.className) ctrl.className = tCtrl.className;
  Object.assign(ctrl, { id, name, maxLength: max, autocomplete: 'off' });
  if (multiline) ctrl.rows = 2; else ctrl.type = 'text';
  wrap.append(lab, ctrl);
  return wrap;
}

/** "How will you travel?" as a row of choices shaped like the theme's meal question (askTravel). */
function travelField(T) {
  const fs = document.createElement('fieldset');
  fs.className = `${T.fs} rsvp-travel`;
  fs.innerHTML = `<legend>${bi(w2('rsvp.travel', 'How will you travel?'))}</legend><div class="${T.grid}">${TRAVEL_MODES
    .map((m) => `<label class="${T.choice}"><input type="radio" name="travel" value="${m.id}" /><span>${bi(m.label)}</span></label>`).join('')}</div>`;
  return fs;
}

export function initRsvp(eventsList = config.events, opts = {}) {
  const form = document.getElementById('rsvp-form');
  const guests = document.getElementById('f-guests');
  const events = document.getElementById('f-events');
  const status = document.getElementById('rsvp-status');
  const submit = document.getElementById('rsvp-submit');
  const nameInput = document.getElementById('f-name');
  const nameErr = document.getElementById('f-name-err');
  const ask = rsvpOptions(config.rsvp);
  // head counts per meal instead of one entry per guest (needs at least two meal choices to be a question at all)
  const countsMode = opts.mealCounts === true && ask.meals.length > 1;
  let lastSent = 0;

  // ── Templates from the theme's own form ──
  const nameTpl = nameInput?.parentElement || null;
  const msgTpl = document.getElementById('f-msg')?.parentElement || null;
  const mealFs = form.querySelector('input[name="meal"]')?.closest('fieldset') || null;
  const mealChoice = mealFs?.querySelector('input[name="meal"]')?.closest('label') || null;
  const T = {
    fs: mealFs?.className || 'field field--choice',
    grid: mealChoice?.parentElement?.className || 'choice-grid',
    choice: mealChoice?.className || 'choice',
    legend: mealFs?.querySelector('legend')?.innerHTML || bi(w2('rsvp.meal', 'Meal')),
  };
  const whenYes = form.querySelector('.rsvp__when-yes');
  const host = document.createElement('div');
  host.className = 'rsvp-party';
  if (mealFs) mealFs.replaceWith(host);
  else if (whenYes) whenYes.append(host);
  else form.insertBefore(host, msgTpl || submit);

  // ── One entry per guest ──
  let party = [{ name: '', meal: '' }];
  const keep = () => {
    host.querySelectorAll('[data-guest]').forEach((el) => {
      const i = Number(el.dataset.guest);
      party[i] ||= { name: '', meal: '' };
      const n = el.querySelector('input[type="text"]');
      if (n) party[i].name = n.value;
      const m = el.querySelector('input[type="radio"]:checked');
      party[i].meal = m ? m.value : '';
    });
  };
  const mealLegend = (i, n) => {
    if (n === 1) return T.legend;
    if (i === 0) return bi(w2('rsvp.yourMeal', 'Your meal'));
    const who = (party[i]?.name || '').trim();
    return bi(w2('rsvp.mealFor', `Meal for ${who || `guest ${i + 1}`}`, { name: who || s2('rsvp.guestN', { n: i + 1 }) }));
  };
  const renderParty = (n, { fresh = false } = {}) => {
    if (fresh) party = [];
    else keep();
    const before = host.querySelectorAll('[data-guest]').length;
    host.textContent = '';
    for (let i = 0; i < n; i++) {
      party[i] ||= { name: '', meal: '' };
      const g = document.createElement('div');
      g.className = n > 1 ? 'rsvp-guest' : 'rsvp-guest rsvp-guest--solo';
      g.dataset.guest = String(i);
      if (!fresh && i >= before && i > 0) g.classList.add('is-new');
      if (i > 0 && ask.guestNames !== 'off') {
        const opt = ask.guestNames === 'optional';
        const f = fieldLike(nameTpl, {
          id: `f-guest-${i}`, name: `guest-${i}`, max: LIMITS.name,
          label: bi(w2(opt ? 'rsvp.guestNameOpt' : 'rsvp.guestName', `Guest ${i + 1}’s name${opt ? ' (optional)' : ''}`, { n: i + 1 })),
        });
        const inp = f.querySelector('input');
        inp.value = party[i].name;
        inp.autocomplete = 'off';
        if (!opt) inp.required = true;
        inp.addEventListener('input', () => {
          party[i].name = inp.value;
          const lg = g.querySelector('legend');
          if (lg) lg.innerHTML = mealLegend(i, n);
        });
        g.append(f);
      }
      if (ask.meals.length) {
        const fs = document.createElement('fieldset');
        fs.className = T.fs;
        const lg = document.createElement('legend');
        lg.innerHTML = mealLegend(i, n);
        const grid = document.createElement('div');
        grid.className = T.grid;
        grid.innerHTML = ask.meals.map((m) => `<label class="${esc(T.choice)}"><input type="radio" name="meal-${i}" value="${esc(m.id)}"${party[i].meal === m.id ? ' checked' : ''} /><span>${bi(m.label)}</span></label>`).join('');
        fs.append(lg, grid);
        g.append(fs);
      }
      if (g.childElementCount) host.append(g);
    }
    party.length = n;
  };

  // ── Or: one counter per meal (countsMode). With two meals each counter completes the other; their sum is the guests. ──
  const counts = {};
  const countSteps = [];
  let counted = false; // has the guest set a counter yet? until then both stay at 0 (nothing is chosen in advance)
  const renderCounts = (n) => {
    if (!countSteps.length) {
      host.textContent = '';
      const fs = document.createElement('fieldset');
      fs.className = `${T.fs} rsvp-counts`;
      const lg = document.createElement('legend');
      lg.innerHTML = T.legend;
      fs.append(lg);
      ask.meals.forEach((m, i) => {
        counts[m.id] = 0;
        const row = document.createElement('div');
        row.className = 'rsvp-count';
        const t = document.createElement('span');
        t.className = 'rsvp-count__l';
        t.innerHTML = bi(m.label);
        const s = stepper({ min: 0, max: n, value: 0, label: String(m.label.en || m.label.ne || m.id), onChange: (v) => {
          counts[m.id] = v;
          counted = true;
          if (ask.meals.length === 2) { const o = ask.meals[1 - i].id; counts[o] = Number(gIn.value) - v; countSteps[1 - i].setValue(counts[o]); }
        } });
        s.dataset.meal = m.id;
        countSteps.push(s);
        row.append(t, s);
        fs.append(row);
      });
      host.append(fs);
    }
    // a new guest count: counters never exceed it; with two meals the last one takes up the difference
    countSteps.forEach((s, i) => { counts[ask.meals[i].id] = Math.min(counts[ask.meals[i].id], n); s.setMax(n, false); s.setValue(counts[ask.meals[i].id]); });
    if (counted && ask.meals.length === 2) { const [a, b] = ask.meals; counts[b.id] = n - counts[a.id]; countSteps[1].setValue(counts[b.id]); }
  };

  // Guest count: a clear − 1 + stepper instead of the browser's list (same name and id, so themes need no change).
  const maxGuests = Math.max(1, config.rsvp.maxGuests || 1);
  const step = document.createElement('div');
  step.className = 'gstep';
  step.setAttribute('role', 'group');
  step.setAttribute('aria-label', `Number of guests / ${s2('rsvp.guests')}`);
  step.innerHTML = `<button type="button" class="gstep__b" data-d="-1" aria-label="One fewer guest / ${esc(s2('rsvp.fewer'))}">−</button>`
    + `<output class="gstep__v" aria-live="polite">1</output>`
    + `<button type="button" class="gstep__b" data-d="1" aria-label="One more guest / ${esc(s2('rsvp.more'))}">+</button>`
    + `<input type="hidden" name="guests" id="${guests.id}" value="1" />`;
  guests.replaceWith(step);
  const gIn = step.querySelector('input');
  const gOut = step.querySelector('output');
  const [gMinus, gPlus] = step.querySelectorAll('button');
  const setGuests = (n, opts) => { // eslint-disable-line no-shadow
    const v = Math.min(maxGuests, Math.max(1, n));
    gIn.value = String(v); gOut.textContent = String(v);
    gMinus.disabled = v <= 1; gPlus.disabled = v >= maxGuests;
    if (countsMode) renderCounts(v); else renderParty(v, opts);
  };
  step.addEventListener('click', (e) => { const b = e.target.closest('.gstep__b'); if (b) setGuests(Number(gIn.value) + Number(b.dataset.d)); });
  setGuests(1, { fresh: true });

  // The extra questions the couple switched on (only asked of guests who are coming).
  const extras = whenYes || host.parentElement;
  if (ask.diet) extras.append(fieldLike(msgTpl, { id: 'f-diet', name: 'diet', max: LIMITS.diet, multiline: true, label: bi(w2('rsvp.diet', 'Dietary needs or allergies (optional)')) }));
  if (ask.song) extras.append(fieldLike(nameTpl, { id: 'f-song', name: 'song', max: LIMITS.song, label: bi(w2('rsvp.song', 'Song request (optional)')) }));
  if (ask.travel) extras.append(travelField(T));

  // One option per ceremony, each with its own name (Janti, the wedding and the reception are separate answers).
  events.innerHTML = eventsList
    .map((e) => `<label class="choice"><input type="checkbox" name="events" value="${esc(e.id)}" checked /><span>${bi(e.title)}</span></label>`)
    .join('');

  form.addEventListener('change', (e) => {
    if (e.target.name === 'attending') form.classList.toggle('is-no', e.target.value === 'no');
  });

  const say = (html, isError = false) => {
    status.innerHTML = html;
    status.classList.toggle('is-error', isError);
  };

  // A personal link (?p=, the guest list): one answer per ceremony, prefilled (see perEventForm below).
  const personal = config.guest && typeof config.guest === 'object' ? perEventForm({ form, eventsList, nameInput, T, host, step, events, whenYes, msgTpl, submit, ask }) : null;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (personal) { personal.send({ say, status, nameInput, nameErr, lastSent: () => lastSent, sent: () => { lastSent = Date.now(); } }); return; }
    if (!countsMode) keep();
    const fd = new FormData(form);
    const data = {
      name: String(fd.get('name') || '').trim(),
      phone: String(fd.get('phone') || '').trim(),
      attending: fd.get('attending') === 'no' ? 'no' : 'yes',
      guests: Number(fd.get('guests') || 1),
      events: fd.getAll('events').map(String),
      party: [],
      message: String(fd.get('message') || '').trim().slice(0, LIMITS.message),
      website: String(fd.get('website') || ''),
    };
    if (data.attending === 'no') { data.guests = 0; data.events = []; }
    else {
      data.party = countsMode ? partyFromCounts(data.name, data.guests, counts, ask.meals)
        : party.slice(0, data.guests).map((g, i) => ({ name: i ? (ask.guestNames === 'off' ? '' : g.name.trim().slice(0, LIMITS.name)) : data.name, meal: ask.meals.length ? g.meal : '' }));
      data.meal = data.party[0]?.meal || ''; // a sheet made for the older form reads one meal per reply
      if (ask.diet) data.diet = String(fd.get('diet') || '').trim().slice(0, LIMITS.diet);
      if (ask.song) data.song = String(fd.get('song') || '').trim().slice(0, LIMITS.song);
      if (ask.travel) data.travel = String(fd.get('travel') || '');
    }

    // Validation
    nameInput.removeAttribute('aria-invalid');
    nameErr.textContent = '';
    host.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
    if (data.name.length < NAME_MIN) {
      nameInput.setAttribute('aria-invalid', 'true');
      nameErr.innerHTML = bi(w2('rsvp.errName', 'Please tell us your name.'));
      nameInput.focus();
      return;
    }
    if (data.attending === 'yes' && eventsList.length && !data.events.length) {
      say(bi(w2('rsvp.errEvents', 'Please tick the ceremonies you will come to.')), true);
      events.querySelector('input')?.focus();
      return;
    }
    if (data.attending === 'yes' && countsMode) {
      const sum = ask.meals.reduce((a, m) => a + (counts[m.id] || 0), 0);
      if (sum > data.guests) { // meals are optional (owner, 2026-11-25): only more meals than people is a mistake
        say(bi({ en: `Please tell us how many vegetarian and non-vegetarian meals (${data.guests} in all).`, ne: `कृपया शाकाहारी र मांसाहारी कति जना भनी जनाउनुहोस् (जम्मा ${data.guests} जना)।` }), true);
        countSteps[0]?.querySelector('button:not(:disabled)')?.focus();
        return;
      }
    }
    if (data.attending === 'yes' && !countsMode && ask.guestNames === 'required') {
      const i = data.party.findIndex((g, k) => k > 0 && g.name.length < NAME_MIN);
      if (i > 0) {
        const inp = host.querySelector(`#f-guest-${i}`);
        inp?.setAttribute('aria-invalid', 'true');
        say(bi(w2('rsvp.errGuestNames', 'Please add the name of each guest.')), true);
        inp?.focus();
        return;
      }
    }
    if (false) { // meals are optional (owner, 2026-11-25): a reply is never held back for one
      const i = -1;
      if (i >= 0) {
        say(data.guests === 1
          ? bi(w2('rsvp.errMeal', 'Please choose your meal.'))
          : bi(w2('rsvp.errMeals', 'Please choose a meal for each guest.')), true);
        host.querySelector(`input[name="meal-${i}"]`)?.focus();
        return;
      }
    }
    // any phone number, as typed (owner, 2026-11-25): never a reason to hold a reply back
    if (Date.now() - lastSent < COOLDOWN_MS) {
      say(bi(w2('rsvp.already', 'Your reply is already on its way.')));
      return;
    }

    // pending: the button keeps its width (themes style .is-pending), the status says so, a second tap does nothing
    submit.style.minWidth = `${submit.offsetWidth}px`;
    submit.disabled = true;
    submit.setAttribute('aria-busy', 'true');
    form.classList.remove('is-sent', 'is-failed');
    form.classList.add('is-pending');
    status.classList.remove('is-sent');
    say(bi(w2('rsvp.sending', 'Sending…')));

    try {
      if (data.website) {
        // Honeypot was filled: a bot. Pretend success and send nothing.
      } else if (config.rsvp.endpoint) {
        const res = await fetch(config.rsvp.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // simple request, no preflight
          body: JSON.stringify(data),
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.ok) throw new Error(out.error || `HTTP ${res.status}`);
      } else {
        // Demo mode: no endpoint configured yet.
        try {
          const all = JSON.parse(localStorage.getItem('sayapatri-rsvp-demo') || '[]');
          all.push({ ...data, at: new Date().toISOString() });
          localStorage.setItem('sayapatri-rsvp-demo', JSON.stringify(all));
        } catch { /* storage unavailable */ }
        console.info('[RSVP demo mode] Set config.rsvp.endpoint to collect replies.', data);
      }
      lastSent = Date.now();
      const first = data.name.split(/\s+/)[0];
      status.textContent = '';
      status.classList.remove('is-error');
      const en = document.createElement('span');
      en.className = 'l-en';
      en.textContent = data.attending === 'yes' ? `Thank you, ${first}. We can't wait to see you.` : `Thank you, ${first}. Your blessings mean the world.`;
      const ne = document.createElement('span');
      ne.className = 'l-ne';
      ne.lang = lang2();
      ne.textContent = s2('rsvp.thanks', { name: first });
      status.append(en, ne);
      // the confirmation only after the reply is safely stored: themes draw their tick / seal on .is-sent
      status.classList.add('is-sent');
      form.classList.add('is-sent');
      form.querySelectorAll('input:not([type=hidden]), select, textarea').forEach((el) => { if (el.type !== 'radio' && el.type !== 'checkbox') el.value = el.name === 'guests' ? '1' : ''; });
      setGuests(1, { fresh: true });
    } catch (err) {
      console.error('[RSVP]', err);
      say(bi(w2('rsvp.failed', 'We could not send that. Please try again, or message the family directly.')), true);
      form.classList.add('is-failed');
    } finally {
      submit.disabled = false;
      submit.removeAttribute('aria-busy');
      form.classList.remove('is-pending');
    }
  });
}

/** The "thank you" line under the form, in both languages. */
function thanks(status, name, coming) {
  const first = String(name).split(/\s+/)[0];
  status.textContent = '';
  status.classList.remove('is-error');
  const en = document.createElement('span');
  en.className = 'l-en';
  en.textContent = coming ? `Thank you, ${first}. We can't wait to see you.` : `Thank you, ${first}. Your blessings mean the world.`;
  const ne = document.createElement('span');
  ne.className = 'l-ne';
  ne.lang = 'ne';
  ne.textContent = `धन्यवाद, ${first}। हजुरको जवाफ हामीसम्म आइपुग्यो।`;
  status.append(en, ne);
}

/** A small − n + stepper (the guest count's own look); onChange(n). */
function stepper({ min, max, value, label, onChange }) {
  const box = document.createElement('div');
  box.className = 'gstep';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', label);
  box.innerHTML = '<button type="button" class="gstep__b" data-d="-1" aria-label="One fewer / एक कम">−</button><output class="gstep__v" aria-live="polite"></output><button type="button" class="gstep__b" data-d="1" aria-label="One more / एक थप">+</button>';
  const out = box.querySelector('output');
  const [minus, plus] = box.querySelectorAll('button');
  let v = value;
  let top = max;
  const set = (n, fire = true) => {
    v = Math.min(top, Math.max(min, n));
    out.textContent = String(v);
    minus.disabled = v <= min; plus.disabled = v >= top;
    if (fire) onChange(v);
  };
  box.addEventListener('click', (e) => { const b = e.target.closest('.gstep__b'); if (b) set(v + Number(b.dataset.d)); });
  set(value, false);
  box.setMax = (m, fire = true) => { top = m; set(v, fire); };
  box.setValue = (n) => set(n, false); // without telling onChange (a counter moved by its pair)
  return box;
}

/**
 * The form for a personal link (config.guest from the server: the guest's name, household and ceremonies, and their
 * last answer). The theme's own "coming?", guest count, ceremonies and meal questions give way to one block per
 * ceremony: yes / no, how many (up to the household), and how many of them eat what. Built from the theme's own
 * fieldset and choice markup, so it looks like the rest of the form. Sent as `perEvent` (server/lib/rsvp.js).
 */
function perEventForm({ form, eventsList, nameInput, T, host, step, events, whenYes, msgTpl, submit, ask }) {
  const guest = config.guest;
  // the guest says how many are coming (owner, 2026-11-25): up to the invitation's limit, starting at the household
  const home = Math.max(1, Number(guest.household) || 1);
  const cap = Math.max(home, Number(config.rsvp?.maxGuests) || 6);
  const prev = guest.rsvp?.perEvent || {};
  if (guest.name && !nameInput.value) nameInput.value = guest.name;
  // the phone the couple saved for them, ready (they can change it); asked for separately, so it is never in the page
  const phoneInput = form.querySelector('input[name="phone"]');
  const contactUrl = String(config.rsvp?.endpoint || '').replace('/rsvp?', '/guest-contact?');
  if (phoneInput && contactUrl.includes('/guest-contact?p=')) fetch(contactUrl, { headers: { Accept: 'application/json' } }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j?.phone && !phoneInput.value) phoneInput.value = j.phone; }).catch(() => {});
  // the questions this form replaces: hidden, and never required (a hidden required field would block sending)
  const attendFs = form.querySelector('input[name="attending"]')?.closest('fieldset, .field');
  const hide = (el) => { if (!el) return; el.hidden = true; el.querySelectorAll('[required]').forEach((x) => { x.required = false; }); };
  hide(attendFs);
  hide(step.closest('.field, fieldset') || step);
  const gid = step.querySelector('input')?.id; // a design whose guest-count label sits outside a .field keeps it otherwise
  if (gid) hide(form.querySelector(`label[for="${CSS.escape(gid)}"]`));
  hide(events.closest('fieldset, .field') || events);
  host.hidden = true;
  const yesRadio = form.querySelector('input[name="attending"][value="yes"]');
  if (yesRadio) yesRadio.checked = true; // the theme's "coming" part (diet, song) stays open
  form.classList.remove('is-no');

  const box = document.createElement('div');
  box.className = 'rsvp-pe';
  const state = {};
  for (const ev of eventsList) {
    const p = prev[ev.id];
    const st = { attending: p?.attending || '', count: Math.min(cap, p?.count || home), meals: { ...(p?.meals || {}) } };
    state[ev.id] = st;
    const fs = document.createElement('fieldset');
    fs.className = `${T.fs} rsvp-pe__ev`;
    fs.dataset.event = ev.id;
    const lg = document.createElement('legend');
    lg.innerHTML = bi(ev.title);
    const grid = document.createElement('div');
    grid.className = T.grid;
    const nm = `pe-${ev.id}`;
    grid.innerHTML = [['yes', { en: 'Will attend', ne: 'आउनेछु' }], ['no', { en: 'Can’t make it', ne: 'आउन सक्दिनँ' }]]
      .map(([v, l]) => `<label class="${esc(T.choice)}"><input type="radio" name="${esc(nm)}" value="${v}"${st.attending === v ? ' checked' : ''} /><span>${bi(l)}</span></label>`).join('');
    const more = document.createElement('div');
    more.className = 'rsvp-pe__more';
    more.hidden = st.attending !== 'yes';
    const row = (labelHtml, ctrl) => {
      const r = document.createElement('div');
      r.className = 'rsvp-pe__row';
      const t = document.createElement('span');
      t.className = 'rsvp-pe__label';
      t.innerHTML = labelHtml;
      r.append(t, ctrl);
      return r;
    };
    const mealSteps = [];
    if (cap > 1) {
      more.append(row(bi({ en: 'How many of you', ne: 'कति जना' }), stepper({ min: 1, max: cap, value: st.count, label: 'How many / कति जना', onChange: (n) => { st.count = n; mealSteps.forEach((s) => s.setMax(n)); } })));
    }
    if (ask.meals.length > 1) {
      for (const m of ask.meals) {
        const s = stepper({ min: 0, max: st.count, value: Math.min(st.count, st.meals[m.id] || 0), label: String(m.label.en || m.label.ne || m.id), onChange: (n) => { st.meals[m.id] = n; } });
        mealSteps.push(s);
        more.append(row(bi(m.label), s));
      }
    }
    grid.addEventListener('change', (e) => { st.attending = e.target.value; more.hidden = st.attending !== 'yes'; });
    fs.append(lg, grid, more);
    box.append(fs);
  }
  const anchor = msgTpl && msgTpl.parentElement ? msgTpl : submit;
  if (whenYes && whenYes.contains(anchor)) whenYes.before(box);
  else anchor.parentElement.insertBefore(box, anchor);

  const fail = (say, html, ev) => { say(html, true); box.querySelector(`[data-event="${CSS.escape(ev)}"] input`)?.focus(); };
  const t = (ev) => ({ en: ev.title.en || ev.title.ne || '', ne: ev.title.ne || ev.title.en || '' });
  return {
    async send({ say, status, nameErr, lastSent, sent }) {
      const fd = new FormData(form);
      const name = String(fd.get('name') || '').trim();
      nameInput.removeAttribute('aria-invalid');
      nameErr.textContent = '';
      if (name.length < NAME_MIN) {
        nameInput.setAttribute('aria-invalid', 'true');
        nameErr.innerHTML = bi({ en: 'Please tell us your name.', ne: 'कृपया आफ्नो नाम लेख्नुहोस्।' });
        nameInput.focus();
        return;
      }
      const perEvent = {};
      for (const ev of eventsList) {
        const st = state[ev.id];
        if (!st.attending) return fail(say, bi({ en: `Please answer for ${t(ev).en}.`, ne: `कृपया ${t(ev).ne}को जवाफ दिनुहोस्।` }), ev.id);
        if (st.attending === 'no') { perEvent[ev.id] = { attending: 'no', count: 0, meals: {} }; continue; }
        const count = cap > 1 ? st.count : 1;
        let meals = {};
        if (ask.meals.length === 1) meals = { [ask.meals[0].id]: count };
        else if (ask.meals.length) {
          meals = Object.fromEntries(Object.entries(st.meals).filter(([, n]) => n > 0));
          const sum = Object.values(meals).reduce((a, b) => a + b, 0);
          if (sum > count) return fail(say, bi({ en: `Please choose a meal for each person coming to ${t(ev).en}.`, ne: `${t(ev).ne}मा आउने हरेकको खाना छान्नुहोस्।` }), ev.id);
        }
        perEvent[ev.id] = { attending: 'yes', count, meals };
      }
      const phone = String(fd.get('phone') || '').trim();
      if (Date.now() - lastSent() < COOLDOWN_MS) { say(bi({ en: 'Your reply is already on its way.', ne: 'हजुरको जवाफ पठाइसकिएको छ।' })); return; }
      const coming = Object.values(perEvent).some((v) => v.attending === 'yes');
      const body = { name, phone, perEvent, website: String(fd.get('website') || ''), message: String(fd.get('message') || '').trim().slice(0, LIMITS.message) };
      if (coming && ask.diet) body.diet = String(fd.get('diet') || '').trim().slice(0, LIMITS.diet);
      if (coming && ask.song) body.song = String(fd.get('song') || '').trim().slice(0, LIMITS.song);
      if (coming && ask.travel) body.travel = String(fd.get('travel') || '');
      submit.disabled = true;
      say(bi({ en: 'Sending…', ne: 'पठाउँदै…' }));
      try {
        if (!body.website && config.rsvp.endpoint) {
          const res = await fetch(config.rsvp.endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
          const out = await res.json().catch(() => ({}));
          if (!res.ok || !out.ok) throw new Error(out.error || `HTTP ${res.status}`);
        }
        sent();
        guest.rsvp = { at: new Date().toISOString(), perEvent };
        thanks(status, name, coming);
      } catch (err) {
        console.error('[RSVP]', err);
        say(bi({ en: 'We could not send that. Please try again, or message the family directly.', ne: 'पठाउन सकिएन। कृपया फेरि प्रयास गर्नुहोस्।' }), true);
      } finally {
        submit.disabled = false;
      }
    },
  };
}
