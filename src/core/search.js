import { normalizeSanskrit } from '../utils/linguistics.js';

export function performSearch(data, query) {
  if (!query) return data.lexicon;

  const normalizedQuery = normalizeSanskrit(query);
  return data.lexicon.filter(item => {
    return normalizeSanskrit(item.root).includes(normalizedQuery) ||
           normalizeSanskrit(item.meaning).includes(normalizedQuery);
  });
}

// Cache folded surfaces only for repeated lookups on an index. Keep the
// original traversal and read hits live so ranking, cutoffs and IDs stay exact.
const participleFoldedForms = new WeakMap();

/**
 * Look up a (possibly inflected) participle surface form in the DCS index and
 * return the roots it belongs to. Diacritic-insensitive so users can paste
 * either IAST or plain ASCII (kriyamāṇe / kriyamane).
 */
export function findParticipleMatches(index, query, limit = 60) {
  if (!index || !query) return [];
  const nq = normalizeSanskrit(query);
  if (nq.length < 2) return [];
  const exact = [];
  const prefix = [];
  let folded = participleFoldedForms.get(index);
  if (folded === null) {
    folded = new Map();
    participleFoldedForms.set(index, folded);
  } else if (folded === undefined && (typeof index === 'object' || typeof index === 'function')) {
    participleFoldedForms.set(index, null);
  }
  for (const form in index) {
    let nf = folded?.get(form);
    if (nf === undefined) {
      nf = normalizeSanskrit(form);
      folded?.set(form, nf);
    }
    if (nf === nq) {
      index[form].forEach(hit => exact.push({ form, ...hit }));
    } else if (nf.startsWith(nq)) {
      index[form].forEach(hit => prefix.push({ form, ...hit }));
    }
    if (exact.length + prefix.length > limit * 3) break;
  }
  return exact.concat(prefix).slice(0, limit);
}
