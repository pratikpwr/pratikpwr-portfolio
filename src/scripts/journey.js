// The camera flight. Scrolling moves a camera forward; each scene grows out of the
// distance, holds, then rushes past. Without this script (or with reduced motion)
// the scenes are ordinary sections in a normal page.
import { buildRoad, drawRoad } from './road.js';

const IN = 1; // scroll (in viewport heights) a scene takes to arrive
const OUT = 0.8; // and to fly past
const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));
const lerp = (a, b, t) => a + (b - a) * t;

const root = document.documentElement;
const stages = [...document.querySelectorAll('[data-stage]')];

if (root.classList.contains('is3d') && stages.length) fly();

function fly() {
  const canvas = document.querySelector('[data-road]');
  const spacer = document.querySelector('[data-spacer]');
  const rail = document.querySelector('[data-rail-hud]');
  const header = document.querySelector('[data-header]');
  const context = canvas.getContext('2d');

  /* ---------- timeline ---------- */
  let total = 0;
  const scenes = stages.map((el, i) => {
    const hold = Number(el.dataset.hold ?? 0.5);
    const start = i === 0 ? 0 : total + Number(el.dataset.gap ?? 1.1);
    total = start + hold;
    return {
      el,
      start,
      hold,
      fx: el.dataset.fx,
      night: el.dataset.theme === 'night',
      fit: el.querySelector('[data-fit]'),
      words: el.querySelector('[data-fit], .foot, .end'),
      letters: [...el.querySelectorAll('[data-letter]')],
      counts: [...el.querySelectorAll('[data-count]')],
      p: -1,
      q: 0,
      base: 1,
    };
  });
  const last = scenes[scenes.length - 1];

  const road = buildRoad(
    scenes.map((s, i) => ({
      shape: s.el.dataset.line,
      anchor: i === 0 ? 0 : s === last ? s.start + s.hold : s.start + s.hold / 2,
    })),
  );

  /* ---------- layout ---------- */
  let width = 0;
  let height = 0;
  let ratio = 1;

  function measure() {
    width = root.clientWidth;
    height = window.innerHeight;
    ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    spacer.style.height = `${(total + 1) * height}px`;
    // Shrink any scene that is taller than the screen.
    for (const s of scenes) {
      s.base = s.fit ? Math.min(1, (height - 120) / s.fit.offsetHeight) : 1;
      s.el.dataset.at = String(spot(s));
    }
    buildRail();
    for (const s of scenes) if (s.fx === 'drop') measureDrop(s);
  }

  // Where a link or focus lands in a scene. The last one lands at its very end,
  // when the headline has finished dropping into place.
  const spot = (s) => Math.ceil((s.start + (s === last ? s.hold : Math.min(s.hold * 0.6, 0.4))) * height);

  /* ---------- rail ---------- */
  const chapters = scenes.filter((s) => s.el.dataset.rail);
  function buildRail() {
    if (!rail) return;
    rail.querySelectorAll('.tick').forEach((tick) => tick.remove());
    for (const chapter of chapters) {
      const tick = document.createElement('i');
      tick.className = 'tick';
      tick.style.top = `${(chapter.start / total) * 100}%`;
      chapter.tick = tick;
      rail.append(tick);
    }
  }

  function updateRail(camera) {
    if (!rail) return;
    rail.style.setProperty('--p', clamp(camera / total).toFixed(4));
    let index = 0;
    chapters.forEach((chapter, i) => {
      const reached = camera >= chapter.start - 0.5;
      chapter.tick?.classList.toggle('on', reached);
      if (reached) index = i;
    });
    rail.querySelector('[data-rail-number]').textContent = String(index + 1).padStart(2, '0');
    rail.querySelector('[data-rail-name]').textContent = chapters[index].el.dataset.rail;
  }

  /* ---------- colours: paper fades to night and back ---------- */
  const paper = { '--paper': [236, 234, 226], '--ink': [18, 20, 19], '--soft': [94, 99, 96], '--line': [211, 208, 198], '--accent': [34, 52, 224], '--edge': [32, 34, 37], '--centre': [247, 189, 0], '--asphalt': [66, 68, 72] };
  const night = { '--paper': [11, 12, 11], '--ink': [241, 241, 238], '--soft': [154, 160, 156], '--line': [42, 45, 43], '--accent': [124, 138, 255], '--edge': [116, 122, 128], '--centre': [255, 205, 40], '--asphalt': [46, 48, 52] };
  const colors = { paper: 'rgb(236, 234, 226)', ink: 'rgb(18, 20, 19)', accent: 'rgb(34, 52, 224)', flare: '#f47920', edge: 'rgb(32, 34, 37)', centre: 'rgb(247, 189, 0)', asphalt: 'rgb(66, 68, 72)', night: 0 };
  let lastShade = -1;

  function shade(amount) {
    if (Math.abs(amount - lastShade) < 0.004) return;
    lastShade = amount;
    for (const key of Object.keys(paper)) {
      const mix = paper[key].map((v, i) => Math.round(lerp(v, night[key][i], amount)));
      root.style.setProperty(key, `rgb(${mix.join(', ')})`);
      const name = key.slice(2);
      if (name in colors) colors[name] = `rgb(${mix.join(', ')})`;
    }
  }

  /* ---------- scene effects ---------- */
  function wave(scene, camera) {
    const away = Math.max(0, -scene.p);
    scene.letters.forEach((letter, i) => {
      const phase = i * 0.7 + camera * 5;
      letter.style.transform = away
        ? `translateY(${Math.sin(phase) * away * 46}px) rotate(${Math.cos(phase) * away * 12}deg)`
        : '';
    });
  }

  function fill(scene) {
    const progress = clamp(scene.q * 1.35);
    scene.letters.forEach((letter, i) => {
      letter.style.setProperty('--fill', `${clamp(progress * scene.letters.length - i) * 100}%`);
    });
    scene.el.style.setProperty('--progress', progress.toFixed(4));
  }

  // The headline's letters hang under a parachute, then drop into place.
  function measureDrop(scene) {
    scene.letters.forEach((letter) => (letter.style.transform = ''));
    scene.el.style.transform = '';
    scene.home = scene.letters.map((letter) => {
      const box = letter.getBoundingClientRect();
      return [box.left + box.width / 2, box.top + box.height / 2];
    });
  }

  function drop(scene) {
    const { q } = scene;
    const chute = scene.el.querySelector('[data-chute]');
    const glide = clamp(q / 0.9);
    const x = lerp(width * 0.16, width * 0.86, glide);
    const y = lerp(-height * 0.3, height * 0.2, Math.min(1, glide * 1.8));
    if (chute) {
      chute.style.transform = `translate(${x}px, ${y}px) rotate(${Math.sin(q * 14) * 8}deg)`;
      chute.style.opacity = String(clamp((0.97 - q) * 6));
    }
    scene.letters.forEach((letter, i) => {
      const home = scene.home?.[i];
      if (!home) return;
      const t = clamp((q - 0.28 - i * 0.017) / 0.3);
      const eased = 1 - (1 - t) ** 3;
      const dx = (x - home[0]) * (1 - eased);
      const dy = (y + 62 + i * 15 - home[1]) * (1 - eased);
      letter.style.transform = `translate(${dx}px, ${dy}px) rotate(${(1 - eased) * ((i % 2 ? 1 : -1) * 18)}deg) scale(${lerp(0.16, 1, eased)})`;
    });
  }

  function type(scene) {
    const prompt = scene.el.querySelector('[data-type]');
    if (prompt) {
      const text = prompt.dataset.type;
      const length = Math.round(clamp(scene.q * 1.8) * text.length);
      if (prompt.textContent.length !== length) prompt.textContent = text.slice(0, length);
    }
    scene.el.querySelectorAll('[data-build]').forEach((block, i) => {
      block.classList.toggle('built', scene.q > 0.55 + i * 0.07);
    });
  }

  /* ---------- one frame ---------- */
  function render(camera) {
    let dusk = 0;
    let covered = 0;
    let coverTheme = '';

    for (const s of scenes) {
      const end = s.start + s.hold;
      let p = 0;
      if (camera < s.start) p = Math.max(-1, (camera - s.start) / IN);
      else if (camera > end && s !== last) p = Math.min(1, (camera - end) / OUT);
      s.p = p;
      // q runs 0 to 1 from just before the scene lands until it starts to leave.
      s.q = clamp((camera - (s.start - 0.5)) / (s.hold + 0.5));

      const shown = Math.abs(p) < 1;
      const near = Math.abs(p) < 0.3;
      s.el.classList.toggle('live', near);
      if (!shown) {
        s.el.style.opacity = '0';
        continue;
      }

      if (s.night) dusk = Math.max(dusk, clamp(1.25 - Math.abs(p) * 1.5));

      if (s.fx === 'flare') {
        // A circle opens to fill the screen, then the whole panel tips away.
        const open = clamp((p + 0.85) / 0.55);
        const leave = clamp(p);
        const panel = s.el.querySelector('[data-panel]');
        s.el.style.opacity = String(clamp((1 - leave) * 2.5));
        panel.style.clipPath = p < -0.28 ? `circle(${open * open * 76}% at 50% 50%)` : 'none';
        panel.style.transform = leave
          ? `perspective(1200px) scale(${1 - leave * 0.62}) rotateX(${leave * 24}deg)`
          : '';
        s.el.style.setProperty('--reveal', clamp((p + 0.34) / 0.3).toFixed(3));
        if (s.fit) s.fit.style.transform = s.base < 1 ? `scale(${s.base})` : '';
        const cover = p < 0 ? clamp((open - 0.8) * 5) : clamp(1 - leave * 6);
        if (cover > covered) {
          covered = cover;
          coverTheme = panel.dataset.theme ?? '';
        }
        type(s);
      } else if (s.fx === 'drop') {
        s.el.style.opacity = String(clamp((p + 0.45) * 2.5));
        drop(s);
      } else {
        const hold = clamp((camera - s.start) / s.hold);
        const scale = p < 0 ? 0.2 + 0.8 * (1 + p) ** 2 : 1 + 0.035 * hold + 2.4 * p * p;
        s.el.style.opacity = String(p < 0 ? clamp((1 + p) ** 2 * 1.15) : (1 - p) ** 1.6);
        s.el.style.transform = `scale(${scale * s.base})`;
        if (s.fx === 'wave' || s.fx === 'fill') wave(s, camera);
      }

      if (s.fx === 'fill') fill(s);
      for (const count of s.counts) {
        const value = String(Math.round(Number(count.dataset.count) * clamp((p + 0.75) / 0.75)));
        if (count.textContent !== value) count.textContent = value;
      }
    }

    colors.night = dusk;
    shade(dusk);
    const theme = covered > 0.5 ? coverTheme : '';
    for (const el of [header, rail]) {
      if (!el) continue;
      if (theme) el.dataset.theme = theme;
      else delete el.dataset.theme;
    }
    updateRail(camera);
    const onScreen = scenes.find((s) => s.el.classList.contains('live') && s.fx !== 'flare');
    // The words themselves, not the box around them, so only real text makes the rider fade.
    const words = onScreen?.words
      ? [...onScreen.words.querySelectorAll('*')]
          .filter((el) => !el.children.length && el.textContent.trim())
          .map((el) => el.getBoundingClientRect())
      : undefined;
    const rider = drawRoad(context, road, { camera, width, height, colors, words, drawn });
    canvas.dataset.rider = rider ? `${Math.round(rider[0])},${Math.round(rider[1])}` : '';
    canvas.dataset.faded = String(Boolean(rider) && rider[2] < 0.5);
  }

  /* ---------- loop: the camera eases after the scroll position ---------- */
  const target = () => clamp(window.scrollY / height, 0, total);
  let camera = 0;
  let drawn = 0;
  let frame = 0;
  let previous = 0;
  let born = 0;

  function tick(now) {
    born ||= now;
    const elapsed = Math.min(64, now - (previous || now));
    previous = now;
    const goal = target();
    camera = lerp(camera, goal, 1 - Math.exp(-elapsed / 140));
    if (Math.abs(goal - camera) < 0.0008) camera = goal;
    drawn = 1 - (1 - clamp((now - born) / 2400)) ** 3;
    root.classList.toggle('moving', Math.abs(goal - camera) > 0.01);
    render(camera);
    frame = camera !== goal || drawn < 1 ? requestAnimationFrame(tick) : 0;
    if (!frame) previous = 0;
  }
  const wake = () => {
    frame ||= requestAnimationFrame(tick);
  };

  /* ---------- links and focus jump to scenes ---------- */
  const sceneFor = (id) => (id ? scenes.find((s) => s.el.id === id) : undefined);
  const jump = (scene) => window.scrollTo({ top: spot(scene), behavior: 'instant' });

  document.addEventListener('click', (event) => {
    // A modified click means "open in a new tab": leave it to the browser.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
    if (!link) return;
    const id = link.getAttribute('href').slice(1);
    const scene = sceneFor(id);
    if (!scene) return;
    event.preventDefault();
    history.pushState(null, '', `#${id}`);
    // Let the menu close first, so the page can scroll again.
    requestAnimationFrame(() => {
      jump(scene);
      // Focus goes with the visitor, so the next Tab carries on from this scene.
      scene.el.tabIndex = -1;
      scene.el.focus({ preventScroll: true });
    });
  });
  // Coming back to the window focuses the same element again. That is not a request
  // to go back to its scene.
  let parked = null;
  addEventListener('blur', () => (parked = document.activeElement));
  document.addEventListener('focusin', (event) => {
    const returned = event.target === parked;
    parked = null;
    if (returned) return;
    const el = event.target instanceof Element ? event.target.closest('[data-stage]') : null;
    const scene = scenes.find((s) => s.el === el);
    if (scene && Math.abs(scene.p) > 0.3) jump(scene);
  });
  addEventListener('popstate', () => {
    const scene = sceneFor(location.hash.slice(1));
    if (scene) jump(scene);
  });

  addEventListener('scroll', wake, { passive: true });
  const touch = matchMedia('(pointer: coarse)');
  addEventListener('resize', () => {
    // Phone browser bars change the height a little while scrolling. Ignore that.
    const slack = touch.matches ? 140 : 1;
    if (root.clientWidth === width && Math.abs(window.innerHeight - height) < slack) return;
    const at = target();
    measure();
    window.scrollTo({ top: at * height, behavior: 'instant' });
    wake();
  });

  // Give the page its scroll length at once, so the browser can put a returning
  // visitor back where they were.
  root.dataset.flying = 'true';
  measure();
  const returning = /reload|back_forward/.test(performance.getEntriesByType('navigation')[0]?.type);

  document.fonts.ready.then(() => {
    measure();
    const start = returning ? undefined : sceneFor(location.hash.slice(1));
    if (start) jump(start);
    camera = target();
    root.dataset.ready = 'true';
    wake();
  });
}
