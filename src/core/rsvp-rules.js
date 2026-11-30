// What an RSVP asks and how a reply reads, shared by the guest form (core/rsvp.js), the server (lib/rsvp.js,
// lib/validate.js) and the couple's Replies page. No DOM, no Node APIs.
//
// invitation.rsvp (optional keys are stored only when they differ from the default, so older data reads the same):
//   meals:      [{ id, label: { en, ne } }]   the meal choices; absent = Vegetarian / Non-vegetarian
//   mealChoice: false                          no meal question at all
//   guestNames: 'required' | 'off'             default 'optional': a name field for every guest after the first
//   askDiet:    true                           an optional "Dietary needs / allergies" note
//   askSong:    true                           an optional song request
//   askTravel:  true                           how they will travel (by air, by road, already there), for a family booking rooms
//
// A reply: { id, at, name, phone, attending, guests, events, party: [{ name, meal }], diet?, song?, message }.
// party[0] is the person replying. Replies saved before party existed have one `meal` for the whole party
// ('veg' | 'nonveg' | ''); partyOf() reads both.
import { t as w2 } from './lang2.js'; // fixed words in the invitation's second language

export const DEFAULT_MEALS = Object.freeze([
  Object.freeze({ id: 'veg', label: Object.freeze(w2('rsvp.veg', 'Vegetarian')) }),
  Object.freeze({ id: 'nonveg', label: Object.freeze(w2('rsvp.nonveg', 'Non-vegetarian')) }),
]);
export const MEAL_ID_RE = /^[a-z0-9-]{1,32}$/;
export const GUEST_NAME_MODES = ['optional', 'required', 'off'];
export const MAX_MEALS = 8;
/** The travel answers (askTravel): stored as the id. */
export const TRAVEL_MODES = Object.freeze([
  Object.freeze({ id: 'air', label: Object.freeze(w2('rsvp.travelAir', 'By air')) }),
  Object.freeze({ id: 'road', label: Object.freeze(w2('rsvp.travelRoad', 'By road')) }),
  Object.freeze({ id: 'local', label: Object.freeze(w2('rsvp.travelLocal', 'Already there')) }),
]);
export const travelLabel = (id) => TRAVEL_MODES.find((t) => t.id === id)?.label || { en: '', ne: '' };
export const LIMITS = { name: 80, diet: 300, song: 150, message: 500 };

const hasLabel = (o) => !!(o && o.label && (String(o.label.en || '').trim() || String(o.label.ne || '').trim()));

/** The questions this invitation asks: { meals: [...], guestNames, diet, song }. */
export function rsvpOptions(rsvp) {
  const r = rsvp && typeof rsvp === 'object' ? rsvp : {};
  const own = Array.isArray(r.meals) ? r.meals.filter((o) => o && MEAL_ID_RE.test(o.id) && hasLabel(o)) : [];
  return {
    meals: r.mealChoice === false ? [] : own.length ? own : DEFAULT_MEALS,
    guestNames: GUEST_NAME_MODES.includes(r.guestNames) ? r.guestNames : 'optional',
    diet: r.askDiet === true,
    song: r.askSong === true,
    travel: r.askTravel === true,
  };
}

/** True when a list of meal options is exactly the default (then it is not stored). */
export const isDefaultMeals = (list) => Array.isArray(list) && list.length === DEFAULT_MEALS.length
  && list.every((o, i) => o.id === DEFAULT_MEALS[i].id && (o.label?.en || '') === DEFAULT_MEALS[i].label.en && (o.label?.ne || '') === DEFAULT_MEALS[i].label.ne);

/** Everyone in a reply, new shape or old: [{ name, meal }] (empty for "can't come"). */
export function partyOf(r) {
  if (!r || r.attending !== 'yes') return [];
  if (Array.isArray(r.party) && r.party.length) return r.party.map((g, i) => ({ name: String(g?.name || (i ? '' : r.name || '')), meal: String(g?.meal || '') }));
  const n = Math.max(1, Number(r.guests) || 1);
  const meal = r.meal === 'veg' || r.meal === 'nonveg' ? r.meal : '';
  return Array.from({ length: n }, (_, i) => ({ name: i ? '' : String(r.name || ''), meal }));
}

/**
 * A reply's party from head counts per meal, for a form that asks "how many vegetarian, how many non-vegetarian"
 * instead of one meal per person (initRsvp's `mealCounts`). The stored shape is the usual one, [{ name, meal }] in
 * the invitation's meal order with the person replying first, so the server, the Replies page and the exports
 * read it like any other reply. Counts beyond `guests` are dropped; people not counted have no meal.
 */
export function partyFromCounts(name, guests, counts, meals = DEFAULT_MEALS) {
  const n = Math.max(0, Math.floor(Number(guests) || 0));
  const out = [];
  for (const m of meals || []) {
    const k = Math.max(0, Math.floor(Number(counts?.[m.id]) || 0));
    for (let i = 0; i < k && out.length < n; i++) out.push({ name: '', meal: m.id });
  }
  while (out.length < n) out.push({ name: '', meal: '' });
  if (out[0]) out[0].name = String(name || '');
  return out;
}

/** The words for a meal id: the invitation's own option, else the built-in ones, else the id itself. */
export function mealLabel(id, meals = DEFAULT_MEALS) {
  if (!id) return { en: '', ne: '' };
  const o = (meals || []).find((m) => m.id === id) || DEFAULT_MEALS.find((m) => m.id === id);
  return o ? { en: o.label.en || o.label.ne || id, ne: o.label.ne || o.label.en || id } : { en: id, ne: id };
}

/** A guest's name as a list shows it: their own, or "Guest 2". */
export const guestName = (g, i) => (g && String(g.name || '').trim()) || `Guest ${i + 1}`;

/** Meal counts over attending replies: [{ id, label, guests }] in the invitation's order, then any old ids, then "Not chosen". */
export function mealTotals(replies, meals = DEFAULT_MEALS) {
  const counts = new Map((meals || []).map((m) => [m.id, 0]));
  let none = 0;
  for (const r of replies || []) {
    for (const g of partyOf(r)) {
      if (!g.meal) none += 1;
      else counts.set(g.meal, (counts.get(g.meal) || 0) + 1);
    }
  }
  const out = [...counts].map(([id, guests]) => ({ id, label: mealLabel(id, meals), guests }));
  if (none && (meals || []).length) out.push({ id: '', label: w2('rsvp.notChosen', 'Not chosen'), guests: none });
  return out;
}
