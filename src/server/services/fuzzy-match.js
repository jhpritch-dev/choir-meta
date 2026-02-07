import { getDb } from '../db.js';

function levenshtein(a, b) {
  const matrix = Array.from({ length: b.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1, matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + (a[j - 1] === b[i - 1] ? 0 : 1)
      );
    }
  }
  return matrix[b.length][a.length];
}

function normalizeTitle(title) {
  return title.toLowerCase()
    .replace(/^(a |an |the |o |for )/i, '')
    .replace(/[''""".,;:!?()[\]]/g, '')
    .replace(/\s+/g, ' ').trim();
}

function normalizeComposer(last, first = '') {
  return {
    last: (last || '').toLowerCase().trim(),
    first: (first || '').toLowerCase().replace(/\./g, '').trim(),
  };
}

function similarityScore(candidate, existing) {
  const normCand = normalizeTitle(candidate.title);
  const normExist = normalizeTitle(existing.title);
  const maxLen = Math.max(normCand.length, normExist.length);
  const titleSim = maxLen > 0 ? 1 - levenshtein(normCand, normExist) / maxLen : 1;

  const candComp = normalizeComposer(candidate.composer_last, candidate.composer_first);
  const existComp = normalizeComposer(existing.composer_last, existing.composer_first);
  const composerMatch = candComp.last === existComp.last ? 1.0 :
    levenshtein(candComp.last, existComp.last) <= 2 ? 0.7 : 0.0;

  return (titleSim * 0.65) + (composerMatch * 0.35);
}

export function findDuplicates(candidate, threshold = 0.75) {
  const db = getDb();
  const normalizedLast = (candidate.composer_last || '').toLowerCase().trim();
  const potentialMatches = db.prepare(`
    SELECT * FROM library_items
    WHERE LOWER(composer_last) = ? OR LOWER(composer_last) LIKE ?
  `).all(normalizedLast, `%${normalizedLast}%`);

  return potentialMatches
    .map(existing => ({ library_item: existing, score: similarityScore(candidate, existing) }))
    .filter(r => r.score >= threshold)
    .sort((a, b) => b.score - a.score)
    .map(r => ({
      ...r,
      reason: r.score >= 0.95 ? 'Very likely duplicate' :
              r.score >= 0.85 ? 'Probable duplicate (check title variant)' :
              'Possible match (review manually)',
    }));
}

export function batchDuplicateCheck(candidates) {
  const results = { duplicates: [], new_items: [], ambiguous: [] };
  for (const candidate of candidates) {
    const matches = findDuplicates(candidate);
    if (matches.length === 0) results.new_items.push(candidate);
    else if (matches[0].score >= 0.90) results.duplicates.push({ candidate, best_match: matches[0], all_matches: matches });
    else results.ambiguous.push({ candidate, possible_matches: matches });
  }
  return results;
}