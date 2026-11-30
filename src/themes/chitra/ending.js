// Chitra's last pages, written for this invitation in place of the shared finale: the couple's album, the inviting
// family, the countdown and the blessing. Phone first: one column, full-width photos, nothing side by side that
// could squeeze. Quiet motion only (a fade-up as each piece arrives); the book's cover and scenes stay the show.
import { bi, esc, dateOf, neNum } from '../../core/i18n.js';
import { photoUrl } from '../../photos.js';
import { pairOf } from '../../core/couple-order.js';
import * as M from './motifs.js';
import { PAL } from './figures.js';

const W = {
  eyebrow: { en: 'The two of us', ne: 'हामी दुई' },
  title: { en: 'Soon, one family', ne: 'चाँडै, एउटै परिवार' },
  famKicker: { en: 'With love and blessings from', ne: 'दर्शनाभिलाषी' },
  famTitle: { en: 'The Shah family', ne: 'शाह परिवार' },
  until: { en: 'Until the sacred fire is lit', ne: 'शुभ घडी आउन बाँकी' },
  units: [{ en: 'Days', ne: 'दिन' }, { en: 'Hours', ne: 'घण्टा' }, { en: 'Minutes', ne: 'मिनेट' }, { en: 'Seconds', ne: 'सेकेन्ड' }],
  close: { en: 'Close', ne: 'बन्द' },
};

/** Markup and behaviour for the ending; mounts into `root`. */
export function mountEnding(root, config) {
  const c = config.couple;
  const [p1, p2] = pairOf(c);
  const seen = new Set();
  const album = [...(c.portraits || []), ...(config.gallery || [])].map((g) => g?.photo)
    .filter((ref) => { const k = JSON.stringify(ref); if (!ref || seen.has(k)) return false; seen.add(k); return true; });
  const kin = (config.relatives || []).filter((r) => r?.names?.en || r?.names?.ne);
  const hosts = config.hosts?.en || config.hosts?.ne ? config.hosts : W.famTitle;

  const fig = (ref, i) => `
    <figure class="ce-ph${i === 0 ? ' ce-ph--lead' : ''} ce-rise">
      <button type="button" class="ce-ph__btn" data-i="${i}" aria-label="${esc(ref.alt || 'Photo of the couple')}, open larger">
        <img src="${esc(photoUrl(ref, i === 0 ? 'lg' : 'sm'))}" alt="${esc(ref.alt || '')}" loading="lazy" decoding="async" />
      </button>
    </figure>`;

  root.innerHTML = `
    <section class="ce ce-album-sec" id="album" aria-labelledby="ce-album-title">
      <header class="ce-head ce-rise">
        <svg class="ce-orn" viewBox="-140 -150 280 240" aria-hidden="true">${M.lotus(0, 60, 1.3)}</svg>
        <p class="ce-eyebrow">${bi(W.eyebrow)}</p>
        <h2 class="ce-title" id="ce-album-title">${bi(W.title)}</h2>
      </header>
      <div class="ce-album">${album.map(fig).join('')}</div>
    </section>

    ${kin.length ? `
    <section class="ce ce-fam-sec" id="family" aria-labelledby="ce-fam-title">
      <div class="ce-fam ce-rise">
        <svg class="ce-fam__orn" viewBox="-80 -80 160 160" aria-hidden="true">${M.lotusFlat(0, 0, 1.3)}</svg>
        <p class="ce-eyebrow">${bi(W.famKicker)}</p>
        <h2 class="ce-title ce-title--sm" id="ce-fam-title">${bi(hosts)}</h2>
        <dl class="ce-kin">
          ${kin.map((r) => `<div class="ce-kin__row"><dt>${bi(r.relation)}</dt><dd>${bi(r.names)}</dd></div>`).join('')}
        </dl>
      </div>
    </section>` : ''}

    <section class="ce ce-count-sec" id="countdown" aria-labelledby="ce-count-title">
      <svg class="ce-count__art" viewBox="-160 -170 320 280" aria-hidden="true">${M.kalashEmblem(0, 0, 1)}</svg>
      <p class="ce-eyebrow ce-eyebrow--gold" id="ce-count-title">${bi(W.until)}</p>
      <div class="ce-count" role="timer" aria-live="off">
        ${W.units.map((u, i) => `<div class="ce-count__cell"><b class="ce-count__n" data-u="${i}">0</b><span class="ce-count__l">${bi(u)}</span></div>`).join('')}
      </div>
      <p class="ce-count__date">${bi(dateOf(config.weddingDate))}</p>
      ${config.weddingDateBS?.en || config.weddingDateBS?.ne ? `<p class="ce-count__bs">${bi(config.weddingDateBS)}</p>` : ''}
    </section>

    <footer class="ce ce-close" aria-label="Blessing">
      <svg class="ce-close__art" viewBox="0 0 520 190" aria-hidden="true">
        ${M.peacock(150, 140, 1, false, PAL.indigo)}${M.peacock(370, 140, 1, true, PAL.indigo)}${M.lotus(260, 186, 0.9)}
      </svg>
      <p class="ce-close__ne" lang="ne">${esc(config.closing?.ne || '')}</p>
      <p class="ce-close__en">${esc(config.closing?.en || '')}</p>
      <p class="ce-close__names">${bi(p1.name)} <span class="ce-amp">&amp;</span> ${bi(p2.name)}</p>
      ${c.hashtag ? `<p class="ce-close__tag">${esc(c.hashtag)}</p>` : ''}
    </footer>

    <dialog class="ce-lb" id="ce-lb" aria-label="Photo" data-lenis-prevent>
      <button type="button" class="ce-lb__x" data-close><span aria-hidden="true">×</span><span class="sr-only">Close</span></button>
      <img class="ce-lb__img" alt="" />
    </dialog>`;

  startCountdown(root, config.weddingDate);
  startLightbox(root, album);
  startReveal(root);
}

function startCountdown(root, iso) {
  const at = Date.parse(iso);
  const cells = [...root.querySelectorAll('.ce-count__n')];
  if (!Number.isFinite(at) || !cells.length) return;
  const put = (el, n) => {
    const s = String(n).padStart(2, '0');
    if (el.dataset.v === s) return;
    el.dataset.v = s;
    el.innerHTML = bi({ en: s, ne: neNum(s) });
  };
  const tick = () => {
    const left = Math.max(0, at - Date.now());
    const d = Math.floor(left / 864e5), h = Math.floor(left / 36e5) % 24, m = Math.floor(left / 6e4) % 60, s = Math.floor(left / 1e3) % 60;
    [d, h, m, s].forEach((n, i) => put(cells[i], n));
  };
  tick();
  setInterval(tick, 1000);
}

function startLightbox(root, album) {
  const dlg = root.querySelector('#ce-lb');
  const img = dlg.querySelector('img');
  root.querySelector('.ce-album').addEventListener('click', (e) => {
    const b = e.target.closest('.ce-ph__btn');
    if (!b) return;
    const ref = album[Number(b.dataset.i)];
    img.src = photoUrl(ref, 'lg');
    img.alt = ref.alt || '';
    dlg.showModal();
  });
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target === img || e.target.closest('[data-close]')) dlg.close(); });
}

function startReveal(root) {
  const items = [...root.querySelectorAll('.ce-rise')];
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  root.classList.add('ce-anim');
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach((el) => io.observe(el));
}
