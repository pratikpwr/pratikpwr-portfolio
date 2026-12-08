import type { WorkItem } from './types';

export const resumeHref = '/Pratik-Pawar-Resume.pdf';

/** All projects. story.ts picks which ones get their own screen; all of them go into the structured data. */
export const workItems: WorkItem[] = [
  {
    id: 'spring-health',
    title: 'Spring Health',
    org: 'HealthTech',
    href: 'https://www.springhealth.com/',
    cta: 'springhealth.com',
    description: 'Member-facing care and booking flows for a mental-health benefits platform.',
    stack: 'Flutter · Firebase · Telehealth APIs',
    art: 'care',
  },
  {
    id: 'nirmo',
    title: 'Nirmo',
    org: 'Personal · AI tooling',
    href: 'https://nirmo.dev',
    cta: 'nirmo.dev',
    description:
      'AI-powered Flutter app builder that turns natural-language prompts into create, edit, and live-preview workflows across multiple device form factors — desktop-first tooling with Claude Sonnet and LLM agents in the loop.',
    stack: 'Flutter · Dart · Node.js · TypeScript · Claude · LLM',
  },
  {
    id: 'eatos-pos',
    title: 'eatOS POS',
    org: 'eatOS · 2023–25',
    href: 'https://play.google.com/store/apps/details?id=com.eatos.pos',
    cta: 'Play Store',
    description:
      'Core restaurant POS for US and UK merchants — inventory, menus, employee management, and multi-gateway payments including physical card readers and tap-to-pay.',
    stack: 'Flutter · Stripe · Adyen · NFC · method channels',
    art: 'pos',
  },
  {
    id: 'eatos-kds',
    title: 'Kitchen Display System',
    org: 'eatOS · 2023–25',
    href: 'https://play.google.com/store/apps/details?id=com.poslabs.eoskds',
    cta: 'Play Store',
    description:
      'Synchronized kitchen ticketing across POS, POP, kiosks, and online ordering so ticket flow stays reliable through peak dinner service.',
    stack: 'Flutter · real-time sync · restaurant ops',
    art: 'kitchen',
  },
  {
    id: 'eatos-pop',
    title: 'Point of Purchase',
    org: 'eatOS · 2023–25',
    href: 'https://www.eatos.com/',
    cta: 'eatos.com',
    description:
      'Handheld ordering and payment companion for floor staff — card and NFC checkout beside the table, wired into the same payment stack as POS.',
    stack: 'Flutter · NFC · payments · handheld UX',
  },
  {
    id: 'setufarm',
    title: 'SetuFarm',
    org: 'FarmSetu · 2021–23',
    href: 'https://play.google.com/store/apps/details?id=co.setu.farm',
    cta: 'Play Store',
    description:
      'Agri-commerce and learning launchpad for Indian farmers — commerce, finance/ops, weather, articles, and courses that helped drive a 30% lift in weekly active users.',
    stack: 'Flutter · Firebase · GraphQL · analytics',
    art: 'farm',
  },
  {
    id: 'setutrade',
    title: 'SetuTrade',
    org: 'FarmSetu · 2021–23',
    href: 'https://play.google.com/store/apps/details?id=co.setu.trade',
    cta: 'Play Store',
    description:
      'Commodity trade recording for buyers and retailers — inbound trade capture built on the same flavors, analytics, Sentry, and payment foundations as SetuFarm.',
    stack: 'Flutter · Firebase · GraphQL · Sentry',
  },
  {
    id: 'nearme',
    title: 'Nearme',
    org: 'DreamCare · 2021',
    href: 'https://play.google.com/store/apps/details?id=com.dcdevelopers.nearme',
    cta: 'Play Store',
    description:
      'Home-services marketplace improved end to end — stability fixes, new features, and SEO on the companion web app that lifted performance by ~20% and improved acquisition.',
    stack: 'Flutter · Maps · SEO · web',
    art: 'nearme',
  },
  {
    id: 'police-patil',
    title: 'Police Patil System',
    org: 'DreamCare · 2021',
    href: 'https://play.google.com/store/apps/details?id=com.dcdevelopers.policepatil',
    cta: 'Play Store',
    description:
      '0→1 digitization of village-assigned activity tracking — mobile reporting plus a Flutter web dashboard with analytics for police administrators.',
    stack: 'Flutter · web dashboard · reporting',
    art: 'patil',
  },
  {
    id: 'graphql-network-devtools',
    title: 'graphql_network_devtools',
    org: 'Open source · pub.dev',
    href: 'https://pub.dev/packages/graphql_network_devtools',
    cta: 'pub.dev',
    description: 'A Flutter DevTools extension that makes GraphQL requests easy to inspect and debug.',
    stack: 'Flutter · Dart · DevTools · GraphQL',
  },
  {
    id: 'safepass',
    title: 'SafePass',
    org: 'Open source',
    href: 'https://github.com/pratikpwr/safepass',
    cta: 'GitHub',
    description:
      'Encrypted offline password manager with local-only storage and a built-in random password generator — security without a cloud dependency.',
    stack: 'Flutter · Dart · Bloc · Encrypt · Hive',
  },
  {
    id: 'college-buddy',
    title: 'College Buddy',
    org: 'Open source',
    href: 'https://github.com/pratikpwr/TimeTable-APP',
    cta: 'GitHub',
    description:
      'Campus timetable and notice app — students see current and upcoming lectures; teachers upload timetables, assignments, and announcements.',
    stack: 'Flutter · Dart · Bloc · Flask · Python',
  },
  {
    id: 'swipeup-news',
    title: 'SwipeUp News',
    org: 'Open source',
    href: 'https://github.com/pratikpwr/SwipeUp-News',
    cta: 'GitHub',
    description:
      'Category-based news reader with detailed article views, powered by NewsAPI.org for live headlines and search.',
    stack: 'Flutter · Dart · REST API',
  },
];
