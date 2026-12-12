// Smooth scroll and the scroll-linked motion of the home page.
// Lenis smooths the scroll. GSAP ScrollTrigger links the motion to the scroll position.
// With reduced motion, the page is a plain page: all content shows and nothing moves.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

// The rail marks the chapter on screen. This works with reduced motion too.
const railLinks = new Map([...document.querySelectorAll('[data-rail-link]')].map((a) => [a.dataset.railLink, a]));
const mark = (id) => railLinks.forEach((a, key) => a.setAttribute('aria-current', String(key === id)));
mark('top');
document.querySelectorAll('[data-chapter], [data-hero]').forEach((section) => {
  ScrollTrigger.create({
    trigger: section,
    start: 'top 55%',
    end: 'bottom 55%',
    onToggle: (self) => self.isActive && mark(section.dataset.hero !== undefined ? 'top' : section.id),
  });
});

if (!reduce) {
  root.classList.add('moving');

  // Smooth scroll, driven by the GSAP clock so both use the same frame.
  const lenis = new Lenis({ anchors: { offset: 0 }, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  // Stop the page while the menu is open.
  const menu = document.querySelector('[data-menu]');
  if (menu) {
    new MutationObserver(() => (menu.open ? lenis.stop() : lenis.start())).observe(menu, { attributes: true, attributeFilter: ['open'] });
  }

  // Parallax: in each landscape, near layers move more than far layers.
  document.querySelectorAll('[data-chapter]').forEach((section) => {
    section.querySelectorAll('[data-depth]').forEach((layer) => {
      const depth = Number(layer.dataset.depth);
      gsap.fromTo(
        layer,
        { yPercent: depth * 14 },
        {
          yPercent: -depth * 10,
          ease: 'none',
          scrollTrigger: { trigger: section, start: 'top bottom', end: 'bottom top', scrub: true },
        },
      );
    });
  });

  // The hero: the rider rides up the road, the far ranges sink and the name goes up and away.
  const hero = document.querySelector('[data-hero]');
  if (hero) {
    // The ride ends when the hero stops being pinned.
    const scrub = { trigger: hero, start: 'top top', end: 'bottom bottom', scrub: true };
    const timeline = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: scrub });
    // The near ground stays still. Layers far away sink more, so the road seems to climb.
    hero.querySelectorAll('.plate > [data-depth]:not([data-name])').forEach((layer) => {
      const depth = Number(layer.dataset.depth);
      if (depth < 0.5) timeline.to(layer, { yPercent: (0.5 - depth) * 16, duration: 1 }, 0);
    });
    const name = hero.querySelector('[data-name]');
    if (name) timeline.to(name, { yPercent: -24, scale: 0.94, autoAlpha: 0, duration: 0.6 }, 0);
    timeline.to(hero.querySelectorAll('[data-hero-meta]'), { autoAlpha: 0, y: -30, duration: 0.4 }, 0);

    const rider = hero.querySelector('[data-rider]');
    const road = hero.querySelector('[data-road]');
    if (rider && road) {
      timeline.to(
        rider,
        {
          motionPath: { path: road, start: 0.24, end: 0.97 },
          scale: 0.12,
          duration: 1,
          transformOrigin: '50% 100%',
        },
        0,
      );
    }
    // The name rises into place on load.
    gsap.from(hero.querySelectorAll('.name > span:not(.visually-hidden)'), {
      yPercent: 40,
      autoAlpha: 0,
      duration: 1.4,
      ease: 'expo.out',
      stagger: 0.12,
    });
  }

  // Content rises into view.
  gsap.utils.toArray('[data-reveal]').forEach((el) => {
    gsap.from(el, {
      y: 48,
      autoAlpha: 0,
      duration: 1.1,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 88%' },
    });
  });

  // The milestone road draws as the page moves.
  const line = document.querySelector('[data-line]');
  if (line) {
    gsap.to(line, {
      scaleY: 1,
      ease: 'none',
      scrollTrigger: { trigger: '[data-milestones]', start: 'top 70%', end: 'bottom 60%', scrub: true },
    });
  }

  // The route map draws itself.
  const route = document.querySelector('[data-route]');
  if (route) {
    gsap.to(route, {
      strokeDashoffset: 0,
      ease: 'none',
      scrollTrigger: { trigger: route.closest('figure'), start: 'top 80%', end: 'bottom 40%', scrub: true },
    });
  }

  // Counters count up once.
  document.querySelectorAll('[data-count]').forEach((el) => {
    const value = Number(el.dataset.count);
    const counter = { n: 0 };
    gsap.to(counter, {
      n: value,
      duration: 1.6,
      ease: 'power2.out',
      scrollTrigger: { trigger: el, start: 'top 85%' },
      onUpdate: () => (el.textContent = String(Math.round(counter.n))),
    });
  });

  // Nirmo: the prompt types itself, then the app builds.
  const nirmo = document.querySelector('[data-nirmo]');
  if (nirmo) {
    const typed = nirmo.querySelector('[data-type]');
    const text = typed.dataset.type;
    const state = { n: 0 };
    const build = gsap.timeline({ paused: true });
    build
      .set(typed, { textContent: '' })
      .to(state, {
        n: text.length,
        duration: text.length * 0.035,
        ease: 'none',
        onUpdate: () => (typed.textContent = text.slice(0, Math.round(state.n))),
      })
      .from(nirmo.querySelectorAll('[data-build]'), { autoAlpha: 0, y: 14, stagger: 0.12, duration: 0.5, ease: 'back.out(2)' });
    ScrollTrigger.create({ trigger: nirmo, start: 'top 75%', once: true, onEnter: () => build.play() });
  }

  // Fonts and images change sizes; measure again when everything is in.
  addEventListener('load', () => ScrollTrigger.refresh());
} else {
  // Reduced motion: show the finished states.
  document.querySelector('[data-line]')?.style.setProperty('transform', 'none');
  document.querySelector('[data-route]')?.style.setProperty('stroke-dashoffset', '0');
}
