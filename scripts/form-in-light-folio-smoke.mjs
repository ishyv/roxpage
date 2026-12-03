import { stringify } from 'devalue';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = new URL(process.argv[2] || 'http://127.0.0.1:4188');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname), 'Local only');
const browser = await chromium.launch({ channel: 'msedge' });
const capture = process.env.ROX_QA_CAPTURE === '1';

async function verify() {
  for (const width of [390, 1440]) {
    const context = await browser.newContext({ viewport: { width, height: 950 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    try {
      await context.route('**/*', (r) => new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort());
      for (const [path, title] of [['/lore', 'Lore'], ['/links', 'Links'], ['/schedule', 'Schedule']]) {
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        const hydrated = page.waitForRequest((r) => new URL(r.url()).pathname === '/api/atmosphere');
        assert.equal((await page.goto(new URL(path, base).href)).status(), 200);
        await hydrated;
        await page.getByRole('heading', { name: title, level: 1, exact: true }).waitFor();
        assert.equal(await page.getByRole('heading', { level: 1 }).count(), 1);
        assert.equal(await page.getByRole('link', { name: 'Back to home', exact: true }).getAttribute('href'), '/');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        if (path === '/lore') {
          const chapter = page.getByRole('tab', { name: /prologue/i });
          await chapter.and(page.locator('[style*="visibility: visible"]')).waitFor();
          await chapter.focus();
          await page.keyboard.press('Enter');
          await page.getByRole('tabpanel', { name: /prologue/i }).waitFor();
          await page.getByRole('button', { name: /edit prologue/i }).click();
          await page.getByRole('dialog', { name: 'Revise the Chapter' }).waitFor();
          await page.getByRole('button', { name: 'Close', exact: true }).click();
          await page.getByRole('dialog').waitFor({ state: 'hidden' });
        }
        if (path === '/links') {
          const list = page.getByRole('list', { name: 'Rox’s channels' });
          for (const [name, prefix] of [['Twitch', 'https://www.twitch.tv/'], ['YouTube', 'https://www.youtube.com/'], ['Discord', 'https://discord.com/invite/'], ['Ko-fi', 'https://ko-fi.com/'], ['Twitter', 'https://twitter.com/'], ['Bluesky', 'https://bsky.app/']]) {
            assert.ok((await list.getByRole('link', { name: new RegExp(name) }).getAttribute('href')).startsWith(prefix));
          }
        }
        if (path === '/schedule') {
          await page.getByText('No published week to show right now.').waitFor();
          assert.equal(await page.getByRole('button', { name: /add to calendar/i }).count(), 0);
          assert.equal(await page.getByRole('link', { name: /Check Rox/ }).getAttribute('href'), 'https://www.twitch.tv/roxxannexp');
        }
        assert.deepEqual(errors, []);
        if (capture) {
          await page.evaluate(() => scrollTo(0, 0));
          await page.screenshot({ path: 'docs/design/form-in-light-qa/Rox' + title + '-' + width + '.png' });
        }

        if (path === '/schedule') {
          const sample = (week) => ({
            schedule: {
              id: week || 'sample', status: 'published',
              weekStartISO: week === 'previous' ? '2026-11-23' : '2026-11-30',
              timezone: 'GMT+8', approxSpawnText: 'Evenings', updatedAtISO: '2026-11-29T14:00:00Z',
              days: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map((dayLabel, dow) => ({
                dayLabel, dow, slots: [dow === 0
                  ? {title: week === 'previous' ? 'Previous fixture stream' : 'Fixture drawing stream', time:'19:00', type:'art'}
                  : {title:'Off', type:'off'}]
              }))
            },
            categories: [{key:'art', name:'Art', color:'#6B9BD2', order:0}],
            prevWeek: week === 'previous' ? null : {id:'previous', weekStartISO:'2026-11-23'},
            nextWeek: week === 'previous' ? {id:'sample', weekStartISO:'2026-11-30'} : null
          });
          await page.route((u) => u.pathname === '/schedule/__data.json', async (r) => {
            const url = new URL(r.request().url());
            await r.fulfill({ json: { type:'data', nodes:[
              {type:'skip'}, {type:'data', data:JSON.parse(stringify(sample(url.searchParams.get('week')))), uses:{search_params:['week'],url:1}}
            ] } });
          });
          await page.evaluate(() => {
            const anchor = document.createElement('a');
            anchor.href = '/schedule?week=sample';
            anchor.textContent = 'Open schedule fixture';
            document.querySelector('#schedule-page').prepend(anchor);
          });
          await page.getByRole('link', {name:'Open schedule fixture'}).click();
          try { await page.getByText('Fixture drawing stream').waitFor({timeout: 8000}); } catch (error) { console.error(page.url(), errors, await page.locator('main').innerText()); throw error; }
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
          await page.getByRole('link', {name:'Open schedule fixture'}).evaluate(e => e.remove());
          const previous = page.getByRole('link', {name:/Previous week/});
          assert.equal(await previous.getAttribute('href'), '/schedule?week=previous');
          // Capture the exact file that the real export action hands to the browser.
          await page.evaluate(() => {
            const create = URL.createObjectURL.bind(URL);
            URL.createObjectURL = (blob) => {
              if (blob.type.startsWith('text/calendar')) window.calendarFixture = blob.text();
              return create(blob);
            };
            document.addEventListener('click', (event) => {
              const anchor = event.target instanceof HTMLAnchorElement ? event.target : null;
              if (anchor?.download.endsWith('.ics')) {
                window.calendarFilename = anchor.download;
                event.preventDefault();
              }
            }, true);
          });
          await page.getByRole('button', {name:/Add schedule to calendar/}).click();
          await page.waitForFunction(() => window.calendarFilename && window.calendarFixture, null, {timeout: 5000});
          assert.match(await page.evaluate(() => window.calendarFilename), /\.ics$/);
          const ics = await page.evaluate(() => window.calendarFixture);
          assert.match(ics, /SUMMARY:Fixture drawing stream/);
          assert.match(ics, /DTSTART:20261130T110000Z/);
          assert.ok(ics.includes('URL:https://roxxannexp.com/schedule'));
          assert.ok(ics.includes('UID:2026-11-30-d0-s0@rox.hyvnt.dev'));
          await page.evaluate(() => scrollTo(0, 0));
          if (capture) await page.screenshot({path:'docs/design/form-in-light-qa/RoxScheduleFilled-'+width+'.png', fullPage:true});
          await previous.click();
          await page.getByText('Previous fixture stream').waitFor();
          assert.deepEqual(errors, []);
        }
        console.log('PASS ' + path + ' at ' + width + 'px');
        await page.close();
      }
    } finally { await context.close(); }
  }
}

try { await verify(); } finally { await browser.close(); }
