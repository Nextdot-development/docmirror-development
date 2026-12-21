'use strict';

/* ──────────────────────────────────────────────────────────────────────────
   The Doc Mirror — internal links and headings inside article bodies

   Article bodies are written by hand (CMS and Markdown), so their links carry
   whatever address the author had in mind: /blog/<slug> (which only ever 301s),
   a working title that was shortened before publishing, or a guide that is not
   live yet. Google then spends crawl budget on redirects and 404s instead of
   on the articles themselves.

   normaliseArticleHtml() fixes that while the page is rendered. The stored
   content is never modified, and a post published tomorrow gets the same
   treatment with no extra step.
   ────────────────────────────────────────────────────────────────────────── */

const { slugify } = require('./resources-markdown');

// The SAME article under an earlier or longer slug. These addresses are linked
// and known to Google, so routes/resources.js also 301s them (under both
// /blog/ and /resources/).
const SLUG_ALIASES = {
  'merge-duplicate-google-listings-clinic':             '/resources/merge-duplicate-google-listings',
  'storefront-vs-service-area-medical-practice':        '/resources/storefront-vs-service-area',
  'reinstate-suspended-google-business-profile':        '/resources/reinstate-suspended-gbp',
  'google-business-profile-video-verification-doctors': '/resources/gbp-video-verification',
  'google-business-profile-primary-category-doctors':   '/resources/gbp-primary-category-doctors',
  'google-business-profile-address-change':             '/resources/clinic-address-change-google',
  'healthgrades-zocdoc-vitals-comparison':              '/resources/healthgrades-zocdoc-vitals',
  'local-seo-for-doctors':                              '/resources/local-seo-for-doctors-google-maps',
  'doctor-online-reputation':                           '/resources/manage-online-reputation-doctor',
  'doctor-visibility-score':                            '/doctor-visibility-score',
};

// Links to a planned article that was never published, pointed at the live
// article covering that topic. Link rewriting only: the addresses themselves
// keep answering 404, because nothing ever lived there. If an article is later
// published under one of these slugs, it wins (see resolveSlug).
const TOPIC_FALLBACKS = {
  'get-more-google-reviews-doctors':           '/resources/ethical-google-reviews-doctors',
  'patients-lost-poor-online-visibility':      '/resources/cost-of-poor-online-visibility',
  'why-most-doctors-ignore-online-visibility': '/resources/cost-of-poor-online-visibility',
  'how-patients-decide-which-doctor-to-book':  '/resources/trust-signals-doctors',
  'medical-group-benchmarking':                '/resources/medical-group-online-reputation-benchmarking',
  'medical-practice-online-visibility-audit':  '/resources/doctor-online-presence-audit-checklist',
};

// Product addresses authors use that have never been routes.
const PAGE_FALLBACKS = {
  '/audit':       '/#tool',
  '/free-audit':  '/#tool',
  '/full-report': '/resources/whats-inside-doctor-visibility-report',
  '/monitor':     '/pricing',
  '/blog':        '/resources',
};

/** Where a renamed slug lives now, or null. Used for the 301s. */
function aliasFor(slug) {
  const key = slugify(slug);
  return Object.prototype.hasOwnProperty.call(SLUG_ALIASES, key) ? SLUG_ALIASES[key] : null;
}

function resolveSlug(slug, findPost) {
  const key = slugify(slug);
  const live = findPost(key);
  if (live) return live.url;
  const target = aliasFor(key) ||
    (Object.prototype.hasOwnProperty.call(TOPIC_FALLBACKS, key) ? TOPIC_FALLBACKS[key] : null);
  if (!target) return null;
  // Never swap one dead link for another.
  const m = target.match(/^\/resources\/(.+)$/);
  return !m || findPost(m[1]) ? target : null;
}

/**
 * The final address for one href.
 *   string → use this (may be the input, unchanged)
 *   null   → an article address with nothing live behind it
 */
function resolveHref(href, findPost) {
  const m = String(href).match(/^(?:https?:\/\/(?:www\.)?thedocmirror\.com(?=[/?#]|$))?(\/[^?#]*)?([?#].*)?$/i);
  // External, mailto:, #anchor, relative, or protocol-relative: not ours to touch.
  if (!m || (!m[1] && !/^https?:/i.test(href)) || /^\/\//.test(href)) return href;
  const path = (m[1] || '/').replace(/(.)\/+$/, '$1');
  const tail = m[2] || '';

  const article = path.match(/^\/(?:blog|resources)\/([^/]+)$/i);
  if (article) {
    const to = resolveSlug(article[1], findPost);
    return to ? to + tail : null;
  }
  const page = PAGE_FALLBACKS[path.toLowerCase()];
  if (page) return page.includes('#') ? page : page + tail;
  return path + tail;
}

/**
 * @param {string}   html      rendered article body
 * @param {Function} findPost  slug → live post, or null
 * @param {object}   [opts]
 * @param {boolean}  [opts.unlinkDead] turn a link with no live target into
 *   plain text. It becomes a link again on its own once that article is
 *   published. Off when the CMS set is unavailable, so an outage cannot make
 *   good links look dead.
 */
function normaliseArticleHtml(html, findPost, { unlinkDead = false } = {}) {
  return String(html || '')
    .replace(/<a\b([^>]*?)\shref="([^"]*)"([^>]*)>([\s\S]*?)<\/a>/gi, (whole, pre, href, post, text) => {
      const to = resolveHref(href, findPost);
      if (to === null) return unlinkDead ? text : whole;
      return to === href ? whole : `<a${pre} href="${to}"${post}>${text}</a>`;
    })
    // The template already prints the title as the page's one <h1>. An <h1> in
    // the body is demoted, keeping the size .res-content h1 gave it so the page
    // looks exactly the same.
    .replace(/<h1(\s[^>]*)?>([\s\S]*?)<\/h1>/gi, (whole, attrs = '', text) =>
      (/\sstyle=/i.test(attrs || '')
        ? `<h2${attrs}>${text}</h2>`
        : `<h2${attrs || ''} style="font-size:1.7rem">${text}</h2>`));
}

module.exports = { SLUG_ALIASES, TOPIC_FALLBACKS, PAGE_FALLBACKS, aliasFor, resolveHref, normaliseArticleHtml };
