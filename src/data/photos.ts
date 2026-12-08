// Photos live in src/assets/photos/<set>/ and are put there by `npm run photos`,
// which resizes them and removes the location data cameras write into them.
// Sets: me, bike, ladakh, goa, weekends. An empty set shows a drawing instead.
const files = import.meta.glob<{ default: ImageMetadata }>('/src/assets/photos/*/*.{jpg,jpeg,png,webp}', {
  eager: true,
});

export const photosFor = (set: string) =>
  Object.entries(files)
    .filter(([path]) => path.split('/').at(-2) === set)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, file]) => file.default);
