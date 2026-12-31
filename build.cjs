const fs = require('node:fs'),
  sharp = require('sharp'),
  esbuild = require('esbuild');
const { zipSync } = require('fflate');
const { version } = require('./package.json');
const { site, origins } = require('./web/origins.cjs')(process.env);
const define = {
  'process.env.NODE_ENV': '"production"',
  JOBFLOW_VERSION: JSON.stringify(version),
  JOBFLOW_SITE: JSON.stringify(site),
  JOBFLOW_ORIGINS: JSON.stringify(origins),
};
const read = (f) => fs.readFileSync(f, 'utf8');
const out = 'dist/chrome/';
const write = (file, data) => fs.writeFileSync(out + file, data);
const copy = (file, name) => fs.copyFileSync(file, out + name);
const build = (page, demo = false, web = false) =>
  esbuild.buildSync({
    entryPoints: ['src/' + page + '.jsx'],
    bundle: true,
    format: 'iife',
    jsx: 'automatic',
    minify: true,
    write: false,
    target: 'chrome130',
    define: { ...define, DEMO: String(demo), WEB_DEMO: String(web) },
    legalComments: 'inline',
  }).outputFiles[0].text;
const font = 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2';
function html(page, demo = false) {
  const css = demo
    ? '<style>' +
      read('src/ui.css').replace(
        'inter.woff2',
        'data:font/woff2;base64,' + fs.readFileSync(font).toString('base64'),
      ) +
      '</style>'
    : '<link rel="stylesheet" href="ui.css">';
  const inert = (id, file) =>
    '<script id="' +
    id +
    '" type="text/plain">' +
    read(file).replace(/<\/script/gi, '<\\/script') +
    '</script>';
  const scripts = demo
    ? inert('pdfjs', 'vendor/pdf/pdf.min.mjs') +
      inert('pdfworker', 'vendor/pdf/pdf.worker.min.mjs') +
      '<script>' +
      build(page, true).replace(/<\/script/gi, '<\\/script') +
      '</script>'
    : '<script src="' + page + '.js"></script>';
  return (
    '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>JobFlow · LKNZMZD' +
    (demo ? ' · Demo' : '') +
    '</title>' +
    css +
    '</head><body><div id="root"></div>' +
    scripts +
    '</body></html>'
  );
}
async function main() {
  fs.rmSync('dist/chrome', { recursive: true, force: true });
  fs.mkdirSync(out + 'icons', { recursive: true });
  const manifest = JSON.parse(read('src/manifest.json'));
  if (manifest.version !== version) throw Error('Manifest version mismatch.');
  manifest.content_scripts[0].matches = origins.map((origin) => origin + '/*');
  write('manifest.json', JSON.stringify(manifest, null, 2));
  for (const name of ['connect', 'routes']) {
    esbuild.buildSync({
      entryPoints: ['src/' + name + '.mjs'],
      bundle: true,
      minify: true,
      target: 'chrome130',
      define,
      outfile: out + name + '.js',
    });
  }
  copy('src/ui.css', 'ui.css');
  copy(font, 'inter.woff2');
  fs.cpSync('vendor/pdf', out + 'pdf', { recursive: true });
  const licenses = [
    'react',
    'react-dom',
    'scheduler',
    'lucide-react',
    'fflate',
    '@fontsource-variable/inter',
  ]
    .map((p) => p + '\n' + read('node_modules/' + p + '/LICENSE'))
    .join('\n\n');
  write('NOTICES.txt', licenses + '\n\n' + read('vendor/pdf/VERSION') + read('vendor/pdf/LICENSE'));
  const svg = read('src/brand.jsx').match(/mark\s*=\s*'([^']+)'/)[1];
  for (const size of [16, 32, 48, 128])
    await sharp(Buffer.from(svg), { density: 288 })
      .resize(size, size)
      .png()
      .toFile(out + 'icons/' + size + '.png');
  for (const page of ['dashboard', 'popup']) {
    write(page + '.js', build(page));
    write((page === 'dashboard' ? 'index' : page) + '.html', html(page));
  }
  fs.writeFileSync(
    'dist/LKNZMZD-JobFlow-' + version + '-Demo.html',
    html('dashboard', true).replace(
      '</body>',
      () =>
        '<template id="licenses">' +
        read(out + 'NOTICES.txt')
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;') +
        '</template></body>',
    ),
  );
  website();
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

function zipFolder(dir) {
  const members = Object.create(null);
  for (const name of fs.readdirSync(dir, { recursive: true }).sort()) {
    if (fs.statSync(dir + '/' + name).isFile())
      members[name.replaceAll('\\', '/')] = fs.readFileSync(dir + '/' + name);
  }
  return zipSync(members, { level: 8, mtime: new Date('2024-01-01T00:00:00') });
}
function website() {
  const React = require('react');
  const icons = require('lucide-react');
  const { renderToStaticMarkup } = require('react-dom/server');
  function fill(source) {
    return source
      .replaceAll('__VERSION__', version)
      .replace(/\{\{(\w+)\}\}/g, (_, name) =>
        renderToStaticMarkup(React.createElement(icons[name], { 'aria-hidden': true })),
      );
  }
  const web = 'dist/site/';
  fs.rmSync(web, { recursive: true, force: true });
  fs.mkdirSync(web + 'demo', { recursive: true });
  fs.writeFileSync(web + 'index.html', fill(read('web/index.html')));
  const js = esbuild.buildSync({
    stdin: { contents: fill(read('web/site.js')), resolveDir: require('node:path').resolve('web') },
    bundle: true,
    minify: true,
    write: false,
    target: 'es2022',
  });
  fs.writeFileSync(web + 'site.js', js.outputFiles[0].contents);
  for (const name of ['flight.svg', 'site.css', 'robots.txt', 'sitemap.xml']) fs.copyFileSync('web/' + name, web + name);
  fs.copyFileSync(out + 'icons/128.png', web + 'icon.png');
  fs.copyFileSync(out + 'inter.woff2', web + 'inter.woff2');
  fs.copyFileSync(out + 'NOTICES.txt', web + 'NOTICES.txt');
  fs.writeFileSync(web + 'demo/index.html', html('dashboard').replace('· LKNZMZD', '· Demo'));
  fs.writeFileSync(web + 'demo/dashboard.js', build('dashboard', true, true));
  fs.writeFileSync(web + 'demo/ui.css', read('src/ui.css').replace('inter.woff2', '../inter.woff2'));

  // Copy before adding downloads. The extension must never include its own ZIP.
  fs.cpSync(web, out + 'site', { recursive: true });
  fs.cpSync('vendor/pdf', web + 'pdf', { recursive: true });
  fs.copyFileSync('web/_headers', web + '_headers');
  fs.writeFileSync(
    web + '404.html',
    '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Page not found · JobFlow</title><link rel="stylesheet" href="/site.css"><main class="shell guide"><h2>Page not found</h2><p>That JobFlow link may have changed.</p><a class="btn primary" href="/">Return to JobFlow</a></main></html>',
  );
  fs.mkdirSync(web + 'downloads');
  fs.writeFileSync(web + 'downloads/JobFlow-' + version + '-Chrome.zip', zipFolder(out));
  fs.writeFileSync('dist/JobFlow-' + version + '-Cloudflare.zip', zipFolder(web));
  console.log('JobFlow ' + version + ' | Website button: ' + (site || 'bundled site'));
}
