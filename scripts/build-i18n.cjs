const fs = require('node:fs');
const path = require('node:path');

const locales = ['zh', 'es', 'de', 'fr', 'ja'];
const maps = locales.map(() => Object.create(null));
const files = fs.readdirSync(__dirname).filter(file => /^i18n-translations.*\.tsv$/.test(file)).sort();
for (const file of files) {
  const lines = fs.readFileSync(path.join(__dirname, file), 'utf8').split(/\r?\n/);
  for (const [index, line] of lines.entries()) {
    if (!line) continue;
    const [source, ...translations] = line.split('\t');
    if (!source.trim() || !translations[0]?.trim() || ![1, locales.length].includes(translations.length)) {
      throw Error(`Invalid translation row: ${file}:${index + 1}`);
    }
    // New copy can be English (source) + Chinese only. Missing translations
    // fall back at runtime without erasing translations from earlier TSVs.
    translations.forEach((value, i) => { if (value.trim()) maps[i][source] = value; });
  }
}
const dir = path.join(__dirname, '../src/lib/i18n/messages');
fs.mkdirSync(dir, { recursive: true });
locales.forEach((locale, i) => fs.writeFileSync(path.join(dir, `${locale}.json`), JSON.stringify(maps[i], null, 2) + '\n'));
console.log('Translated keys:', locales.map((locale, i) => `${locale}: ${Object.keys(maps[i]).length}`).join(', '));
