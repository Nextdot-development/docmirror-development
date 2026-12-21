/* ──────────────────────────────────────────────────────────────────────────
   The Doc Mirror — sitemap builder (single source of truth)

   Used by BOTH:
     • server.js          → serves /sitemap.xml live (always current)
     • scripts/generate-sitemap.js → writes public/sitemap.xml as a readable
                                     file you can open and inspect

   Because both call buildSitemapXml(), the file on disk and the URL Google
   fetches can never disagree about which pages exist.

   To add a static page: add one row to STATIC_PAGES below.
   To add an article:    nothing — drop the .md in content/resources/.
   ────────────────────────────────────────────────────────────────────────── */
const { resourceSitemapEntries } = require('./resources');

const SITE = 'https://thedocmirror.com';

// Only canonical, indexable, 200-returning URLs belong here. Deliberately
// absent: /pages/*.html (301s to clean URLs), /dashboard and the private
// noindex pages, /api/*, and anchor-only nav targets like /#faq and
// /about#contact (fragments are not separate URLs and are invalid here).
//
// lastmod is written by hand: change it when the page's CONTENT changes, not
// for styling or scripts. It used to be read from the file's mtime, but Vercel
// gives every deployed file the same fixed 2018 timestamp, so Google was told
// nothing here had changed in years. Leave it out if unsure; it is optional.
const STATIC_PAGES = [
  { path: '/',                        lastmod: '2026-11-12', changefreq: 'weekly',  priority: '1.0' },
  { path: '/resources',               lastmod: null,         changefreq: 'weekly',  priority: '0.9' },  // newest article's date
  { path: '/pricing',                 lastmod: '2026-11-12', changefreq: 'monthly', priority: '0.8' },
  { path: '/doctor-visibility-score', lastmod: '2026-11-12', changefreq: 'monthly', priority: '0.8' },
  { path: '/about',                   lastmod: '2026-11-12', changefreq: 'monthly', priority: '0.7' },
  { path: '/help-center',             lastmod: '2026-11-12', changefreq: 'monthly', priority: '0.6' },
  { path: '/contact',                 lastmod: '2026-11-12', changefreq: 'yearly',  priority: '0.5' },
  { path: '/privacy',                 lastmod: '2026-11-12', changefreq: 'yearly',  priority: '0.3' },
  { path: '/terms',                   lastmod: '2026-11-12', changefreq: 'yearly',  priority: '0.3' },
];

function urlBlock(e) {
  return '  <url>\n' +
    `    <loc>${e.loc}</loc>\n` +
    (e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>\n` : '') +
    `    <changefreq>${e.changefreq}</changefreq>\n` +
    `    <priority>${e.priority}</priority>\n` +
    '  </url>';
}

// Every URL in the sitemap, in crawl-priority order: homepage, the Resources
// hub, the other static pages, then the articles one level below /resources.
function buildSitemapEntries() {
  const articles = resourceSitemapEntries();

  const staticEntries = STATIC_PAGES.map(p => ({
    loc: SITE + p.path,
    // /resources is a generated listing: it is as fresh as its newest article.
    lastmod: p.path === '/resources' ? (articles[0] || {}).lastmod : p.lastmod,
    changefreq: p.changefreq,
    priority: p.priority,
  }));

  const articleEntries = articles.map(e => ({
    ...e, changefreq: 'monthly', priority: '0.8',
  }));

  // Guard against a duplicate <loc> sneaking in from either source.
  const seen = new Set();
  return [...staticEntries, ...articleEntries].filter(e => {
    if (seen.has(e.loc)) return false;
    seen.add(e.loc);
    return true;
  });
}

function buildSitemapXml() {
  return '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    buildSitemapEntries().map(urlBlock).join('\n') + '\n' +
    '</urlset>\n';
}

module.exports = { buildSitemapXml, buildSitemapEntries, SITE, STATIC_PAGES };
