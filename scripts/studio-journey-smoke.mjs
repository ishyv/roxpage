import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4215/');
assert.ok(['127.0.0.1', 'localhost'].includes(base.hostname));

const shotsDir = process.env.ROX_SHOTS;
if (shotsDir) await mkdir(shotsDir, { recursive: true });

const browser = await chromium.launch({ channel: 'msedge' });

async function inspectInteractive(width, height) {
	const recordVideo =
		shotsDir && process.env.ROX_VIDEO === '1' && width === 1440
			? { dir: shotsDir, size: { width: 1440, height: 900 } }
			: undefined;

	const ctx = await browser.newContext({
		viewport: { width, height },
		reducedMotion: 'no-preference',
		serviceWorkers: 'block',
		hasTouch: width < 500,
		recordVideo
	});

	await ctx.route('**/*', (r) => {
		const u = new URL(r.request().url());
		return u.origin === base.origin ? r.continue() : r.abort();
	});

	const page = await ctx.newPage();
	page.setDefaultTimeout(9000);
	const errors = [];
	page.on('pageerror', (e) => errors.push(e.message));

	try {
		const res = await page.goto(base.href);
		assert.equal(res?.status(), 200);
		await page.evaluate(() => document.fonts.ready);

		const leadImg = page.locator('[data-opening-art] img').last();
		await leadImg.evaluate((el) => el.decode());

		// 1. First fold ergonomics & zero horizontal overflow
		assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		const watchBox = await page.getByRole('link', { name: 'Watch Rox' }).boundingBox();
		assert.ok(watchBox && watchBox.y + watchBox.height < height);
		const leadBox = await leadImg.boundingBox();
		assert.ok(leadBox && leadBox.y < height * 0.72 && leadBox.height > height * 0.38);

		if (shotsDir) {
			await page.waitForTimeout(950);
			await page.screenshot({ path: join(shotsDir, `v2-01-opening-${width}.png`) });
		}

		// 2. Scroll smoothly into Act II: Blade Spread & Twilight Counter-Slash
		await page.locator('#studies').scrollIntoViewIfNeeded();
		await page.waitForTimeout(300);
		await page.locator('#studies img').first().evaluate((el) => el.decode());
		assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		if (shotsDir) {
			await page.screenshot({ path: join(shotsDir, `v2-02-anchor-${width}.png`) });
			await page.locator('.twilight-spread').scrollIntoViewIfNeeded();
			await page.waitForTimeout(260);
			await page.screenshot({ path: join(shotsDir, `v2-02b-twilight-${width}.png`) });
		}

		// 3. Act III: In-situ vertical comic strip readability check
		await page.locator('#comic-strip').scrollIntoViewIfNeeded();
		await page.waitForTimeout(320);
		const comicImg = page.locator('[data-comic-strip] img');
		await comicImg.evaluate((el) => el.decode());
		const comicBox = await comicImg.boundingBox();
		assert.ok(comicBox, 'Comic strip image should be visible');
		assert.ok(
			comicBox.width >= (width < 500 ? 310 : 450),
			`Expected readable comic width, got ${comicBox.width}`
		);
		assert.ok(
			comicBox.height > comicBox.width * 1.8,
			'Expected vertical comic strip proportions to be preserved'
		);
		if (shotsDir) {
			await page.screenshot({ path: join(shotsDir, `v2-03-comic-${width}.png`) });
		}

		// 4. Act IV: 9:16 Backlit Process Darkroom
		await page.locator('#process-desk').scrollIntoViewIfNeeded();
		await page.waitForTimeout(260);
		assert.equal(
			await page.locator('#process-desk').getByRole('link', { name: /Watch the speedpaint/ }).getAttribute('href'),
			'https://www.youtube.com/shorts/b7XiIjwA2pU'
		);
		if (shotsDir) {
			await page.screenshot({ path: join(shotsDir, `v2-04-process-${width}.png`) });
		}

		// 5. Act V: Unboxed Salon Wall (#works)
		await page.locator('#works').scrollIntoViewIfNeeded();
		await page.waitForTimeout(260);
		if (shotsDir) {
			await page.screenshot({ path: join(shotsDir, `v2-05-salon-${width}.png`) });
		}

		// 6. Drill into Darkroom Inspection Plate (/work/lunch-study), test Save & Sequential Next stepping
		await page.locator('#works .print').filter({ hasText: 'Lunch study' }).click();
		await page.waitForURL('**/work/lunch-study');
		await page.getByRole('heading', { name: 'Lunch study' }).waitFor();
		await page.locator('.plate img').evaluate((el) => el.decode());
		assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

		await page.getByRole('button', { name: 'Save on this device' }).click();
		assert.equal(
			await page.getByRole('button', { name: 'Saved on this device' }).getAttribute('aria-pressed'),
			'true'
		);
		await page.evaluate(() => window.scrollTo(0, 0));
		await page.waitForTimeout(80);
		if (shotsDir) {
			await page.screenshot({ path: join(shotsDir, `v2-06-plate-${width}.png`) });
		}

		// Step to next piece via plate stepper
		await page.getByRole('navigation', { name: 'Adjacent pieces' }).getByRole('link', { name: /Next/ }).click();
		await page.waitForURL('**/work/roxxanne-sheet');
		await page.getByRole('heading', { name: 'Roxxanne character sheet' }).waitFor();
		await page.locator('.plate img').evaluate((el) => el.decode());

		// 7. Verify unified public routes
		for (const route of ['/schedule', '/lore', '/links', '/gallery']) {
			const r = await page.goto(new URL(route, base).href);
			assert.equal(r?.status(), 200);
			await page.waitForTimeout(200);
			assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
			if (shotsDir && width === 1440 && route === '/links') {
				await page.screenshot({ path: join(shotsDir, `journey-07-links-${width}.png`) });
			}
			if (shotsDir && width === 1440 && route === '/lore') {
				await page.screenshot({ path: join(shotsDir, `journey-08-lore-${width}.png`) });
			}
		}

		assert.deepEqual(errors, []);
		console.log(`${width}x${height}: full visitor journey, comic well, plate stepper, and unified public routes passed`);
	} finally {
		const video = page.video();
		await ctx.close();
		if (video && shotsDir) {
			const videoPath = await video.path();
			console.log(`Recorded desktop journey video: ${videoPath}`);
		}
	}
}

async function inspectNoJsReducedMotion() {
	const ctx = await browser.newContext({
		viewport: { width: 360, height: 800 },
		reducedMotion: 'reduce',
		javaScriptEnabled: false
	});
	await ctx.route('**/*', (r) =>
		new URL(r.request().url()).origin === base.origin ? r.continue() : r.abort()
	);
	const page = await ctx.newPage();
	page.setDefaultTimeout(9000);

	try {
		assert.equal((await page.goto(base.href))?.status(), 200);
		assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
		assert.ok(await page.locator('[data-comic-strip] img').isVisible());
		await page.getByRole('link', { name: 'Open full-size comic' }).waitFor();
		await page.getByRole('navigation', { name: 'Type of work' }).getByRole('link', { name: 'Comics' }).click();
		await page.waitForURL('**/?type=comics#works');
		assert.equal(await page.locator('#works .print').count(), 1);
		assert.equal(await page.getByRole('button', { name: /save/i }).count(), 0);
		console.log('360x800 no-JS + reduced-motion: passed');
	} finally {
		await ctx.close();
	}
}

try {
	await inspectInteractive(1440, 970);
	await inspectInteractive(390, 844);
	await inspectNoJsReducedMotion();
} finally {
	await browser.close();
}
