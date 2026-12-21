'use strict';

/**
 * Automatic "Related guides": same category first (+3), then shared tags (+1
 * each) — and, between equally relevant articles, the ones that follow this
 * article in the date-sorted collection, wrapping around at the end.
 *
 * The tie-break used to be "newest first", which handed every tie to the same
 * few recent articles and left older ones with no link from any other article.
 * Going round the collection spreads those links evenly instead. Shared by both
 * content layers so they can never rank differently.
 */
function rankRelated(post, all, limit) {
  const n = all.length;
  const from = all.findIndex((p) => p.slug === post.slug);
  return all
    .map((p, i) => ({
      p,
      score: (p.category === post.category ? 3 : 0) +
             p.tags.filter((t) => post.tags.includes(t)).length,
      distance: (i - from + n) % n,
    }))
    .filter((s) => s.p.slug !== post.slug)
    .sort((a, b) => (b.score - a.score) || (a.distance - b.distance))
    .slice(0, limit)
    .map((s) => s.p);
}

module.exports = { rankRelated };
