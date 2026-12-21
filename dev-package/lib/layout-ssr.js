'use strict';

/**
 * Puts the shared nav and footer into the HTML the server sends.
 *
 * public/js/layout.js stays the single source for that markup; it is the same
 * file the browser runs. Until now the nav and footer existed only after that
 * script ran, so the raw HTML of the homepage contained no links at all. With
 * them in the response, a crawler can follow every nav and footer link without
 * waiting for rendering. layout.js sees they are present and only wires up
 * behaviour (login state, mobile menu, company details).
 */
const { CSS, HEADER, FOOTER } = require('../public/js/layout.js');

const HEADER_MOUNT = '<div id="dm-header" style="min-height:60px"></div>';
const FOOTER_MOUNT = '<div id="dm-footer"></div>';

function withLayout(html) {
  if (!html.includes(HEADER_MOUNT) || !html.includes(FOOTER_MOUNT)) return html;
  // Function replacers: the markup must not be read as a $-pattern.
  return html
    .replace('</head>', () => `<style id="dm-layout-css">${CSS}</style>\n</head>`)
    .replace(HEADER_MOUNT, () => HEADER_MOUNT.replace('></div>', () => `>${HEADER}</div>`))
    .replace(FOOTER_MOUNT, () => `<div id="dm-footer">${FOOTER}</div>`);
}

module.exports = { withLayout };
