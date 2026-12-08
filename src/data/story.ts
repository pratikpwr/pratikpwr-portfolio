// The story, scene by scene. Facts come from the résumé.
// STAND-INS to replace with your own words: `about`, `bike`, `beyond`, and each milestone's `line`.
// Trips are in src/content/trips/.

export const about = {
  title: ['Senior Flutter', 'developer'],
  text: 'I’m Pratik Pawar, a Flutter developer in Nashik, India. Since 2021 I have built apps for HealthTech, restaurant tech and agri-tech. I care about the whole life of an app: the architecture underneath it, the tests around it and the person tapping on it. When the laptop is shut, I ride.',
};

export const bike = {
  label: 'Off the clock',
  title: ['Two wheels', 'and a camera'],
  text: 'Weekends go to the ghats around Nashik, and the long break goes to somewhere further. This is the machine that gets me there. Its name and story to come.',
};

export const numbers = [
  { label: 'Building since', value: 2021, fixed: true },
  { label: 'Apps shipped', value: 11 },
  { label: 'On the Play Store', value: 6 },
];

export type Milestone = {
  year: string;
  label: string;
  line: string;
  icon: 'study' | 'phone' | 'sprout' | 'card' | 'tests';
};

export const milestones: Milestone[] = [
  { year: '2018', label: 'Start', line: 'Began computer science engineering at SITRC, Nashik.', icon: 'study' },
  { year: '2021', label: 'First Flutter job', line: 'DreamCare: Nearme and Police Patil, on phones and the web.', icon: 'phone' },
  { year: '2021', label: 'FarmSetu', line: 'Apps for Indian farmers. Weekly active users up 30%.', icon: 'sprout' },
  { year: '2023', label: 'eatOS', line: 'Card readers and tap to pay. Transaction costs down 12%.', icon: 'card' },
  { year: '2025', label: 'Incubyte', line: 'Software craft: tests first, pairing, and a GraphQL DevTools extension on pub.dev.', icon: 'tests' },
];

export const beyond = ['Flutter Nashik speaker', 'Tech meetup host', 'Weekend rider', 'Films the road'];

export const craft = [
  { name: 'Flutter apps', detail: 'Android · iOS · web' },
  { name: 'Payments', detail: 'Stripe · Adyen · NFC' },
  { name: 'Architecture', detail: 'Clean · MVVM · Bloc · Riverpod' },
  { name: 'Testing', detail: 'TDD · CI/CD' },
  { name: 'AI tooling', detail: 'Claude Code · Cursor · LLMs' },
  { name: 'Developer tools', detail: 'DevTools · Mason' },
];

/** The six projects that fly in one by one. `id` matches an item in portfolio.ts. */
export const featured = [
  { id: 'spring-health', kind: 'Care and booking flows' },
  { id: 'eatos-pos', kind: 'Restaurant point of sale' },
  { id: 'eatos-kds', kind: 'Real-time kitchen tickets' },
  { id: 'setufarm', kind: 'Commerce and learning for farmers' },
  { id: 'police-patil', kind: 'Village activity reporting' },
  { id: 'nearme', kind: 'Home services marketplace' },
];
