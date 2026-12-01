// Country recognition (prepared 2026-12-01, off). The language hint may also use the
// visitor's country, which Cloudflare derives from the IP address. nginx passes it to
// the page as a first-party cookie `cc=<two letters>` (deploy/nginx/, only for requests
// that come from Cloudflare's own addresses); the page never sees anything else.
//
// The rule is src/i18n/lang-rule.js (shared with entrosana.app), the country table
// src/i18n/country-lang.json. Nothing is ever redirected unless HOME_REDIRECT is on, and
// then only the bare home page on a first visit. Details: README.md, «Country recognition».

/** The hint also uses the country (cookie cc), not only the browser's languages.
 *  Implies the hint itself (config.ts languageHint). Needs the nginx lines installed
 *  first, otherwise there is no cookie and the hint simply ignores the country. */
const COUNTRY_HINT = false;

/** On a first visit to the bare English home page `/` without any stored choice, go
 *  to the suggested language once (location.replace, no server redirect). Trade-offs:
 *  README.md. Implies the hint. */
const HOME_REDIRECT = false;

// Test builds only: I18N_COUNTRY=1, I18N_HOME_REDIRECT=1 (deploy builds never set them).
export const countryHint = COUNTRY_HINT || process.env.I18N_COUNTRY === "1";
export const homeRedirect = HOME_REDIRECT || process.env.I18N_HOME_REDIRECT === "1";

/** Cookie set by nginx; the client reads it only when countryHint is on. */
export const countryCookie = "cc";
