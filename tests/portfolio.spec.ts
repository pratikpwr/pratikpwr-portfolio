import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const sections = ['about', 'journey', 'rides', 'craft', 'work', 'nirmo', 'contact'];
// Read from the trip files, so publishing a story does not break the tests.
const stories = readdirSync('src/content/trips').map((file) => {
  const text = readFileSync(`src/content/trips/${file}`, 'utf8');
  return {
    slug: file.replace(/\.md$/, ''),
    title: /^title:\s*['"]?(.*?)['"]?\s*$/m.exec(text)![1],
    draft: /^draft:\s*true\s*$/m.test(text),
  };
});
const PAPER = 'rgb(236, 234, 226)';
const NIGHT = 'rgb(11, 12, 11)';

/** Opens a page and waits until the camera flight has started. */
async function open(page: Page, path = '/') {
  await page.goto(path);
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
}

async function openMenu(page: Page) {
  await page.getByRole('button', { name: 'Menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu).toBeVisible();
  // Wait for the reveal and the rising links to finish.
  await menu.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  return menu;
}

const paperColour = (page: Page) =>
  page.evaluate(() => document.documentElement.style.getPropertyValue('--paper'));

/** Position and size of what the road canvas holds right now. */
const roadInk = (page: Page) =>
  page.locator('canvas[data-road]').evaluate((canvas: HTMLCanvasElement) => {
    const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
    let pixels = 0;
    let position = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (!data[i]) continue;
      pixels += 1;
      position += i;
    }
    return { pixels, position };
  });

async function expectNoOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

async function expectHeroTextBelowName(page: Page) {
  const name = (await page.locator('#top h1').boundingBox())!;
  const foot = (await page.locator('#top .foot').boundingBox())!;
  expect(foot.y).toBeGreaterThanOrEqual(name.y + name.height);
}

/** Words and controls of a scene that are not fully on the screen. */
function outsideScreen(stage: Element) {
  const found: string[] = [];
  for (const el of stage.querySelectorAll('h1, h2, h3, p, a, button, li')) {
    if (el.closest('.visually-hidden, [aria-hidden="true"]')) continue;
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height) continue;
    if (box.left >= -1 && box.top >= -1 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1) continue;
    const name = (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 40);
    found.push(`${stage.id || stage.getAttribute('aria-label')}: ${name} [${Math.round(box.left)},${Math.round(box.top)},${Math.round(box.right)},${Math.round(box.bottom)}]`);
  }
  return found;
}

test.describe('camera flight', () => {
  test('opens at the top, on the name', async ({ page }) => {
    await open(page);
    await expect(page.locator('#top')).toHaveClass(/\blive\b/);
    await expect(page.locator('.stage.live')).toHaveCount(1);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test('scrolling flies past the name to the next scene', async ({ page }) => {
    await open(page);
    await page.evaluate(() => window.scrollTo({ top: innerHeight * 1.6, behavior: 'instant' }));
    await expect(page.locator('#about')).toHaveClass(/\blive\b/);
    await expect(page.locator('#top')).toHaveCSS('opacity', '0');
  });

  test('the road is drawn and moves with the scroll', async ({ page }) => {
    await open(page);
    await expect.poll(async () => (await roadInk(page)).pixels).toBeGreaterThan(500);
    // Let the opening draw-in finish before comparing.
    await page.waitForTimeout(2800);
    const before = await roadInk(page);
    await page.evaluate(() => window.scrollTo({ top: innerHeight * 0.8, behavior: 'instant' }));
    await expect.poll(async () => (await roadInk(page)).position).not.toBe(before.position);
  });

  test('the road has graphite sides and a yellow centre line', async ({ page }) => {
    await open(page);
    await page.waitForTimeout(2800);
    // Count solid pixels by colour: graphite (dark grey), yellow, and blue.
    const count = () =>
      page.locator('canvas[data-road]').evaluate((canvas: HTMLCanvasElement) => {
        const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
        const found = { graphite: 0, yellow: 0, blue: 0 };
        for (let i = 0; i < data.length; i += 4) {
          const [r, g, b, a] = [data[i], data[i + 1], data[i + 2], data[i + 3]];
          if (a < 200) continue;
          if (r > 200 && g > 150 && b < 90) found.yellow += 1;
          else if (b > r + 80 && b > g + 80) found.blue += 1;
          else if (Math.max(r, g, b) < 90 && Math.max(r, g, b) - Math.min(r, g, b) < 14 && r > 20) found.graphite += 1;
        }
        return found;
      });
    // Paper scene: the sides read dark and the dashes yellow. Blue is left to the rider's tail.
    await expect.poll(async () => (await count()).graphite).toBeGreaterThan(300);
    await expect.poll(async () => (await count()).yellow).toBeGreaterThan(100);
    expect((await count()).blue).toBeLessThan(2500);
  });

  test('the road stays visible in the night scene', async ({ page }) => {
    await open(page, '/#numbers');
    await expect(page.locator('html')).not.toHaveClass(/\bmoving\b/);
    await expect(page.locator('#numbers')).toHaveClass(/\blive\b/);
    await expect.poll(async () => (await roadInk(page)).pixels).toBeGreaterThan(300);
    // The night paper is near black, so the sides must be lighter than it to show.
    const darkest = await page.locator('canvas[data-road]').evaluate((canvas: HTMLCanvasElement) => {
      const { data } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
      let sides = 0;
      for (let i = 0; i < data.length; i += 4) if (data[i + 3] > 200 && Math.max(data[i], data[i + 1], data[i + 2]) > 60) sides += 1;
      return sides;
    });
    expect(darkest).toBeGreaterThan(300);
  });

  test('the rider stays on the screen in every scene', async ({ page }) => {
    test.slow();
    await open(page);
    // The road draws itself in first; the rider joins it part of the way through.
    await expect(page.locator('canvas[data-road]')).toHaveAttribute('data-rider', /\d+,\d+/);
    const { width, height } = page.viewportSize()!;
    const stages = page.locator('[data-stage]');
    for (let i = 1; i < (await stages.count()); i++) {
      const top = Number(await stages.nth(i).getAttribute('data-at'));
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), top);
      await expect(page.locator('html')).not.toHaveClass(/\bmoving\b/);
      await expect(stages.nth(i)).toHaveClass(/\blive\b/);
      const [x, y] = (await page.locator('canvas[data-road]').getAttribute('data-rider'))!.split(',').map(Number);
      expect(x, `rider x in scene ${i}`).toBeGreaterThan(0);
      expect(x, `rider x in scene ${i}`).toBeLessThan(width);
      expect(y, `rider y in scene ${i}`).toBeGreaterThan(height / 2);
      expect(y, `rider y in scene ${i}`).toBeLessThanOrEqual(height);
    }
  });

  for (const id of ['ladakh', 'nirmo']) {
    test(`the ${id} screen fills the whole window`, async ({ page }) => {
      await open(page, `/#${id}`);
      await expect(page.locator('html')).not.toHaveClass(/\bmoving\b/);
      const box = (await page.locator(`#${id} [data-panel]`).boundingBox())!;
      const { width, height } = page.viewportSize()!;
      expect(box.height).toBeGreaterThanOrEqual(height - 1);
      expect(box.width).toBeGreaterThanOrEqual(width - 1);
    });
  }

  test('the rider fades where words reach him, and is solid where they do not', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await open(page);
    const road = page.locator('canvas[data-road]');
    await expect(road).toHaveAttribute('data-rider', /\d+,\d+/);
    for (const [id, faded] of [['about', 'true'], ['numbers', 'false']]) {
      await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), Number(await page.locator(`#${id}`).getAttribute('data-at')));
      await expect(page.locator(`#${id}`)).toHaveClass(/\blive\b/);
      await expect(page.locator('html')).not.toHaveClass(/\bmoving\b/);
      await expect(road, id).toHaveAttribute('data-faded', faded);
    }
  });

  test('the Ladakh milestones do not overlap on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page, '/#ladakh-route');
    await expect(page.locator('html')).not.toHaveClass(/\bmoving\b/);
    const boxes = await page.locator('#ladakh-route .stone').evaluateAll((stones) => stones.map((s) => s.getBoundingClientRect().toJSON()));
    const overlapping = boxes.flatMap((a, i) =>
      boxes.slice(i + 1).filter((b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1),
    );
    expect(boxes.length).toBeGreaterThan(5);
    expect(overlapping).toEqual([]);
  });

  test('a ride story opens from its scene, and Back returns there', async ({ page }) => {
    await open(page, '/#ladakh-route');
    await page.getByRole('link', { name: 'Read the Ladakh story' }).click();
    await expect(page).toHaveURL(/\/rides\/ladakh\/$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Ladakh' })).toBeVisible();
    await page.goBack();
    await expect(page.locator('#ladakh-route')).toHaveClass(/\blive\b/);
  });

  test('menu reaches every section', async ({ page }) => {
    await open(page);
    for (const id of sections) {
      const menu = await openMenu(page);
      await menu.locator(`.nav-links a[href="#${id}"]`).click();
      await expect(menu).toBeHidden();
      await expect(page).toHaveURL(new RegExp(`#${id}$`));
      await expect(page.locator(`#${id}`)).toHaveClass(/\blive\b/);
    }
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  test('menu closes with Escape and gives focus back', async ({ page }) => {
    await open(page);
    const menu = await openMenu(page);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  test('a shared section link opens on that scene, and its link can be clicked', async ({ page }) => {
    await open(page, '/#nirmo');
    await expect(page.locator('#nirmo')).toHaveClass(/\blive\b/);
    await page.getByRole('link', { name: 'Try Nirmo' }).click({ trial: true });
  });

  test('keyboard focus brings its scene on screen', async ({ page }) => {
    await open(page);
    await page.getByRole('link', { name: 'Try Nirmo' }).focus();
    await expect(page.locator('#nirmo')).toHaveClass(/\blive\b/);
  });

  test('the numbers screen turns to night and counts up', async ({ page, isMobile }) => {
    await open(page);
    const figure = page.locator('#numbers [data-count="11"]');
    await page.evaluate(() => window.scrollTo({ top: innerHeight * 2.4, behavior: 'instant' }));
    await expect.poll(async () => Number(await figure.textContent())).toBeLessThan(11);
    await open(page, '/#numbers');
    await expect.poll(() => paperColour(page)).toBe(NIGHT);
    await expect(page.locator('#numbers [data-count="11"]')).toHaveText('11');
    if (!isMobile) await expect(page.locator('[data-rail-name]')).toHaveText('By the numbers');
  });

  test('the about screen is on paper', async ({ page }) => {
    await open(page, '/#about');
    await expect.poll(() => paperColour(page)).toBe(PAPER);
  });

  test('hot reload button reacts', async ({ page }) => {
    await open(page);
    const button = page.getByRole('button', { name: 'Hot reload' });
    await button.focus();
    await button.click();
    await expect(page.locator('[data-reload-note]')).toHaveText('Reloaded 1 time. State kept.');
  });

  test('copy email puts the address on the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await open(page, '/#contact');
    await page.getByRole('button', { name: 'Copy email' }).click();
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('pratiksatishpawar@gmail.com');
  });

  for (const [width, height] of [[1280, 720], [375, 667], [320, 568], [667, 375], [844, 390]]) {
    test(`every scene fits the screen at ${width}x${height}`, async ({ page }) => {
      test.slow();
      await page.setViewportSize({ width, height });
      await open(page);
      const stages = page.locator('[data-stage]');
      const clipped: string[] = [];
      for (let i = 0; i < (await stages.count()); i++) {
        const stage = stages.nth(i);
        const top = Number(await stage.getAttribute('data-at'));
        await page.evaluate((y) => window.scrollTo({ top: y, behavior: 'instant' }), i === 0 ? 0 : top);
        await expect(stage).toHaveClass(/\blive\b/);
        await expect(page.locator('html')).not.toHaveClass(/\bmoving\b/);
        clipped.push(...(await stage.evaluate(outsideScreen)));
      }
      expect(clipped).toEqual([]);
    });
  }

  test('keyboard focus follows a menu jump', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Menu' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('dialog', { name: 'Menu' }).locator('.nav-links a[href="#work"]').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#work')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.locator('a.card').first()).toBeFocused();
    await expect(page.locator('#top')).not.toHaveClass(/\blive\b/);
  });

  test('returning to the window does not jump back to the focused scene', async ({ page }) => {
    await open(page);
    const button = page.getByRole('button', { name: 'Hot reload' });
    await button.focus();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(page.locator('#top')).toHaveClass(/\blive\b/);
    await button.evaluate((el) => {
      window.dispatchEvent(new Event('blur'));
      el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    });
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });

  test('reloading keeps the visitor’s place', async ({ page }) => {
    await open(page, '/#about');
    await page.evaluate(() => window.scrollTo({ top: innerHeight * 8, behavior: 'instant' }));
    const before = await page.evaluate(() => scrollY);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(before);
  });

  test('a contact link lands on the finished headline', async ({ page }) => {
    await open(page, '/#contact');
    await expect(page.locator('html')).not.toHaveClass(/\bmoving\b/);
    await expect(page.locator('[data-chute]')).toHaveCSS('opacity', '0');
  });

  test('a modified click on a section link is left to the browser', async ({ page }) => {
    await open(page);
    await page.getByRole('link', { name: 'Scroll to explore' }).click({ modifiers: ['ControlOrMeta'] });
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(page).not.toHaveURL(/#about$/);
  });

  test('a resized desktop window redraws the road at the new size', async ({ page, isMobile }) => {
    test.skip(!!isMobile, 'phones ignore small height changes on purpose');
    await page.setViewportSize({ width: 1280, height: 720 });
    await open(page);
    await page.setViewportSize({ width: 1280, height: 640 });
    await expect
      .poll(() => page.locator('canvas[data-road]').evaluate((c: HTMLCanvasElement) => c.height / devicePixelRatio))
      .toBe(640);
  });

  test('a slow analytics server does not hold up the page', async ({ page }) => {
    await page.route('https://umami-production-b32b.up.railway.app/**', () => {});
    await page.goto('/', { waitUntil: 'commit' });
    await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  });

  for (const [width, height] of [[320, 568], [375, 667], [667, 375]]) {
    test(`hero text stays clear of the name at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page);
      await expectHeroTextBelowName(page);
    });
  }

  test('falls back to a plain page when the scripts do not load', async ({ page }) => {
    await page.route('**/_astro/*.js', (route) => route.abort());
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveClass(/\bis3d\b/, { timeout: 10_000 });
    await expect(page.locator('#about')).toHaveCSS('opacity', '1');
    // The menu may not work, so the plain links take its place.
    await expect(page.getByRole('navigation', { name: 'Sections' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
  });
});

test.describe('content', () => {
  test('landmarks and metadata', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Pratik Pawar/);
    await expect(page.locator('a.skip-link')).toHaveAttribute('href', '#main');
    await expect(page.locator('main#main')).toBeAttached();
    await expect(page.getByRole('heading', { level: 1, name: 'Pratik Pawar' })).toBeVisible();
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Flutter/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /HealthTech/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /pratikpwr\.me/);
    const jsonLd = await page.locator('script[type="application/ld+json"]').evaluate((el) => el.textContent ?? '');
    expect(jsonLd).toContain('"email":"pratiksatishpawar@gmail.com"');
    expect(jsonLd).toContain('Nirmo');
    expect(jsonLd).toContain('GraphQL');
  });

  test('tells the story in order', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#about')).toContainText('HealthTech');
    await expect(page.locator('main')).toContainText(/2018[\s\S]*DreamCare[\s\S]*FarmSetu[\s\S]*eatOS[\s\S]*Incubyte/);
    const headings = await page.locator('main h2').allTextContents();
    const order = ['The road', 'Two wheels', 'Weekends', 'Goa', 'Ladakh', 'What I do', 'Selected', 'Let’s build'].map((start) =>
      headings.findIndex((text) => text.replace(/\s+/g, ' ').includes(start)),
    );
    expect(order.every((at) => at >= 0), `missing heading in ${headings.join(' | ')}`).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  test('selected work has six projects with safe external links', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('a.card');
    await expect(cards).toHaveCount(6);
    await expect(page.getByRole('heading', { name: 'eatOS POS' })).toBeAttached();
    for (const card of await cards.all()) {
      await expect(card).toHaveAttribute('href', /^https:\/\//);
      await expect(card).toHaveAttribute('target', '_blank');
      await expect(card).toHaveAttribute('rel', /noopener/);
    }
  });

  test('Nirmo has its own screen with a safe external link', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#nirmo')).toContainText(/AI-powered Flutter app builder/i);
    const link = page.getByRole('link', { name: 'Try Nirmo' });
    await expect(link).toHaveAttribute('href', 'https://nirmo.dev');
    await expect(link).toHaveAttribute('rel', /noopener/);
    await expect(link).toHaveAttribute('target', '_blank');
  });

  test('social preview image and résumé are served', async ({ page, request }) => {
    await page.goto('/');
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/og\.jpg$/);
    expect((await request.get('/og.jpg')).status()).toBe(200);

    const resume = page.getByRole('link', { name: 'Résumé', exact: true }).first();
    await expect(resume).toHaveAttribute('href', '/Pratik-Pawar-Resume.pdf');
    const response = await request.get('/Pratik-Pawar-Resume.pdf');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('pdf');
  });

  test('404 page links back to the home sections', async ({ page }) => {
    await page.goto('/404');
    await expect(page.getByRole('heading', { name: /didn’t ship/ })).toBeVisible();
    await expect(page.locator('html')).not.toHaveClass(/\bis3d\b/);
    await expect(page.locator('.brand')).toHaveAttribute('href', '/');
    for (const id of sections) {
      await expect(page.locator(`.nav-links a[href="/#${id}"]`)).toBeAttached();
    }
  });
});

test.describe('ride stories', () => {
  for (const { slug, title, draft } of stories) {
    test(`${title} has its own page`, async ({ page }) => {
      const response = await page.goto(`/rides/${slug}/`);
      expect(response!.status()).toBe(200);
      await expect(page).toHaveTitle(new RegExp(title));
      await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
      // A draft says so and stays out of search engines.
      await expect(page.getByText('This story is still being written')).toHaveCount(draft ? 1 : 0);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', draft ? /^noindex/ : /^index/);
      await expect(page.locator('html')).not.toHaveClass(/\bis3d\b/);
      await expect(page.getByRole('link', { name: 'Back to the road' })).toHaveAttribute('href', '/#rides');
      await expectNoOverflow(page);
    });
  }

  test('draft stories stay out of the sitemap, and published ones are in it', async ({ request }) => {
    const sitemap = await (await request.get('/sitemap-0.xml')).text();
    expect(sitemap).toContain('https://pratikpwr.me/');
    for (const { slug, draft } of stories) {
      expect(sitemap.includes(`/rides/${slug}/`), slug).toBe(!draft);
    }
  });

  test('the home page links to every story', async ({ page }) => {
    await page.goto('/');
    for (const { slug } of stories) {
      await expect(page.locator(`main a[href="/rides/${slug}/"]`)).toBeAttached();
    }
  });
});

test.describe('without the flight', () => {
  test('reduced motion shows a plain page with everything in place', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveClass(/\bis3d\b/);
    await expect(page.locator('canvas[data-road]')).toBeHidden();
    await expect(page.locator('#numbers [data-count="11"]')).toHaveText('11');
    await expect(page.locator('.site-header')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expectHeroTextBelowName(page);
    await expectNoOverflow(page);
  });

  test('content and section links work without JavaScript', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Copy email' })).toBeHidden();
    await expect(page.locator('#numbers [data-count="11"]')).toHaveText('11');
    await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Work' }).click();
    await expect(page.locator('#work-h')).toBeInViewport();
    await context.close();
  });
});
