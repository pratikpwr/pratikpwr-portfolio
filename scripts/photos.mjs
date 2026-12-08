// npm run photos
// Copies your originals from photos/<set>/ into src/assets/photos/<set>/, resized
// and without the location and camera data. Only the copies are committed.
// Sets: me, bike, ladakh, goa, weekends. File name order is display order.
//
// A set's folder must hold every photo you want shown: its copies are replaced.
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const [from = 'photos', to = 'src/assets/photos'] = process.argv.slice(2);
const READABLE = /\.(jpe?g|png|webp|tiff?)$/i;
const COPY = /^\d{2,}\.(jpg|webp)$/;

const list = (folder, options) => readdir(folder, options).catch(() => []);
const trips = (await list('src/content/trips')).map((file) => file.replace(/\.md$/, ''));
const known = new Set(['me', 'bike', ...trips]);

const sets = (await list(from, { withFileTypes: true })).filter((entry) => entry.isDirectory());
if (!sets.length) console.log(`Nothing to do. Put photos in ${from}/<set>/, for example ${from}/ladakh/.`);

for (const { name: folder } of sets) {
  const set = folder.toLowerCase();
  if (!known.has(set)) console.warn(`Nothing on the site shows "${folder}". Sets: ${[...known].join(', ')}.`);

  const names = (await readdir(path.join(from, folder)))
    .filter((name) => !name.startsWith('.') && !/^(desktop\.ini|thumbs\.db)$/i.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  for (const name of names.filter((n) => !READABLE.test(n))) {
    console.warn(`Skipped ${folder}/${name}: use JPEG or PNG (export HEIC photos as JPEG first).`);
  }
  const photos = names.filter((n) => READABLE.test(n));
  const out = path.join(to, set);
  const published = (await list(out)).filter((name) => COPY.test(name));
  // Files that cannot be read are not a request to take the set down.
  if (!photos.length && names.length) continue;

  // Convert everything first, so a bad file cannot leave the set half replaced.
  const copies = [];
  try {
    for (const [i, name] of photos.entries()) {
      copies.push(await convert(path.join(from, folder, name), i, name));
    }
  } catch (error) {
    console.error(`${error.message}\n"${set}" was left as it was.`);
    process.exitCode = 1;
    continue;
  }

  if (copies.length < published.length) {
    console.warn(`${set}: ${published.length} published photos become ${copies.length}. To undo: git restore ${out}`);
  }
  await mkdir(out, { recursive: true });
  for (const name of published) await rm(path.join(out, name));
  for (const { file, data, name } of copies) {
    await writeFile(path.join(out, file), data);
    console.log(`${folder}/${name} → ${set}/${file}`);
  }
}

async function convert(source, i, name) {
  try {
    // Cut-outs keep their transparency; everything else becomes a JPEG.
    const { hasAlpha } = await sharp(source).metadata();
    // sharp writes no metadata unless asked to. rotate() applies the camera's
    // orientation first, so portraits stay upright.
    const image = sharp(source).rotate().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true });
    const data = await (hasAlpha ? image.webp({ quality: 86 }) : image.jpeg({ quality: 82, mozjpeg: true })).toBuffer();
    return { name, data, file: `${String(i + 1).padStart(2, '0')}.${hasAlpha ? 'webp' : 'jpg'}` };
  } catch (error) {
    throw new Error(`Could not read ${source}: ${error.message}`);
  }
}
