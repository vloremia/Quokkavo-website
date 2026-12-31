import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const read = (name) => readFileSync('src/' + name, 'utf8');
const layout = read('layout.html');
const pages = {
  index: [
    'Quokkavo | Free Offline Vocabulary Practice',
    'Learn French, Spanish, German or Japanese four words at a time. Try a free four-question lesson. Practice offline in the app with no ads or sign-in.',
  ],
  support: [
    'Quokkavo Support',
    'Get help with lessons, languages, XP, streaks and progress in Quokkavo. Contact Tudlo Innovation Solutions Inc.',
  ],
  privacy: [
    'Quokkavo Privacy Policy',
    'Learn how Quokkavo saves vocabulary practice on your device, how to delete progress and how to contact us about privacy.',
  ],
};

function httpsUrl(key, fallback) {
  const value = process.env[key] ?? fallback;
  if (!value) return null;
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.port) {
    throw new Error(key + ' must be a public HTTPS URL');
  }
  return url;
}

const site = httpsUrl('SITE_URL');
if (site && (site.search || site.hash || !site.pathname.endsWith('/'))) {
  throw new Error('SITE_URL must be a directory URL ending in /');
}
const apple = httpsUrl('APP_STORE_URL', 'https://apps.apple.com/app/quokkavo/id6850140590');
const google = httpsUrl('GOOGLE_PLAY_URL', 'https://play.google.com/store/apps/details?id=com.cebuano.quokkavo');
if (apple && (apple.hostname !== 'apps.apple.com' || !/\/id6850140590\/?$/.test(apple.pathname))) {
  throw new Error('Use the public App Store URL for Quokkavo');
}
if (
  google &&
  (google.hostname !== 'play.google.com' ||
    google.pathname !== '/store/apps/details' ||
    google.searchParams.get('id') !== 'com.cebuano.quokkavo')
) {
  throw new Error('Use the public Google Play URL for Quokkavo');
}

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const badge = (url, image, alt) =>
  '<a href="' + escape(url.href) + '"><img src="assets/' + image + '" alt="' + alt + '"></a>';
const stores = [
  apple && badge(apple, 'app-store.svg', 'Download on the App Store'),
  google && badge(google, 'google-play.png', 'Get it on Google Play'),
]
  .filter(Boolean)
  .join('');
const waiting =
  !apple && !google ? 'iPhone, iPad and Android' : !apple ? 'iPhone and iPad' : !google ? 'Android' : '';
const availability =
  (stores ? '<div class="badges">' + stores + '</div>' : '') +
  (waiting
    ? '<p class="soon"><svg aria-hidden="true"><use href="#mobile"/></svg>Coming soon to ' +
      waiting +
      '</p>'
    : '');

mkdirSync('dist', { recursive: true });
cpSync('assets', 'dist/assets', { recursive: true });
for (const file of ['styles.css', 'site.js', 'lesson.js']) cpSync('src/' + file, 'dist/' + file);
for (const [page, [title, description]] of Object.entries(pages)) {
  const path = page === 'index' ? '' : page + '.html';
  const canonical = site ? escape(new URL(path, site).href) : '';
  const tokens = {
    title,
    description,
    availability,
    canonical: site
      ? '<link rel="canonical" href="' +
        canonical +
        '">\n  <meta property="og:url" content="' +
        canonical +
        '">'
      : '',
    preview: site ? escape(new URL('assets/social.jpg', site).href) : 'assets/social.jpg',
    home: page === 'index' ? '' : './',
    script: page === 'index' ? '<script defer src="lesson.js"></script>' : '',
  };
  const html = layout
    .replace('{{body}}', read(page + '.html'))
    .replace(/{{(\w+)}}/g, (_, key) => tokens[key]);
  writeFileSync('dist/' + page + '.html', html);
}
