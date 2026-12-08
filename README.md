# pratikpwr.me — Portfolio

Portfolio of **Pratik Pawar**, Senior Flutter Developer (Nashik, India), who also
rides a motorcycle.

The site uses [Astro 7](https://astro.build). Astro builds static HTML with
self-hosted fonts. The home page is told as one scroll: a camera flies through the
story, scene by scene, along one winding road with a rider on it. No animation
libraries.

With JavaScript off, or when the visitor asks for reduced motion, the same scenes
are a normal page of stacked sections.

## The story, in order

Name, about, numbers, the road year by year, the bike, weekend rides, Goa, Ladakh,
life beyond code, what I do, six projects, Nirmo, contact. Each trip also has its
own story page at `/rides/<name>/`.

## Add your photos

1. Put originals in `photos/<set>/`. The sets are `me`, `bike`, `ladakh`, `goa`
   and `weekends`. A transparent cut-out of yourself works best for `me`.
2. Run `npm run photos`.
3. Commit what appears in `src/assets/photos/`.

The script resizes each photo and removes its location and camera data. The
`photos/` folder is ignored by git, because this repository is public and
originals say where they were taken. File name order is display order: the first
photo of a trip is its cover, and the rest appear on its story page.

- A set's folder in `photos/` must hold **every** photo you want shown, because the
  script replaces that set. Keep your originals: git does not have them.
- To take photos down, empty the folder and run the script again, or delete the
  copies in `src/assets/photos/`.
- Never copy a camera file into `src/assets/photos/` yourself. The build rejects
  it, but by then a commit and push would already have published it.

## Write a trip story

Each file in `src/content/trips/` is one story page. Write under the headings, then
remove `draft: true`. While a story is a draft, its page says so, search engines
skip it and it stays out of the sitemap.

A new file gets a page by itself. To show it in the home page scroll as well, add a
scene in `src/components/scenes/Rides.astro`.

## Check before this goes live

| What | Where |
|---|---|
| The Ladakh route and dates come from the trip **plan**. Correct what changed. | `src/content/trips/ladakh.md` |
| Weekend ride names and months come from video folder names. | `src/content/trips/weekends.md` |
| Goa has no date, route or story yet. | `src/content/trips/goa.md` |
| The bike's name and story; about, milestone and "beyond code" lines. | `src/data/story.ts` |

## Stand-ins to replace

| What | Where |
|---|---|
| Drawn figure, motorcycle and landscapes | Add photos (above) |
| Stickers (microphone, mug) | `src/components/scenes/Craft.astro` |
| Project pictures (drawings) | `src/components/ProjectArt.astro` |
| Nirmo mock (in place of a product video) | `src/components/scenes/Finale.astro` |

## Design

"Warm paper, tall caps, one road":

- Paper `#ECEAE2` and ink `#121413`. Blue `#2234E0` is for the road's edges,
  progress, hover and focus. Orange `#F47920` is for the centre line, milestone
  caps and the Nirmo screen.
- Bebas Neue and Sofia Sans Extra Condensed for display, Geist for text, Geist
  Mono for small labels, DM Serif Display for Nirmo and story headings.
- Whole screens change mood: night for the numbers and for "What I do", a full
  picture for Ladakh, orange for Nirmo.

## Develop

You need **Node.js 22.12 or later**.

```bash
npm install
npm run dev            # http://localhost:4321
npm run check          # Astro and TypeScript diagnostics
npm run build          # writes the site to ./dist
npm run preview        # serves the production build
npm test               # Playwright tests on desktop and mobile
npm run photos         # imports your photos (see above)
npm run og             # renders public/og.jpg (the social preview card)
```

The tests run against the production build, so run `npm run build` first. If
Playwright cannot find a browser, run `npx playwright install chromium` once.

## Project layout

| Path | What it holds |
|---|---|
| `src/data/story.ts` | The story: about, numbers, milestones, the bike, skills, featured projects. |
| `src/content/trips/` | One Markdown story per trip. |
| `src/data/portfolio.ts` | All projects and the résumé link. |
| `src/components/scenes/` | The scenes, with their styles. |
| `src/pages/rides/` | The story page layout. |
| `src/scripts/journey.js` | The camera flight and each scene's effect. |
| `src/scripts/road.js` | The road and rider: how it bends in each scene and how it is drawn. |
| `src/scripts/controls.js` | Copy email and the hot reload button. |
| `src/styles/global.css` | Design tokens, base type and shared controls. |
| `public/Pratik-Pawar-Resume.pdf` | The résumé. Replace the file to update it. |
| `scripts/photos.mjs` | Prepares photos for the web. |
| `scripts/check-photos.mjs` | Runs before each build and rejects photos that skipped the import. |
| `scripts/og.mjs` | Renders the 1200 × 630 social preview image. |
| `Caddyfile` | Production server: caching, security headers, `www` redirect, 404 page. |

## Add or change a scene

A scene is any element with `data-stage`. The camera reads these attributes:

| Attribute | Meaning |
|---|---|
| `data-gap` | Scroll distance from the previous scene, in screen heights. |
| `data-hold` | How long the scene stays before it leaves. |
| `data-line` | Bend of the road here: a key of `shapes` in `road.js`. |
| `data-rail` | Chapter name on the progress rail. |
| `data-theme="night"` | The page fades to night for this scene. |
| `data-fx` | `wave`, `fill`, `flare` or `drop`. |

Put `data-fit` on a scene's content box so that it shrinks on short screens.

## Deploy (Railway)

The production service builds from the `main` branch on every push. It hosts
`pratikpwr.me` and `www.pratikpwr.me`. Railpack builds the static site and serves
`dist/` with Caddy (`railway.toml`, `Staticfile`, `Caddyfile`).

`https://pratikpwr.me/health` returns `200` when the site is up.

Do not add a `start` script or `deploy.startCommand`. Either one turns off the
static Caddy deploy.

### What the Caddyfile does

- Sends `www.pratikpwr.me` to `https://pratikpwr.me` with a permanent redirect.
- Caches `/_astro/*` files for one year. Their names contain a content hash.
- Makes pages revalidate on every visit, so a new deploy shows at once.
- Marks Railway's own `*.up.railway.app` domains `noindex`.
- Sends security headers, including a Content Security Policy. The policy allows
  one third party: Umami analytics. If you add a new third-party script or API,
  add its origin to the policy.

## Continuous integration

`.github/workflows/ci.yml` runs on every push to `main` and on every pull request.
It typechecks, builds, and runs the Playwright tests on desktop and mobile. The CI
build is never deployed.

## Analytics

Umami counts visits on `pratikpwr.me` only (`data-domains`). Local and preview
builds do not send data.

---

© Pratik Pawar.
