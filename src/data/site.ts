// Site-wide settings. Change these values to update the whole site.
// STAND-INS: `youtube` and `instagram` are null until the real links are known.

export const site = {
  name: 'Pratik Pawar',
  title: 'Senior Flutter Developer',
  since: 2021,
  tagline: 'Store-ready Flutter apps by week. A motorcycle and a camera by weekend.',
  email: 'pratiksatishpawar@gmail.com',
  bike: 'Royal Enfield Himalayan',
};

/** The vlog channel. Set `channelId` to show the latest videos (read from the channel feed at build time). */
export const youtube: { url: string; channelId: string | null } | null = null;

/** The Instagram page, for example { handle: 'name', url: 'https://www.instagram.com/name/' }. */
export const instagram: { handle: string; url: string } | null = null;

export const socials = [
  { href: 'https://github.com/pratikpwr', label: 'GitHub' },
  { href: 'https://www.linkedin.com/in/pratikpwr/', label: 'LinkedIn' },
  { href: 'https://x.com/impratikpwr', label: 'X' },
];
