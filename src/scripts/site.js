// Progressive motion. Every piece of content is in the HTML already; this only moves it.

const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (n) => Math.min(1, Math.max(0, n));
const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/* Header theme, progress rail and the outline headline all follow the scroll. */
const header = document.querySelector('[data-header]');
const rail = document.querySelector('[data-rail-hud]');
const sections = [...document.querySelectorAll('[data-rail]')];
const headline = document.querySelector('[data-fill]');
const letters = headline ? [...headline.querySelectorAll('[data-letter]')] : [];

const setTheme = (el, theme) => {
  if (!el) return;
  if (theme) el.dataset.theme = theme;
  else delete el.dataset.theme;
};

const sectionAt = (y) =>
  sections.find((section) => {
    const box = section.getBoundingClientRect();
    return box.top <= y && box.bottom > y;
  });

function fillHeadline() {
  if (!headline || still) return;
  const view = window.innerHeight;
  const progress = clamp((view * 0.92 - headline.getBoundingClientRect().top) / (view * 0.6));
  // Fill letter by letter, so the ink runs across the words in reading order.
  letters.forEach((letter, i) => {
    letter.style.setProperty('--fill', `${clamp(progress * letters.length - i) * 100}%`);
  });
}

function follow() {
  if (header) {
    header.toggleAttribute('data-scrolled', window.scrollY > 8);
    setTheme(header, sectionAt(header.offsetHeight / 2)?.dataset.theme);
  }

  if (rail && sections.length) {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const progress = max > 0 ? clamp(window.scrollY / max) : 0;
    rail.style.setProperty('--p', progress.toFixed(4));

    const box = rail.getBoundingClientRect();
    setTheme(rail, sectionAt(box.top + progress * box.height)?.dataset.theme);

    const current = sectionAt(window.innerHeight / 2) ?? sections[0];
    const index = progress >= 0.999 ? sections.length - 1 : sections.indexOf(current);
    rail.querySelector('[data-rail-number]').textContent = String(index + 1).padStart(2, '0');
    rail.querySelector('[data-rail-name]').textContent = sections[index].dataset.rail;
  }

  fillHeadline();
}

let queued = false;
const schedule = () => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    follow();
  });
};
addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', schedule);
follow();

/* Numbers count up the first time they come into view. */
const counters = document.querySelectorAll('[data-count]');
if (!still && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        const target = Number(entry.target.dataset.count);
        let start;
        const step = (now) => {
          start ??= now;
          const t = clamp((now - start) / 1800);
          entry.target.textContent = String(Math.round(target * easeOut(t)));
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
    },
    { threshold: 0.6 },
  );
  counters.forEach((counter) => observer.observe(counter));
}

/* The blue thread: one long line that crosses the name and ends in a loop. */
const canvas = document.querySelector('[data-thread]');
const nameBox = document.querySelector('[data-name]');
if (canvas && nameBox) {
  // Control points in a reference frame where the name box is 740 × 217 at (110, 166).
  const curves = [
    [[920, 300], [760, 304], [330, 420], [150, 440]],
    [[150, 440], [70, 448], [74, 428], [118, 406]],
    [[118, 406], [150, 390], [184, 378], [226, 364]],
  ];
  const bezier = (p, t) =>
    [0, 1].map(
      (k) => (1 - t) ** 3 * p[0][k] + 3 * (1 - t) ** 2 * t * p[1][k] + 3 * (1 - t) * t * t * p[2][k] + t ** 3 * p[3][k],
    );
  const points = curves.flatMap((curve) => Array.from({ length: 90 }, (_, i) => bezier(curve, i / 90)));
  points.push(curves[2][3]);

  let drawn = still ? 1 : 0;

  const draw = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (!width) return;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio;
    canvas.height = height * ratio;

    // Layout offsets ignore transforms, so the rising letters do not move the thread.
    const left = nameBox.offsetLeft;
    const top = nameBox.offsetTop;
    const place = ([x, y]) => [
      left + ((x - 110) / 740) * nameBox.offsetWidth,
      top + ((y - 166) / 217) * Math.min(nameBox.offsetHeight, nameBox.offsetWidth * 0.3),
    ];
    // On a stacked (tall) name, push the line below the middle of the two words.
    const drop = Math.max(0, nameBox.offsetHeight - nameBox.offsetWidth * 0.3);

    const context = canvas.getContext('2d');
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.lineCap = 'round';

    const last = Math.max(1, Math.floor(easeOut(drawn) * (points.length - 1)));
    let previous = place(points[0]);
    for (let i = 1; i <= last; i++) {
      const u = i / (points.length - 1);
      const next = place(points[i]);
      const alpha = u < 0.55 ? 1 - u * 0.6 : Math.max(0.14, 0.67 - (u - 0.55) * 1.6);
      context.strokeStyle = `rgba(34, 52, 224, ${alpha})`;
      context.lineWidth = 2.6 - u * 1.9;
      context.beginPath();
      context.moveTo(previous[0], previous[1] + drop);
      context.lineTo(next[0], next[1] + drop);
      context.stroke();
      previous = next;
    }

    const [x, y] = [previous[0], previous[1] + drop];
    context.fillStyle = 'rgba(34, 52, 224, 0.22)';
    context.beginPath();
    context.arc(x, y, 7, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgb(34, 52, 224)';
    context.beginPath();
    context.arc(x, y, 2.8, 0, Math.PI * 2);
    context.fill();
  };

  new ResizeObserver(draw).observe(canvas);
  document.fonts.ready.then(() => {
    if (still) return draw();
    let start;
    const step = (now) => {
      start ??= now;
      drawn = clamp((now - start) / 2600);
      draw();
      if (drawn < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
