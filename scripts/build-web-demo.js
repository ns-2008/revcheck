/**
 * Builds the public web demo into dist/, ready for GitHub Pages:
 *   node scripts/build-web-demo.js
 * The same app runs on phones, tablets and laptops; its layout adapts by itself.
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const URL = 'https://ns-2008.github.io/revcheck/';
const about = 'Car stopped in traffic? Strange warning light? RevCheck helps you work out what is going on. This is a prototype and some features are not functional yet, but you can try it in your browser.';

execSync('npx expo export --platform web --output-dir dist', {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, REVCHECK_WEB_DEMO: '1' },
});

const meta = `<meta name="description" content="${about}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="RevCheck: know your machine" />
    <meta property="og:description" content="${about}" />
    <meta property="og:url" content="${URL}" />
    <meta property="og:image" content="${URL}social-card.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="theme-color" content="#000000" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="RevCheck" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black" />
    <link rel="manifest" href="/revcheck/manifest.json" />
    <link rel="apple-touch-icon" href="/revcheck/icon-192.png" />`;
// Lets phones add it to the Home Screen, where it opens full screen like an app.
const manifest = {
  name: 'RevCheck',
  short_name: 'RevCheck',
  description: about,
  start_url: '/revcheck/',
  scope: '/revcheck/',
  display: 'standalone',
  background_color: '#000000',
  theme_color: '#000000',
  icons: [192, 512].map((n) => ({ src: `/revcheck/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })),
};
const index = path.join(dist, 'index.html');
const html = fs.readFileSync(index, 'utf8').replace('</title>', `</title>\n    ${meta}`);
if (!html.includes(meta)) throw new Error('index.html has no <title> to add to');
fs.writeFileSync(index, html);
// GitHub Pages serves 404.html for addresses like /revcheck/diagnose, so reloading a screen works.
fs.writeFileSync(path.join(dist, '404.html'), html);
fs.writeFileSync(path.join(dist, 'manifest.json'), JSON.stringify(manifest));
for (const file of ['social-card.png', 'icon-192.png', 'icon-512.png']) {
  fs.copyFileSync(path.join(root, 'tools/web-demo', file), path.join(dist, file));
}
// Without this, GitHub Pages leaves out folders that start with an underscore.
fs.writeFileSync(path.join(dist, '.nojekyll'), '');
console.log('Web demo ready in dist/');
