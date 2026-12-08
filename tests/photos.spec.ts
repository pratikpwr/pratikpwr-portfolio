import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import sharp from 'sharp';

// These check files, not a browser, so one project is enough.
test.skip(({ isMobile }) => !!isMobile, 'runs once, with the desktop project');

test('npm run photos removes location data and keeps portraits upright', async ({}, testInfo) => {
  const from = testInfo.outputPath('originals');
  const to = testInfo.outputPath('web');
  mkdirSync(path.join(from, 'ladakh'), { recursive: true });
  const original = path.join(from, 'ladakh', 'pass.jpg');
  // A landscape frame that the camera marked "turn me upright", with a position in it.
  await sharp({ create: { width: 3200, height: 2000, channels: 3, background: '#2234e0' } })
    .withExif({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '34/1 9/1 0/1' } })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toFile(original);
  expect((await sharp(original).metadata()).exif, 'the test photo must carry data to remove').toBeDefined();

  execFileSync(process.execPath, ['scripts/photos.mjs', from, to]);

  const web = await sharp(path.join(to, 'ladakh', '01.jpg')).metadata();
  expect(web.exif).toBeUndefined();
  expect(web.xmp).toBeUndefined();
  expect([web.width, web.height]).toEqual([1500, 2400]);
});

test('no committed photo carries camera or location data', async () => {
  const root = 'src/assets/photos';
  if (!existsSync(root)) return;
  const files = (readdirSync(root, { recursive: true }) as string[]).filter((name) => /\.(jpe?g|png|webp)$/i.test(name));
  for (const name of files) {
    const { exif, xmp } = await sharp(path.join(root, name)).metadata();
    expect(exif ?? xmp, `${name}: add photos with "npm run photos"`).toBeUndefined();
  }
});
