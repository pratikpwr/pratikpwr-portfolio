// Runs before every build. Stops a photo that did not come through
// `npm run photos`, because originals say where they were taken.
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const [root = 'src/assets/photos'] = process.argv.slice(2);
const entries = await readdir(root, { recursive: true, withFileTypes: true }).catch(() => []);
const problems = [];

for (const entry of entries) {
  if (!entry.isFile()) continue;
  const file = path.join(entry.parentPath, entry.name);
  if (!/^\d{2,}\.(jpg|webp)$/.test(entry.name)) {
    problems.push(`${file}: not made by "npm run photos"`);
    continue;
  }
  const { exif, xmp, iptc } = await sharp(file).metadata();
  if (exif || xmp || iptc) problems.push(`${file}: still carries camera or location data`);
}

if (problems.length) {
  console.error(
    `${problems.join('\n')}\nRemove these, put the originals in photos/<set>/ and run "npm run photos".` +
      '\nIf they were already committed, they are in the git history too.',
  );
  process.exitCode = 1;
}
