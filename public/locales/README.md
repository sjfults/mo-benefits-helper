# Translations

English is built in. To add a language (Spanish shown):

1. Generate the list of strings:
   `node tools/extract-strings.mjs > locales/template.json`
2. Create `public/locales/<code>.js`:
   ```js
   LOCALES.es = {
     name: 'Español',     // shown in the language menu
     speech: 'es-US',     // voice input and read-aloud language
     strings: {
       'My profile': 'Mi perfil',
       '{a} of {b} answers': '{a} de {b} respuestas',
       // ...paste the rest from template.json and translate the values
     },
   };
   ```
   Keep `{placeholders}` and any `<b>`/`<a>` tags exactly as they are.
3. Add `<script src="locales/es.js"></script>` to `public/index.html`, before `js/app.js`.

Any string without a translation shows in English, so a partial file is safe.
A language menu appears in the header once there is more than one language.
To find strings that still need translating:
`node tools/extract-strings.mjs locales/es.js > /tmp/es-status.json`

Program rules and agency text come from official English sources. Have a
fluent speaker who knows the benefits system review those translations.
