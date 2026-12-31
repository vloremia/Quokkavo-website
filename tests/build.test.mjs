import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('Both store badges are live by default and respect explicit overrides', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'quokkavo-build-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  for (const path of ['build.mjs', 'src', 'assets']) cpSync(path, join(cwd, path), { recursive: true });
  const read = (file) => readFileSync(join(cwd, 'dist', file), 'utf8');
  const build = (apple, google) => spawnSync(process.execPath, ['build.mjs'], {
    cwd,
    env: { ...process.env, SITE_URL: 'https://example.org/app/', APP_STORE_URL: apple, GOOGLE_PLAY_URL: google }
  });
  const ios = 'https://apps.apple.com/app/id6850140590';
  const android = 'https://play.google.com/store/apps/details?id=com.cebuano.quokkavo';
  const defaults = build();
  assert.equal(defaults.status, 0, defaults.stderr.toString());
  const homepage = read('index.html');
  for (const url of ['https://apps.apple.com/app/quokkavo/id6850140590', android]) {
    assert.equal(homepage.split('href="' + url + '"').length - 1, 2);
  }
  assert.ok(!homepage.includes('Coming soon'));
  for (const [apple, google, pending] of [
    ['', '', 'iPhone, iPad and Android'],
    [ios, '', 'Android'],
    ['', android, 'iPhone and iPad'],
    [ios, android, '']
  ]) {
    const result = build(apple, google);
    assert.equal(result.status, 0, result.stderr.toString());
    const html = read('index.html');
    assert.equal(html.includes(ios), !!apple);
    assert.equal(html.includes(android), !!google);
    assert.equal(html.includes('Coming soon to ' + pending), !!pending);
    for (const file of ['index.html', 'privacy.html', 'support.html']) {
      const page = read(file);
      assert.match(page, /<footer\b[^>]*>[^]*?<small>© \d{4} El Progreso De Cebuano Pty Ltd<\/small>/);
      const path = file === 'index.html' ? '' : file;
      assert.ok(page.includes('rel="canonical" href="https://example.org/app/' + path + '"'));
      assert.ok(page.includes('https://example.org/app/assets/social.jpg'));
      assert.ok(!page.includes('{{'));
    }
  }
  assert.notEqual(build('https://appstoreconnect.apple.com/apps/6850140590').status, 0);
  assert.notEqual(build('', 'https://play.google.com/console').status, 0);
});
