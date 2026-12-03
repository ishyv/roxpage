// Run against a local RoxPage server with no production credentials:
// node scripts/form-in-light-smoke.mjs [http://127.0.0.1:4188]
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = new URL(process.argv[2] || 'http://127.0.0.1:4188');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname), 'Local only');
const browser = await chromium.launch({ channel: 'msedge' });
const dimensions = [[360, 800], [390, 844], [1440, 1000]];

async function open(width, height, { reducedMotion = 'reduce', js = true, live = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height }, reducedMotion, javaScriptEnabled: js, serviceWorkers: 'block'
  });
  await ctx.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== base.origin) return route.abort();
    if (url.pathname === '/api/youtube/latest') {
      return route.fulfill({ json: { videoId: null, error: true } });
    }
    if (url.pathname === '/api/twitch/status') {
      return route.fulfill({ json: { isLive: live, channel: 'roxxannexp', title: 'Fixture stream' } });
    }
    return route.continue();
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  const res = await page.goto(base.href);
  assert.equal(res.status(), 200);
  return { ctx, page, failures };
}

try {
  for (const [width, height] of dimensions) {
    for (const js of [false, true]) {
      const { ctx, page, failures } = await open(width, height, { js });
      const hero = page.locator('#hero');
      const name = await hero.getByRole('heading', { level: 1 }).boundingBox();
      const watch = hero.locator('a[href="https://www.twitch.tv/roxxannexp"]').first();
      const watchBox = await watch.boundingBox();
      assert.ok(name?.y >= 0 && name.y + name.height <= height, 'Rox visible above fold');
      assert.ok(watchBox?.y >= 0 && watchBox.y + watchBox.height <= height, 'Watch visible above fold');
      assert.ok(await hero.locator('img').first().evaluate(i => i.decode().then(() => i.naturalWidth > 0)), 'Portrait loads');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'No horizontal overflow');
      for (const id of ['about', 'lore', 'schedule', 'gallery', 'links']) {
        assert.ok(await page.locator('#'+id).count(), 'Existing section: '+id);
      }
      assert.ok(await hero.locator('a[href="#lore"]').count(), 'Lore still linked');
      assert.ok(await hero.locator('a[href*="discord.com"]').count(), 'Discord still linked');
      assert.ok(await hero.locator('a[href*="youtube.com"]').count(), 'YouTube still linked');
      if (js) {
        const button = hero.getByRole('button', { name: /next portrait/i });
        const first = await hero.locator('img').first().getAttribute('src');
        await button.focus();
        await page.keyboard.press('Enter');
        assert.notEqual(await hero.locator('img').first().getAttribute('src'), first, 'Keyboard advances portrait');
        assert.equal(await button.evaluate(b => document.activeElement === b), true, 'Portrait button keeps focus');
      }
      assert.deepEqual(failures, [], 'No unhandled page exceptions');
      await ctx.close();
      console.log(`PASS ${width}x${height} ${js ? 'keyboard/reduced motion' : 'no-JS'}`);
    }
  }
  for (const [width, height, axis] of [[390, 844, 'y'], [1440, 1000, 'x']]) {
    const { ctx, page } = await open(width, height, { reducedMotion: 'no-preference' });
    const mount = page.locator('#hero .mount');
    const sample = () => mount.evaluate(el => ({
      transform: getComputedStyle(el, '::before').transform,
      width: el.getBoundingClientRect().width
    }));
    const start = await sample();
    assert.equal(await page.locator('.tool-rack-container').count(), 0, 'No tool rack on the opening');
    await page.evaluate(() => scrollTo(0, document.querySelector('#hero').offsetHeight + 100));
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const end = await sample();
    assert.equal(start.width, end.width, 'Frame geometry is stable during reveal');
    assert.notEqual(start.transform, end.transform, 'The paper edge moves with scroll');
    const moved = end.transform.match(/^matrix\(([^)]+)\)$/)?.[1].split(',').map(Number);
    assert.ok(moved && (axis === 'x' ? moved[4] < 0 && moved[5] === 0 : moved[5] < 0 && moved[4] === 0), 'Reveal axis');
    if (width > 1100) await page.locator('.tool-rack-container').waitFor({ state:'visible' });
    await ctx.close();
    console.log('PASS ' + width + ' paper edge movement');
  }
  const { ctx, page, failures } = await open(390, 844, { live: true });
  const hero = page.locator('#hero');
  await hero.getByText(/live now|^live$/i).first().waitFor({ state: 'visible' });
  assert.ok(await hero.locator('a[href*="twitch.tv/roxxannexp"]').count(), 'Watch works in live state');
  assert.deepEqual(failures, [], 'No unhandled live-state page exceptions');
  await ctx.close();
  console.log('PASS live Twitch fixture');
} finally {
  await browser.close();
}
