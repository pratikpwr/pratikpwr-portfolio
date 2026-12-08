import { expect, test, type Page } from '@playwright/test';

const sections = ['about', 'nirmo', 'work', 'skills', 'experience', 'contact'];

async function openMenu(page: Page) {
  await page.getByRole('button', { name: 'Menu' }).click();
  const menu = page.getByRole('dialog', { name: 'Menu' });
  await expect(menu).toBeVisible();
  // Wait for the reveal and the rising links to finish.
  await menu.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
  return menu;
}

test.describe('portfolio smoke', () => {
  test('home renders key landmarks and metadata', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/Pratik Pawar/);
    await expect(page.locator('a.skip-link')).toHaveAttribute('href', '#main');
    await expect(page.locator('main#main')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1, name: 'Pratik Pawar' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Selected work' })).toBeVisible();
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Flutter/);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /HealthTech/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /pratikpwr\.me/);
    const jsonLd = await page.locator('script[type="application/ld+json"]').evaluate((el) => el.textContent ?? '');
    expect(jsonLd).toContain('"email":"pratiksatishpawar@gmail.com"');
    expect(jsonLd).toContain('Nirmo');
    expect(jsonLd).toContain('GraphQL');
  });

  test('menu links to every section and closes after a choice', async ({ page }) => {
    await page.goto('/');
    const menu = await openMenu(page);
    for (const id of sections) {
      await expect(page.locator(`#${id}`)).toBeAttached();
      await expect(menu.locator(`.nav-links a[href="#${id}"]`)).toBeVisible();
    }
    await menu.locator('.nav-links a[href="#work"]').click();
    await expect(menu).toBeHidden();
    await expect(page).toHaveURL(/#work$/);
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  test('menu closes with Escape and gives focus back', async ({ page }) => {
    await page.goto('/');
    const menu = await openMenu(page);
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeFocused();
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  });

  test('anchor links scroll once, without a jump, and land on the section', async ({ page }) => {
    await page.goto('/');
    const menu = await openMenu(page);
    await page.evaluate(() => {
      (window as unknown as { positions: number[] }).positions = [];
      addEventListener('scroll', () => (window as unknown as { positions: number[] }).positions.push(scrollY));
    });
    await menu.locator('.nav-links a[href="#experience"]').click();
    await expect
      .poll(() => page.locator('#experience').evaluate((el) => Math.abs(el.getBoundingClientRect().top)), { timeout: 8_000 })
      .toBeLessThanOrEqual(2);
    const positions = await page.evaluate(() => (window as unknown as { positions: number[] }).positions);
    const movedBack = positions.some((y, i) => i > 0 && y < positions[i - 1] - 1);
    expect(movedBack, 'scroll moved backwards during an anchor scroll').toBe(false);
    // The heading must not hide under the fixed header.
    const headingTop = await page.locator('#experience-h').evaluate((el) => el.getBoundingClientRect().top);
    const headerHeight = await page.locator('.site-header').evaluate((el) => el.getBoundingClientRect().height);
    expect(headingTop).toBeGreaterThan(headerHeight);
  });

  test('header and rail follow the section on screen', async ({ page, isMobile }) => {
    await page.goto('/');
    await page.locator('.numbers').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
    await expect(page.locator('.site-header')).toHaveAttribute('data-theme', 'night');
    if (!isMobile) await expect(page.locator('[data-rail-name]')).toHaveText('Numbers');
    await page.locator('#work').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
    await expect(page.locator('.site-header')).not.toHaveAttribute('data-theme', /./);
  });

  test('inner pages link back to home sections', async ({ page }) => {
    await page.goto('/thanks');
    await expect(page.locator('.brand')).toHaveAttribute('href', '/');
    for (const id of sections) {
      await expect(page.locator(`.nav-links a[href="/#${id}"]`)).toBeAttached();
    }
  });

  test('page has no horizontal overflow', async ({ page }) => {
    await page.goto('/');
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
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

  test('Nirmo has its own screen with a safe external link', async ({ page }) => {
    await page.goto('/');
    const nirmo = page.locator('#nirmo');
    await expect(nirmo.getByText(/AI-powered Flutter app builder/i)).toBeVisible();
    const link = nirmo.getByRole('link', { name: 'Visit nirmo.dev' });
    await expect(link).toHaveAttribute('href', 'https://nirmo.dev');
    await expect(link).toHaveAttribute('rel', /noopener/);
    await expect(link).toHaveAttribute('target', '_blank');
  });

  test('selected work shows project cards and rows with descriptions', async ({ page }) => {
    await page.goto('/');
    const work = page.locator('#work');
    await expect(work.locator('a.card')).toHaveCount(6);
    await expect(work.locator('a.row')).toHaveCount(6);
    await expect(work.getByRole('heading', { name: 'eatOS POS' })).toBeVisible();
    await expect(work.getByText('graphql_network_devtools')).toBeVisible();
    for (const desc of await work.locator('.desc').all()) await expect(desc).not.toBeEmpty();
    for (const link of await work.locator('a').all()) await expect(link).toHaveAttribute('rel', /noopener/);
  });

  test('toolbox lists the résumé skills', async ({ page }) => {
    await page.goto('/');
    const skills = page.locator('#skills');
    for (const name of ['Clean Architecture', 'Riverpod', 'GraphQL', 'ObjectBox', 'Claude Code']) {
      await expect(skills.getByText(name, { exact: true })).toBeAttached();
    }
  });

  test('experience summaries are enriched', async ({ page }) => {
    await page.goto('/');
    const xp = page.locator('#experience');
    await expect(xp.locator('p.sum').filter({ hasText: /Consulting-grade software crafting/ })).toBeVisible();
    await expect(xp.locator('p.sum').filter({ hasText: /translating complex requirements/ })).toBeVisible();
    await expect(xp.locator('p.sum').filter({ hasText: /method channels/ })).toBeVisible();
    await expect(xp.locator('p.sum').filter({ hasText: /flavors, analytics, Sentry/ })).toBeVisible();
    await expect(xp.getByRole('heading', { name: 'DreamCare Developers' })).toBeVisible();
    await expect(xp.locator('p.role', { hasText: /^Flutter Developer$/ })).toBeVisible();
  });

  test('about mentions HealthTech and AI tooling', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#about')).toContainText(/HealthTech/);
    await expect(page.locator('#about')).toContainText(/AI agentic tools/);
  });

  test('contact form exposes labels and redirects to thanks', async ({ page }) => {
    await page.goto('/');
    const form = page.getByRole('form', { name: 'Contact form' });
    await expect(form).toBeVisible();
    await expect(page.getByLabel('Name')).toBeVisible();
    await expect(page.getByLabel('Email')).toBeVisible();
    await expect(page.getByLabel('Message')).toBeVisible();
    await expect(form.locator('input[name="redirect"]')).toHaveAttribute('value', /\/thanks/);
    const accessKey = form.locator('input[name="access_key"]');
    await expect(accessKey).toHaveCount(1);
    await expect(accessKey).toHaveAttribute('value', /.+/);
    await expect(form.getByRole('button', { name: /Send message/ })).toBeEnabled();
  });

  test('contact form sends with JavaScript and opens the thanks page', async ({ page }) => {
    await page.route('https://api.web3forms.com/submit', async (route) => {
      const body = route.request().postDataJSON();
      expect(body).toMatchObject({ name: 'Test Person', email: 'test@example.com', message: 'Hello' });
      expect(body).not.toHaveProperty('botcheck');
      await route.fulfill({ json: { success: true, message: 'Email sent successfully!' } });
    });
    await page.goto('/');
    await page.getByLabel('Name').fill('Test Person');
    await page.getByLabel('Email').fill('test@example.com');
    await page.getByLabel('Message').fill('Hello');
    await page.getByRole('button', { name: /Send message/ }).click();
    await expect(page).toHaveURL(/\/thanks\/?$/);
    await expect(page.getByRole('heading', { name: 'Message sent.' })).toBeVisible();
  });

  test('contact form shows an error and keeps the message when sending fails', async ({ page }) => {
    await page.route('https://api.web3forms.com/submit', (route) =>
      route.fulfill({ status: 400, json: { success: false, message: 'Invalid access key' } }),
    );
    await page.goto('/');
    await page.getByLabel('Name').fill('Test Person');
    await page.getByLabel('Email').fill('test@example.com');
    await page.getByLabel('Message').fill('Keep this text');
    await page.getByRole('button', { name: /Send message/ }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Invalid access key' })).toBeVisible();
    await expect(page.getByLabel('Message')).toHaveValue('Keep this text');
    await expect(page.getByRole('button', { name: /Send message/ })).toBeEnabled();
  });

  test('thanks and 404 pages render', async ({ page }) => {
    await page.goto('/thanks');
    await expect(page.getByRole('heading', { name: 'Message sent.' })).toBeVisible();

    await page.goto('/404');
    await expect(page.getByRole('heading', { name: /didn’t ship/ })).toBeVisible();
  });

  test('reduced motion shows final content at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /survive production/ })).toBeVisible();
    // No count-up and no scroll fill.
    await expect(page.locator('[data-count="30"]')).toHaveText('30');
    await expect(page.locator('[data-letter]').first()).not.toHaveAttribute('style', /--fill/);
  });

  test('content and section links work without JavaScript', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Work' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Selected work' })).toBeVisible();
    await expect(page.locator('[data-count="30"]')).toHaveText('30');
    await context.close();
  });
});
