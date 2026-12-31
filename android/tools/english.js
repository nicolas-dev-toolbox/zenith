// node tools/english.js: no French left in the code (identifiers, comments), in the names of folders and files, nor in the published data. Texts are translated in languages/, see AGENTS.md.
// A name that has to stay, because phones already store it, goes into KEPT.
const fs = require('fs'),
  path = require('path'),
  { execSync } = require('child_process');

const ROOT = path.join(__dirname, '../..');
/* Words that exist in French and not in English. */
const FRENCH = new Set(
  `accueil actif aide aile ailes ajoute ajouter alerte ami amis anneau annonce appareil apres arrivee arriere aucun aussi autour avance avant avec avion avions
  avis ballon bandeau barre bas batterie blanc bloc bouton bruit cadre carte cartes catalogue cercle chaque charge chemin cherche chiffre choisi choisir choix ciel
  clef cle cles clic coffre combien commun compagnie compagnies compte connu copie coque cote couleur couleurs coupe cours court croise dans debut decor defi defis
  degrade delai demande demandes depart depuis dernier derniere derive dessin dessus detail deux dire disque dossier droit droite duree ecart eclair ecran ecrire
  ecrit efface encore enfin ensuite entree entrer envoi envoie espace essai etage etape etat etoile existe faire fait faux fenetre ferme fermer feuille fiche
  fichier fichiers figer fleche flou fond fusee gauche garde garder glisse grand grande gris haut helice heure heures hublot ici immatriculation inconnu installe
  jamais jaune jeu jour jours journal juste langue langues largeur legende lien ligne lignes lire liste livree livrees longueur lune maintenant maj manque manquants
  marque matin meme mesure mieux mise modele modeles moins mois montre montrer moteur moteurs mot mots motif motifs neige neuf niveau noir nom nombre noms nouveau
  nouveaute nouveaux nuage nuages nuit objet objets ombre orage orbite ouvert ouvre ouvrir paquet parle partage passe peint peinture peintures perdu petit petite
  peut phrase place pluie plein pneu poids porte portee pose prend prete prix proche profil prochain propre quand quitte quoi rang rarete rattrapage rayon rayons
  recherche recu reglage reglages regle regles releve relance reprise reseau reste retour reveil revele roue rouge sans sauf sauve semaine serie service seuil seul
  signe soir soleil sonde sondes sortie source suite suivant sur tache taille temps tete texte titre toujours toucher tour tourne tous tout toutes trace train
  premier premiere lancement utilisateur dans pour sont mais donc jamais puis seulement comme peut leur chaque depuis
  trajet trop trouve une unique utilise valeur vert vide vie vignette vignettes ville villes viseur vitesse vitre vitres vitrine voile voir vol vrai vue zone`
    .split(/\s+/)
    .filter(Boolean),
);
/* The same letters are also an English word, or a term of the subject. */
for (const w of `catalogue juste service source unique zone trace phrase orbite place pose train disque journal court cadre detail modele barre fond charge note passe
  profil porte avance signe serie motif tour haut bas voir vol propre une sur vert grand petit deux cote mot rang meme fait mise`.split(
  /\s+/,
))
  if (
    !/^(modele|barre|orbite|disque|cadre|avance|signe|serie|profil|haut|bas|voir|vol|propre|une|sur|vert|grand|petit|deux|cote|mot|rang|meme|fait|mise|porte|passe|fond)$/.test(
      w,
    )
  )
    FRENCH.delete(w);

/* Names stored on phones, published files, or accepted by the modelling tools. */
const KEPT = new Set(
  (fs.readFileSync(path.join(__dirname, 'english-kept.txt'), 'utf8').match(/^\w+/gm) || []).map((w) => w.toLowerCase()),
);

const SKIP =
  /(^|\/)(languages|paints|modeles|x3d|espace|vignettes|img|json)\/|three|gltf\.js|bgu\.js|\.min\.js|satellite|airlines\.js|rarity\.js|glossary\.js|photos\.js|types\.js|satcat\.js|credits\.py|changelog\.js|english\.js|english-kept|airline-names\.py/;
