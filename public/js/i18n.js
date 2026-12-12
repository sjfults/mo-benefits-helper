/* Translation layer.
 *
 * Strings are written in English in the code and wrapped in t('...').
 * Strings in data tables (field labels, program text) are marked with N('...'),
 * which does nothing at runtime but lets tools/extract-strings.mjs find them.
 *
 * To add a language:
 *   1. node tools/extract-strings.mjs > locales/template.json
 *   2. Copy it to locales/<code>.js as  LOCALES['<code>'] = {name, speech, strings:{...}}
 *      and translate the values (leave {placeholders} as they are).
 *   3. Add <script src="locales/<code>.js"></script> to index.html.
 * Missing translations fall back to English, so a partial file is safe to ship.
 */
window.LOCALES = window.LOCALES || {};
LOCALES.en = {name: 'English', speech: 'en-US', strings: {}};

(() => {
  const KEY = 'mobh-lang';
  // The wanted language is checked on each use, because locale files load after this one.
  let want = 'en';
  try { want = localStorage.getItem(KEY) || (navigator.language || 'en').slice(0, 2); } catch {}
  const cur = () => (LOCALES[want] ? want : 'en');

  window.N = s => s;
  window.t = (s, vars) => {
    let out = LOCALES[cur()].strings[s] || s;
    if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
    return out;
  };
  window.i18n = {
    get lang() { return cur(); },
    get speech() { return LOCALES[cur()].speech || 'en-US'; },
    list: () => Object.entries(LOCALES).map(([code, l]) => ({code, name: l.name})),
    set(code) {
      if (!LOCALES[code]) return;
      want = code;
      try { localStorage.setItem(KEY, code); } catch {}
      document.documentElement.lang = code;
    },
  };
  addEventListener('DOMContentLoaded', () => { document.documentElement.lang = cur(); });
})();
