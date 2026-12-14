export function fuzzyScore(query, text) {
  const q = String(query).toLowerCase();
  const t = String(text || '').toLowerCase();
  if (!q) return 1;
  if (!t) return 0;
  if (t === q) return 1000;
  if (t.startsWith(q)) return 800 - t.length;
  const idx = t.indexOf(q);
  if (idx !== -1) return 600 - idx;
  let qi = 0;
  let score = 0;
  let last = -2;
  for (let i = 0; i < t.length && qi < q.length; i++) {
    if (t[i] === q[qi]) {
      score += i === last + 1 ? 5 : 1;
      if (i === 0 || t[i - 1] === ' ' || t[i - 1] === '-') score += 3;
      last = i;
      qi++;
    }
  }
  return qi === q.length ? 100 + score : 0;
}
export function searchCurrencies(list, query) {
  const q = query.trim();
  if (!q) return list;
  return list
    .map((c) => ({ c, s: Math.max(fuzzyScore(q, c.code) * 1.2, fuzzyScore(q, c.name), fuzzyScore(q, c.symbol), fuzzyScore(q, c.country)) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.c);
}
