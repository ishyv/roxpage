import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = new URL(process.argv[2] || 'http://127.0.0.1:4193');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname));
const b = await chromium.launch({ channel: 'msedge' });
try {
  for (const width of [390, 1440]) {
    const ctx = await b.newContext({ viewport: { width, height: 950 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    let twitchRequests = 0;
    let youtubeRequests = 0;
    const videoId = 'ZjKWvWrwVH4';
    await ctx.route('**/*', route => {
      const u = new URL(route.request().url());
      if (u.hostname === 'player.twitch.tv') { twitchRequests++; return route.fulfill({ contentType: 'text/html', body: '<p>Local Twitch fixture</p>' }); }
      if (u.hostname === 'www.youtube-nocookie.com') { youtubeRequests++; return route.fulfill({ contentType: 'text/html', body: '<p>Local YouTube fixture</p>' }); }
      if (u.origin !== base.origin) return route.abort();
      if (u.pathname === '/api/twitch/status') return route.fulfill({ json: { isLive: true, channel: 'roxxannexp', title: 'Local stream fixture' } });
      if (u.pathname === '/api/youtube/latest') return route.fulfill({ json: {
        videoId, title: 'Local upload fixture', thumbnail: new URL('/rox_page_assets/portrait_1.webp', base).href
      } });
      return route.continue();
    });
    const p = await ctx.newPage();
    p.setDefaultTimeout(9000);
    const errors=[];
    p.on('pageerror', e => errors.push(e.message));
    assert.equal((await p.goto(base.href)).status(), 200);
    const hero = p.locator('#hero');
    await hero.getByText('Live now', { exact: true }).waitFor();
    if (width < 400) {
      const watch = hero.getByRole('link', { name: 'Watch on Twitch', exact: true });
      await watch.waitFor();
      assert.equal(await watch.getAttribute('href'), 'https://www.twitch.tv/roxxannexp');
      assert.equal(twitchRequests, 0);
    } else {
      const frame = hero.locator('iframe');
      await frame.waitFor();
      const bounds = await frame.boundingBox();
      assert.ok(bounds.width >= 400 && bounds.height >= 300);
      const src = new URL(await frame.getAttribute('src'));
      assert.ok(src.searchParams.getAll('parent').includes(base.hostname));
      assert.equal(src.searchParams.get('autoplay'), 'false');
    }
    assert.equal((await p.goto(new URL('/links', base).href)).status(), 200);
    const external = p.getByRole('link', { name: 'Watch: Local upload fixture', exact: true });
    await external.waitFor();
    assert.equal(await external.getAttribute('href'), 'https://www.youtube.com/watch?v=' + videoId);
    const play = p.getByRole('button', { name: 'Play video', exact: true });
    await play.focus();
    assert.equal(await play.evaluate(el => Boolean(el.closest('a'))), false);
    assert.equal(youtubeRequests, 0);
    await play.press('Enter');
    const video = p.locator('iframe.yt-iframe');
    await video.waitFor();
    const room = await video.boundingBox();
    assert.ok(room.width >= 200 && room.height >= 200, JSON.stringify(room));
    assert.match(await video.getAttribute('src'), /youtube-nocookie\.com\/embed\/ZjKWvWrwVH4/);
    assert.deepEqual(errors, []);
    console.log('PASS embed sizing, click-to-load and direct links at ' + width + 'px');
    await ctx.close();
  }
} finally { await b.close(); }
