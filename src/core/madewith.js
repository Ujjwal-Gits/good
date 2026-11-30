// The one line every invitation ends with: a quiet "Made with Nimtto" in the theme's own ink.
// Asset credits are never shown to guests; they live on /credits/ (linked from the showroom only).

import { s2, lang2 } from './lang2.js';
const ORN = '<svg class="madewith__orn" viewBox="0 0 10 10" aria-hidden="true" focusable="false"><path d="M5 .6 6.2 3.8 9.4 5 6.2 6.2 5 9.4 3.8 6.2.6 5 3.8 3.8Z" fill="currentColor"/></svg>';

/** Markup for the footer line. Place it as the last child of the theme's closing footer. */
export function madeWith() {
  return ''; // personal invitation: no platform line

  return `<p class="madewith"><a class="madewith__a" href="${hrefBack()}" target="_blank" rel="noopener"><img class="madewith__logo" src="/site/brand/nimtto-mark.svg" alt="" width="18" height="16" decoding="async"><span class="l-en">Made with <b>Nimtto</b></span><span class="l-ne" lang="${lang2()}">${s2('page.madeWith')}</span>${ORN}</a></p>`;
}

/**
 * nimtto.com, counted as a visit from an invitation, with the way back: the site shows "Back to the invitation"
 * (src/site/site.js) so a guest who tapped it by mistake is one tap from where they were.
 */
function hrefBack() {
  let back = '';
  try { back = location.pathname + location.search; } catch { /* no location (tests) */ }
  return `/?utm_source=invitation&utm_medium=made-with${back.startsWith('/') && !back.startsWith('//') ? `&back=${encodeURIComponent(back)}` : ''}`;
}