const everything = execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean),
  files = everything.filter(
    (f) => /\.(js|mjs|java|swift|py|sh|css|html)$/.test(f) && !SKIP.test(f) && !/(^|\/)paints\//.test(f),
  );

const acorn = require(path.join(__dirname, '../.cache/esbuild/node_modules/acorn'));
const STRING = /"""[\s\S]*?"""|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g;
const wordsOf = (name) => name.replace(/([a-z])([A-Z])/g, '$1 $2').split(/[^A-Za-zÀ-ÿ]+/);

/* [line, text] of every name and comment of a file: never a string, nor a regular expression, which may hold a translated text. */
function pieces(file, text) {
  if (/\.m?js$/.test(file)) {
    const out = [],
      module = /plane|scenery|app\/(main|hangar|island)\/|\.mjs$/.test(file);
    const options = {
      ecmaVersion: 2022,
      sourceType: module ? 'module' : 'script',
      allowAwaitOutsideFunction: true,
      allowReturnOutsideFunction: true,
      locations: true,
      onComment: (block, comment, start, end, at) => out.push([at.line, comment]),
      onToken: (token) => token.type.label === 'name' && out.push([token.loc.start.line, token.value]),
    };
    acorn.parse(text, options);
    return out;
  }
  const code = text.replace(STRING, (s) => s.replace(/[^\n]/g, ' '));
  return code.split('\n').map((line, i) => [i + 1, line]);
}

const found = new Map();
for (const file of files) {
  const add = (line, word) => found.has(file + ' ' + word) || found.set(file + ' ' + word, line);
  for (const w of wordsOf(path.basename(file).replace(/\.\w+$/, '')))
    if (FRENCH.has(w.toLowerCase()) && !KEPT.has(w.toLowerCase())) add(0, w);
  if (/\.html$/.test(file)) continue;
  for (const [line, text] of pieces(file, fs.readFileSync(path.join(ROOT, file), 'utf8')))
    for (const id of text.match(/[A-Za-z_À-ÿ][\wÀ-ÿ]*/g) || [])
      if (id.length > 2 && !KEPT.has(id.toLowerCase()))
        for (const w of wordsOf(id)) if (w.length > 2 && FRENCH.has(w.toLowerCase())) add(line, id);
}
/* Folders and files, published ones included. A paint is TYPE_name: only the name is a word. */
for (const file of everything) {
  if (/(^|\/)languages\//.test(file)) continue;
  for (const word of file.replace(/\.\w+$/, '').split(/[^A-Za-zÀ-ÿ]+/))
    if (FRENCH.has(word.toLowerCase()) && word === word.toLowerCase() && !KEPT.has(word))
      found.set('path ' + file + ' ' + word, 0);
}
/* Data: names of the fields, and every text but the French ones, which have their own place ("fr"). */
function data(file, value, field) {
  if (typeof value === 'string') {
    if (/[à-ÿ]/.test(value) && /(^|[\s(])(et|de la|du|des|avec|sans|pour|dans|une|aux)\s/.test(value))
      found.set(file + ' ' + value.slice(0, 60), 0);
  } else if (value && typeof value === 'object')
    for (const [name, inside] of Object.entries(value)) {
      if (name === 'fr') continue;
      if (!Array.isArray(value) && /^[a-zà-ÿ_]+$/.test(name) && !KEPT.has(name))
        for (const word of name.split('_')) if (FRENCH.has(word)) found.set(file + ' field ' + name, 0);
      data(file, inside, name);
    }
}
for (const file of ['catalogue.json', 'android/sources.json'])
  data(file, JSON.parse(fs.readFileSync(path.join(ROOT, file), 'utf8')));
if (found.size) {
  for (const [key, line] of found) console.log(key.replace(' ', ':' + line + ' '));
  console.log('FAILED: ' + found.size + ' French name(s) or comment(s)');
  process.exit(1);
}
console.log('ok English: ' + files.length + ' files');
