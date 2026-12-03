import assert from 'node:assert/strict';
import { chromium } from 'playwright';

// Compare two already-built local previews; never use a public URL or credentials.
const urls = [process.argv[2] ?? 'http://127.0.0.1:4195', process.argv[3] ?? 'http://127.0.0.1:4194'].map(x => new URL(x));
for (const url of urls) assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname));
const browser = await chromium.launch({ channel: 'msedge' });
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const run = [[], []];

async function measure(base) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, deviceScaleFactor: 2, hasTouch: true,
    reducedMotion: 'reduce', serviceWorkers: 'block'
  });
  try {
    await context.route('**/*', (r) => {
      const url = new URL(r.request().url());
      if (url.origin !== base.origin) return r.abort();
      if (url.pathname === '/api/twitch/status') return r.fulfill({ json: { isLive: false, channel: 'roxxannexp' } });
      if (url.pathname === '/api/youtube/latest') return r.fulfill({ json: { videoId: null } });
      return r.continue();
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const devtools = await context.newCDPSession(page);
    await devtools.send('Network.enable');
    await devtools.send('Network.setCacheDisabled', { cacheDisabled: true });
    await devtools.send('Network.emulateNetworkConditions', {
      offline: false, latency: 120, downloadThroughput: 200000, uploadThroughput: 92000, connectionType: 'cellular3g'
    });
    await devtools.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.addInitScript(() => {
      window.bench = { lcp: 0, cls: 0, target: '' };
      new PerformanceObserver((list) => {
        const last = list.getEntries().at(-1);
                if (last) {
          window.bench.lcp = Math.round(last.startTime);
          window.bench.target = last.url ? new URL(last.url).pathname : last.element?.tagName ?? '';
        }
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.bench.cls += entry.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    assert.equal((await page.goto(base.href, { waitUntil: 'load' })).status(), 200);
    await page.getByRole('heading', { name: 'Rox', exact: true, level: 1 }).waitFor();
    await page.waitForFunction(() => window.bench?.lcp > 0);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    assert.deepEqual(errors, []);
    return await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource');
      const navigation = performance.getEntriesByType('navigation')[0];
      return {
        ttfb: Math.round(navigation.responseStart), lcp: window.bench.lcp,
        cls: Number(window.bench.cls.toFixed(3)), target: window.bench.target,
        imageBytes: resources.filter(r => /\.(avif|png|webp|jpe?g)(\?|$)/i.test(r.name))
          .reduce((sum, r) => sum + r.transferSize, 0)
      };
    });
  } finally { await context.close(); }
}

try {
  await Promise.all(urls.map(url => fetch(url.href).then(r => assert.equal(r.status, 200))));
  for (let i = 0; i < 3; i++) {
    for (const group of i % 2 ? [1, 0] : [0, 1]) run[group].push(await measure(urls[group]));
  }
  const summaries = run.map(samples => Object.fromEntries(Object.keys(samples[0]).filter(k => typeof samples[0][k] === 'number').map(k => [k, median(samples.map(x => x[k]))])));
  console.log(JSON.stringify({ scenario:'cold browser cache, warmed local SSR, 390px, 120ms, 1.6Mbps, CPU 4x', baseline: summaries[0], candidate: summaries[1], samples:run }, null, 2));
} finally { await browser.close(); }
