// npm run photos
// Copies your originals from photos/<set>/ into src/assets/photos/<set>/, resized
// and without the location and camera data. Only the copies are committed.
// Sets: me, bike, ladakh, goa, weekends. File name order is display order.
import { mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const [from = 'photos', to = 'src/assets/photos'] = process.argv.slice(2);
const READABLE = /\.(jpe?g|png|webp|tiff?)$/i;

const sets = (await readdir(from, { withFileTypes: true }).catch(() => [])).filter((entry) => entry.isDirectory());
if (!sets.length) console.log(`Nothing to do. Put photos in ${from}/<set>/, for example ${from}/ladakh/.`);

for (const { name: set } of sets) {
  const names = (await readdir(path.join(from, set))).sort();
  for (const name of names.filter((n) => !READABLE.test(n))) {
    console.warn(`Skipped ${set}/${name}: use JPEG or PNG (export HEIC photos as JPEG first).`);
  }
  const photos = names.filter((n) => READABLE.test(n));
  if (!photos.length) continue;

  const out = path.join(to, set);
  await mkdir(out, { recursive: true });
  // Clear the copies from the last run, so removed photos do not linger.
  for (const old of await readdir(out)) {
    if (/^\d{2,}\.(jpg|webp)$/.test(old)) await rm(path.join(out, old));
  }

  for (const [i, name] of photos.entries()) {
    const source = path.join(from, set, name);
    // Cut-outs keep their transparency; everything else becomes a JPEG.
    const { hasAlpha } = await sharp(source).metadata();
    // sharp writes no metadata unless asked to. rotate() applies the camera's
    // orientation first, so portraits stay upright.
    const image = sharp(source).rotate().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true });
    const file = `${String(i + 1).padStart(2, '0')}.${hasAlpha ? 'webp' : 'jpg'}`;
    await (hasAlpha ? image.webp({ quality: 86 }) : image.jpeg({ quality: 82, mozjpeg: true })).toFile(path.join(out, file));
    console.log(`${set}/${name} → ${set}/${file}`);
  }
}
