// Keeps the list of changes in one place: app/changelog.js.
//   node tools/changelog.js            writes ../CHANGELOG.md
//   node tools/changelog.js --check    fails if the version of AndroidManifest.xml has no entry in every language
//   node tools/changelog.js --notes    prints the notes of that version for the release page, with the translations hidden for the app
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8');

const entries = vm.runInNewContext(read('app/changelog.js') + ';CHANGELOG');
const current = /versionName="([^"]+)"/.exec(read('AndroidManifest.xml'))[1];
const languages = [
  'fr',
  ...fs.readdirSync(path.join(ROOT, 'languages')).flatMap((f) => /^([a-z]{2})\.json$/.exec(f)?.[1] ?? []),
];
const bullets = (entry) => entry.notes.en.map((note) => `- ${note}`).join('\n');

function problems() {
  const found =
    entries[0].version === current ? [] : [`version ${current} has no entry at the top of app/changelog.js`];
  for (const { version, notes } of entries)
    for (const language of languages) {
      const list = notes[language] ?? [];
      if (list.length !== notes.en.length || list.some((note) => !note.trim()))
        found.push(`${version}: ${language} is incomplete`);
      if (list.some((note) => note.includes('--'))) found.push(`${version}: "--" would break the release page`);
    }
  return found;
}

const mode = process.argv[2];
if (mode === '--notes') {
  const entry = entries.find((e) => e.version === current);
  if (entry) console.log(`## What is new\n\n${bullets(entry)}\n\n<!-- zenith-notes ${JSON.stringify(entry.notes)} -->`);
} else {
  const found = problems();
  if (found.length) {
    console.error(found.map((line) => `FAILED changelog: ${line}`).join('\n'));
    process.exit(1);
  }
  if (mode !== '--check') {
    const body = entries.map((e) => `## ${e.version} (${e.date})\n\n${bullets(e)}`).join('\n\n');
    fs.writeFileSync(
      path.join(ROOT, '../CHANGELOG.md'),
      `# Changelog\n\nWritten by \`android/tools/changelog.js\` from \`android/app/changelog.js\`.\n\n${body}\n`,
    );
  }
}
