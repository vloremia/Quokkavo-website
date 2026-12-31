import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { chromium, webkit } from 'playwright';
import { preview } from '../server.mjs';

let server, browser, origin;
before(async () => {
  browser = await (process.env.BROWSER === 'webkit' ? webkit : chromium).launch();
  server = preview().listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  await browser?.close();
  server?.close();
});

const solutions = ['Thank you', 'Hello', 'Goodbye', 'Good evening'];
const words = ['merci', 'bonjour', 'au revoir', 'bonsoir'];
const languages = { fr: 'Bonjour', es: 'Hola', de: 'Hallo', ja: 'こんにちは' };

async function round(page, selections) {
  const next = page.locator('#next');
  const buttons = page.locator('#choices button');
  let score = 0;
  for (const [i, selected] of selections.entries()) {
    assert.equal(await page.locator('#question em').textContent(), words[i]);
    assert.equal(await page.locator('#step').textContent(), i + 1 + ' / 4');
    assert.deepEqual((await buttons.allTextContents()).sort(), [...solutions].sort());
    assert.equal(await next.isVisible(), false);
    const choice = buttons.filter({ hasText: solutions[selected] });
    if (i % 2 === 0) await choice.click();
    else await choice.press('Enter');
    assert.equal(await page.locator('.answers button:disabled').count(), 4);
    assert.equal(await page.locator('.answers .right').textContent(), solutions[i]);
    assert.equal(await page.locator('.answers .wrong').count(), Number(selected !== i));
    assert.match(await page.locator('#feedback').textContent(), new RegExp(solutions[i]));
    assert.equal(await next.textContent(), i === 3 ? 'See results' : 'Next');
    assert.equal(await next.evaluate((el) => document.activeElement === el), true);
    await next.press('Enter');
    if (selected === i) score++;
  }
  assert.match(await page.locator('#question').textContent(), new RegExp('^' + score + ' out of 4'));
  assert.match(
    await page.locator('#feedback').textContent(),
    new RegExp('^' + (score === 4 ? 25 : score * 5) + ' XP'),
  );
  assert.equal(await page.locator('.review .success').count(), score);
  assert.equal(await page.locator('.review .correction').count(), 4 - score);
  assert.equal(await next.textContent(), 'Try again');
  await next.click();
  assert.equal(await page.locator('.meter .active').count(), 1);
  assert.equal(await page.locator('.meter .right, .meter .wrong').count(), 0);
  assert.equal(await page.locator('#feedback').textContent(), '');
}

for (const width of [360, 600, 768, 1440]) {
  test('Navigation, languages and scoring at ' + width + 'px', async (t) => {
    const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: 'reduce' });
    t.after(() => page.close());
    page.setDefaultTimeout(4500);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (req) => {
      if (!req.url().startsWith(origin)) errors.push(req.url());
    });
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.url());
    });
    const menu = page.locator('.menu');
    async function visit(path) {
      const response = await page.goto(origin + path);
      assert.equal(response.status(), 200);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          [...document.images].map((img) => {
            img.loading = 'eager';
            return img.decode();
          }),
        );
      });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.equal(await menu.isVisible(), width <= 760);
      assert.ok(
        (await page.locator('footer a[href^="mailto:"]').getAttribute('href')).includes(
          'support@realboss.ai',
        ),
      );
      for (const href of await page.locator('a').evaluateAll((links) => links.map((link) => link.href))) {
        const url = new URL(href);
        if (url.protocol === 'mailto:') continue;
        if (url.origin !== origin) {
          assert.ok(['apps.apple.com', 'play.google.com'].includes(url.hostname));
          continue;
        }
        assert.ok(['/', '/support.html', '/privacy.html'].includes(url.pathname));
        if (url.hash && url.pathname === path) assert.equal(await page.locator(url.hash).count(), 1);
      }
    }

    await visit('/');
    for (const link of await page.locator('.badges a').all()) {
      const target = await link.boundingBox();
      assert.ok(target.height >= 44, 'Store links need a full-height tap area');
      const distortion = await link.locator('img').evaluate((img) => {
        const { width, height } = img.getBoundingClientRect();
        return Math.abs(width - height * img.naturalWidth / img.naturalHeight);
      });
      assert.ok(distortion < 1, 'Store badges must retain their original proportions');
    }
    if (width <= 760) {
      await menu.click();
      assert.ok(await page.locator('#links').isVisible());
      await page.keyboard.press('Escape');
      assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    }
    async function navigate(name) {
      if (width <= 760) await menu.click();
      await page.locator('#links').getByText(name, { exact: true }).click();
      if (width <= 760) assert.equal(await menu.getAttribute('aria-expanded'), 'false');
    }
    await navigate('Languages');
    assert.ok(page.url().endsWith('#languages'));
    for (const [code, word] of Object.entries(languages)) {
      await page.locator('[data-lang="' + code + '"]').click();
      assert.equal(await page.locator('.translation strong').textContent(), word);
      assert.equal(await page.locator('[aria-pressed=true]').count(), 1);
    }
    await navigate('How it works');
    assert.ok(page.url().endsWith('#how'));
    for (const item of await page.locator('summary').all()) await item.click();
    assert.equal(await page.locator('details[open]').count(), 4);
    await page.locator('.intro .primary').click();
    await page.waitForFunction(() => document.activeElement.id === 'question');
    for (let i = 0; i < 4; i++) await round(page, [i, i, i, i]);
    await round(page, [0, 1, 2, 3]);
    await round(page, [1, 2, 3, 0]);
    await round(page, [0, 1, 3, 2]);
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    await navigate('Support');
    assert.equal(page.url(), origin + '/support.html');
    await visit('/support.html');
    await page.locator('footer a[href="privacy.html"]').click();
    assert.equal(page.url(), origin + '/privacy.html');
    await visit('/privacy.html');
    await navigate('Try a lesson');
    await page.waitForURL(origin + '/#lesson');
    await page.waitForFunction(() => document.activeElement.id === 'question');
    await page.locator('footer .brand').click();
    assert.equal(page.url(), origin + '/');
    assert.deepEqual(errors, []);
  });
}
