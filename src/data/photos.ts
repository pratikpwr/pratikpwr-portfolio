// Photos live in src/assets/photos/<set>/ and are put there by `npm run photos`,
// which resizes them and removes the location data cameras write into them.
// Sets: me, bike, ladakh, goa, weekends. An empty set shows a drawing instead.
// Only the import's own numbered files are shown, and the build rejects others.
const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/photos/*/*.{jpg,webp}', {
  eager: true,
});

export const photosFor = (set: string) =>
  Object.entries(files)
    .filter(([path]) => path.split('/').at(-2) === set && /\/\d{2,}\.(jpg|webp)$/.test(path))
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([, file]) => file.default);
