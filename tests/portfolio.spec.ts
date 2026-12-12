import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const sections = ['about', 'journey', 'numbers', 'work', 'nirmo', 'craft', 'rides', 'contact'];
// Read from the trip files, so publishing a story does not break the tests.
const stories = readdirSync('src/content/trips').map((file) => {
  const text = readFileSync(`src/content/trips/${file}`, 'utf8');
  return {
    slug: file.replace(/\.md$/, ''),
    title: /^title:\s*['"]?(.*?)['"]?\s*$/m.exec(text)![1],
    draft: /^draft:\s*true\s*$/m.test(text),
  };
});

async function openMenu(page: Page) {
  await page.getByRole('button', { name: 'Menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu).toBeVisible();
  // Wait for the reveal and the rising links to finish.
  await menu.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  return menu;
}

async function expectNoOverflow(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

test.describe('the ride', () => {
  test('opens on the name, with smooth scroll on', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: /Pratik Pawar/ })).toBeVisible();
    await expect(page.locator('html')).toHaveClass(/\blenis\b/);
    await expectNoOverflow(page);
  });

  test('every chapter has a landscape and a stop label, in route order', async ({ page }) => {
    await page.goto('/');
    const ids = await page.locator('[data-chapter]').evaluateAll((els) => els.map((el) => el.id));
    expect(ids).toEqual(sections);
    for (const id of sections) {
      await expect(page.locator(`#${id} [data-plate]`)).toHaveCount(1);
      await expect(page.locator(`#${id} .stop`)).toContainText(/Stop \d{2}/);
    }
  });

  test('the rider moves up the road as the page scrolls', async ({ page }) => {
    await page.goto('/');
    const rider = page.locator('[data-rider]');
    const before = (await rider.boundingBox())!;
    await page.mouse.wheel(0, 600);
    await expect.poll(async () => (await rider.boundingBox())?.y ?? before.y).toBeLessThan(before.y - 20);
  });

  test('the rail marks the chapter on screen', async ({ page, isMobile }) => {
    test.skip(isMobile, 'The rail shows on wide screens only.');
    await page.goto('/#work');
    await expect(page.locator('[data-rail-link="work"]')).toHaveAttribute('aria-current', 'true');
  });

  test('menu reaches every section and closes with Escape', async ({ page }) => {
    await page.goto('/');
    const menu = await openMenu(page);
    for (const id of sections.filter((s) => s !== 'numbers')) {
      await expect(menu.locator(`a[href="#${id}"]`)).toBeAttached();
    }
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
  });

  test('a menu link scrolls to its chapter', async ({ page }) => {
    await page.goto('/');
    const menu = await openMenu(page);
    await menu.getByRole('link', { name: 'Nirmo' }).click();
    await expect(page.locator('#nirmo-h')).toBeInViewport({ timeout: 10_000 });
  });

  test('numbers count up', async ({ page }) => {
    await page.goto('/#numbers');
    await expect(page.locator('#numbers [data-count="11"]')).toHaveText('11', { timeout: 10_000 });
  });

  test('copy email puts the address on the clipboard', async ({ page, context, isMobile }) => {
    test.skip(isMobile, 'Clipboard permissions are for the desktop browser.');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/#contact');
    await page.getByRole('button', { name: 'Copy email' }).click();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('pratiksatishpawar@gmail.com');
  });

  for (const [width, height] of [[1440, 900], [1024, 768], [390, 844], [360, 640]]) {
    test(`no sideways scroll at ${width}x${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('/');
      await expectNoOverflow(page);
    });
  }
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
    const order = ['Hi, I’m Pratik', 'The road so far', 'Selected work', 'Nirmo', 'What I do', 'From the saddle', 'Let’s build'].map((start) =>
      headings.findIndex((text) => text.replace(/\s+/g, ' ').includes(start)),
    );
    expect(order.every((at) => at >= 0), `missing heading in ${headings.join(' | ')}`).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
  });

  test('selected work has six projects with safe external links', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('#work .card a.go');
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
    await expect(page.locator('.brand')).toHaveAttribute('href', '/');
    for (const id of sections.filter((s) => s !== 'numbers')) {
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

test.describe('without motion', () => {
  test('reduced motion shows a plain page with everything in place', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveClass(/\blenis\b/);
    await expect(page.locator('#numbers [data-count="11"]')).toHaveText('11');
    for (const id of sections) await expect(page.locator(`#${id} .panel`).first()).toHaveCSS('opacity', '1');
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
