// Zero-dependency static build: wraps every page in the layout, inlines partials, inserts content
// generated from the data module, copies assets and writes sitemap.xml and robots.txt.
//
// A page starts with a front matter block:
//   ---
//   title: Page title
//   description: Meta description
//   page: shop
//   script: shop
//   nav: shop            (optional, marks the active menu link)
//   jsonld: home         (optional, comma-separated JSON-LD generators)
//   noindex: true        (optional, e.g. for the 404 page)
//   sitemap: false       (optional, keeps a template page out of sitemap.xml)
//   ---
// Templates may use {{field}}, {{> partial}}, {{nav:key}} and {{gen:name}} (generated HTML).
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const out = join(root, process.argv[2] ?? 'dist');
const { SITE_URL, generators, jsonLd, sitemapEntries } = await import(pathToFileURL(join(root, 'scripts', 'generated.mjs')).href);

const read = (path) => readFileSync(path, 'utf8').replace(/\r\n/g, '\n');
const escapeAttr = (value) => String(value).replace(/&(?!amp;|lt;|gt;|quot;|#\d+;)/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const partials = Object.fromEntries(
  readdirSync(join(src, 'partials')).map((file) => [file.replace(/\.html$/, ''), read(join(src, 'partials', file))]),
);
const layout = read(join(src, 'layout.html'));

function parsePage(file, text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) throw new Error(`${file}: brak nagłówka z tytułem i opisem`);
  const meta = {};
  for (const line of match[1].split('\n')) {
    const colon = line.indexOf(':');
    if (colon > 0) meta[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }
  for (const key of ['title', 'description', 'page', 'script']) {
    if (!meta[key]) throw new Error(`${file}: brak pola ${key}`);
  }
  return { meta, body: text.slice(match[0].length) };
}

function render(template, meta, file) {
  return template
    .replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, name) => {
      if (!(name in partials)) throw new Error(`${file}: nie ma partiala ${name}`);
      return render(partials[name], meta, file);
    })
    .replace(/\{\{nav:([\w-]+)\}\}/g, (_, key) => (meta.nav === key ? ' aria-current="page"' : ''))
    .replace(/\{\{gen:([\w.-]+)\}\}/g, (_, name) => {
      if (!(name in generators)) throw new Error(`${file}: nie ma generatora ${name}`);
      return generators[name](meta);
    })
    .replace(/\{\{(\w+)\}\}/g, (_, key) => {
      if (!(key in meta)) throw new Error(`${file}: brak pola ${key}`);
      return meta[key];
    });
}

// Polish typesetting: a one-letter word (w, z, i, a, o, u) never stays alone at the end of a line.
// Only text between tags is touched; scripts, styles and attributes stay as they are.
function bindShortWords(html) {
  return html.replace(/(<(script|style|textarea)\b[\s\S]*?<\/\2>)|(<[^>]*>)|([^<]+)/gi, (match, block, tag, element, text) => {
    if (block || element) return match;
    return text
      .replace(/(?<=^|[\s(])([aiouwzAIOUWZ]) (?=\S|$)/g, '$1&nbsp;')
      .replace(/(\d) (m²|zł|min|minut|km|kW|m|lat|tys\.)(?=[\s,.;:)]|$)/g, '$1&nbsp;$2');
  });
}

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
cpSync(join(src, 'assets'), join(out, 'assets'), { recursive: true });

const pages = readdirSync(join(src, 'pages')).filter((file) => file.endsWith('.html'));
const indexed = [];
for (const file of pages) {
  const { meta, body } = parsePage(file, read(join(src, 'pages', file)));
  const noindex = meta.noindex === 'true';
  const url = `${SITE_URL}${file === 'index.html' ? '' : file}`;
  const head = [
    noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`,
    noindex ? '' : `<meta property="og:url" content="${url}">`,
    ...(meta.jsonld ? meta.jsonld.split(',').map((name) => jsonLd(name.trim(), { file, url })) : []),
  ].filter(Boolean).join('\n  ');
  const full = { nav: '', ...meta, title: escapeAttr(meta.title), description: escapeAttr(meta.description), site: SITE_URL, url, head };
  const content = render(body, full, file);
  writeFileSync(join(out, file), bindShortWords(render(layout, { ...full, content }, file)));
  if (!noindex && meta.sitemap !== 'false') indexed.push(file);
}

// Ship only the photos that some page or stylesheet refers to.
const used = new Set();
for (const file of readdirSync(out).filter((name) => name.endsWith('.html'))) {
  for (const match of read(join(out, file)).matchAll(/assets\/img\/([\w-]+)-(?:800|1600)\.webp/g)) used.add(match[1]);
}
for (const file of readdirSync(join(out, 'assets', 'img'))) {
  if (!used.has(file.replace(/-(?:800|1600)\.webp$/, ''))) rmSync(join(out, 'assets', 'img', file));
}

const entries = sitemapEntries(indexed);
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map(({ loc, lastmod }) => `  <url><loc>${loc.replace(/&/g, '&amp;')}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n')}
</urlset>
`);
writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}sitemap.xml\n`);
console.log(`Zbudowano ${pages.length} stron i mapę strony z ${entries.length} adresami w ${out}`);
