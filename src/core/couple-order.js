// Whose name is printed first (the couple's choice in the studio: Couple & family). couple.first = 'groom' puts the
// groom first; absent = the bride first, as always before.
/** [first, second] of the couple, each the usual person object ({ name, fullName, parents, … }). */
export const pairOf = (couple) => (couple?.first === 'groom' ? [couple.groom, couple.bride] : [couple?.bride, couple?.groom]);

/**
 * The words every new invitation starts with name the couple bride first: "The families of Asha & Ravi" (hosts),
 * "#AshaWedsRavi" (the hashtag) and "Asha & Ravi · Shubha Bibaha" (the share title). When the groom comes first
 * they read in his order too. Only the two names change places, and only while the words still hold both names in
 * the old order: a line the couple rewrote is left alone. Changes `config` in place (the page's own copy).
 */
export function orderWords(config) {
  const c = config?.couple;
  if (c?.first !== 'groom') return config;
  const pairs = ['en', 'ne'].map((l) => [String(c.bride?.name?.[l] || '').trim(), String(c.groom?.name?.[l] || '').trim()]).filter(([b, g]) => b && g && b !== g);
  const swap = (s) => {
    if (typeof s !== 'string' || !s) return s;
    for (const [b, g] of pairs) {
      if (s.includes(`${b} & ${g}`)) return s.replace(`${b} & ${g}`, () => `${g} & ${b}`);
      const [tb, tg] = [b.replace(/\s+/g, ''), g.replace(/\s+/g, '')];
      if (s.includes(`${tb}Weds${tg}`)) return s.replace(`${tb}Weds${tg}`, () => `${tg}Weds${tb}`);
    }
    return s;
  };
  if (config.hosts && typeof config.hosts === 'object') for (const l of Object.keys(config.hosts)) config.hosts[l] = swap(config.hosts[l]);
  if (typeof c.hashtag === 'string') c.hashtag = swap(c.hashtag);
  if (config.share && typeof config.share.title === 'string') config.share.title = swap(config.share.title);
  return config;
}
