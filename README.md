# pratikpwr.me — Portfolio

Portfolio of **Pratik Pawar**, Senior Flutter Developer (Nashik, India).

The site uses [Astro 7](https://astro.build). Astro builds static HTML with
self-hosted fonts. The home page is told as one scroll: a camera flies through the
story, scene by scene, and a blue thread runs behind it. No animation libraries.

With JavaScript off, or when the visitor asks for reduced motion, the same scenes
are a normal page of stacked sections.

## The story, in order

Name, about, numbers, the journey year by year, life beyond code, what I do, six
projects, Nirmo, contact.

## Stand-ins to replace

| What | Where |
|---|---|
| The photo (a drawn figure) | `src/components/Portrait.astro` |
| About text, milestone lines, "beyond code" lines | `src/data/story.ts` |
| Stickers (microphone, mug) | `src/components/scenes/Craft.astro` |
| Project pictures (drawings) | `src/components/ProjectArt.astro` |
| Nirmo mock (in place of a product video) | `src/components/scenes/Finale.astro` |

## Design

"Warm paper, tall caps, one blue thread":

- Paper `#ECEAE2` and ink `#121413`. Blue `#2234E0` is for the thread, progress,
  hover and focus.
- Bebas Neue and Sofia Sans Extra Condensed for display, Geist for text, Geist
  Mono for small labels, DM Serif Display on the Nirmo screen only.
- Whole screens change mood: night for the numbers and for "What I do", orange for
  Nirmo.

## Develop

You need **Node.js 22.12 or later**.

```bash
npm install
npm run dev            # http://localhost:4321
npm run check          # Astro and TypeScript diagnostics
npm run build          # writes the site to ./dist
npm run preview        # serves the production build
npm test               # Playwright tests on desktop and mobile
npm run og             # renders public/og.jpg (the social preview card)
```

The tests run against the production build, so run `npm run build` first. If
Playwright cannot find a browser, run `npx playwright install chromium` once.

## Project layout

| Path | What it holds |
|---|---|
| `src/data/story.ts` | The story: about, numbers, milestones, skills, featured projects. |
| `src/data/portfolio.ts` | All projects and the résumé link. |
| `src/components/scenes/` | The scenes, with their styles. |
| `src/scripts/journey.js` | The camera flight and each scene's effect. |
| `src/scripts/thread.js` | The blue thread: its shape in each scene and how it is drawn. |
| `src/scripts/controls.js` | Copy email and the hot reload button. |
| `src/styles/global.css` | Design tokens, base type and shared controls. |
| `public/Pratik-Pawar-Resume.pdf` | The résumé. Replace the file to update it. |
| `scripts/og.mjs` | Renders the 1200 × 630 social preview image. |
| `Caddyfile` | Production server: caching, security headers, `www` redirect, 404 page. |

## Add or change a scene

A scene is any element with `data-stage`. The camera reads these attributes:

| Attribute | Meaning |
|---|---|
| `data-gap` | Scroll distance from the previous scene, in screen heights. |
| `data-hold` | How long the scene stays before it leaves. |
| `data-line` | Shape of the thread here: a key of `shapes` in `thread.js`. |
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
