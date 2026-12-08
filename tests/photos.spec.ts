import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { expect, test, type TestInfo } from '@playwright/test';
import sharp from 'sharp';

// These check files, not a browser, so one project is enough.
test.skip(({ isMobile }) => !!isMobile, 'runs once, with the desktop project');

function folders(testInfo: TestInfo) {
  const from = testInfo.outputPath('originals');
  const to = testInfo.outputPath('web');
  mkdirSync(path.join(from, 'ladakh'), { recursive: true });
  return { from, to };
}

const picture = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: '#2234e0' } });

const run = (from: string, to: string) =>
  spawnSync(process.execPath, ['scripts/photos.mjs', from, to], { encoding: 'utf8' });

const check = (root: string) =>
  spawnSync(process.execPath, ['scripts/check-photos.mjs', root], { encoding: 'utf8' });

const GPS = { IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '34/1 9/1 0/1' } };

test('npm run photos removes location data and keeps portraits upright', async ({}, testInfo) => {
  const { from, to } = folders(testInfo);
  const original = path.join(from, 'ladakh', 'pass.jpg');
  // A landscape frame that the camera marked "turn me upright", with a position in it.
  await picture(3200, 2000).withExif(GPS).withMetadata({ orientation: 6 }).jpeg().toFile(original);
  expect((await sharp(original).metadata()).exif, 'the test photo must carry data to remove').toBeDefined();

  execFileSync(process.execPath, ['scripts/photos.mjs', from, to]);

  const web = await sharp(path.join(to, 'ladakh', '01.jpg')).metadata();
  expect(web.exif).toBeUndefined();
  expect(web.xmp).toBeUndefined();
  expect([web.width, web.height]).toEqual([1500, 2400]);
});

test('a broken original leaves the published photos alone and names the file', async ({}, testInfo) => {
  const { from, to } = folders(testInfo);
  mkdirSync(path.join(from, 'goa'));
  for (const name of ['1.jpg', '2.jpg']) await picture(40, 30).jpeg().toFile(path.join(from, 'ladakh', name));
  await picture(40, 30).jpeg().toFile(path.join(from, 'goa', 'beach.jpg'));
  expect(run(from, to).status).toBe(0);

  writeFileSync(path.join(from, 'ladakh', '2.jpg'), 'not a picture');
  rmSync(path.join(to, 'goa'), { recursive: true });
  const result = run(from, to);

  expect(result.status).toBe(1);
  expect(result.stderr).toContain('2.jpg');
  expect(readdirSync(path.join(to, 'ladakh'))).toEqual(['01.jpg', '02.jpg']);
  // The other sets are still imported.
  expect(readdirSync(path.join(to, 'goa'))).toEqual(['01.jpg']);
});

test('emptying a folder takes its photos down', async ({}, testInfo) => {
  const { from, to } = folders(testInfo);
  const original = path.join(from, 'ladakh', '1.jpg');
  await picture(40, 30).jpeg().toFile(original);
  run(from, to);
  rmSync(original);
  run(from, to);
  expect(readdirSync(path.join(to, 'ladakh'))).toEqual([]);
});

test('file names are read in counting order, and folder names in any case', async ({}, testInfo) => {
  const { from, to } = folders(testInfo);
  mkdirSync(path.join(from, 'Goa'));
  await picture(10, 10).jpeg().toFile(path.join(from, 'Goa', 'photo 10.jpg'));
  await picture(20, 20).jpeg().toFile(path.join(from, 'Goa', 'photo 2.jpg'));
  run(from, to);
  expect(readdirSync(to)).toContain('goa');
  expect((await sharp(path.join(to, 'goa', '01.jpg')).metadata()).width).toBe(20);
});

test('the build refuses a photo that skipped the import', async ({}, testInfo) => {
  const { from, to } = folders(testInfo);
  const original = path.join(from, 'ladakh', 'IMG_2041.jpg');
  await picture(40, 30).withExif(GPS).jpeg().toFile(original);
  run(from, to);
  expect(check(to).status).toBe(0);

  // Dropped straight in under its camera name.
  copyFileSync(original, path.join(to, 'ladakh', 'IMG_2041.jpg'));
  expect(check(to).stderr).toContain('IMG_2041.jpg');
  expect(check(to).status).toBe(1);

  // Renamed to look imported, but still carrying its position.
  rmSync(path.join(to, 'ladakh', 'IMG_2041.jpg'));
  copyFileSync(original, path.join(to, 'ladakh', '02.jpg'));
  expect(check(to).status).toBe(1);
});

test('the photos in the repository pass that check', () => {
  const result = check('src/assets/photos');
  expect(result.stderr).toBe('');
  expect(result.status).toBe(0);
});
