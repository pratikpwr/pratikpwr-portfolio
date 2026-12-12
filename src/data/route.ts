// The Ladakh ride, stop by stop. Each chapter of the home page is one stop.
// Altitudes are approximate. Latitude and longitude place the stop on the route map.

export type Scene = 'valley' | 'river' | 'town' | 'dunes' | 'lake' | 'pass' | 'meadow';

export type Stop = {
  id: string;
  place: string;
  altitude: number;
  lat: number;
  lon: number;
  /** The landscape drawn behind the chapter. */
  scene?: Scene;
  /** The section of the home page at this stop. */
  section?: string;
  /** The rail label for the section. */
  label?: string;
};

/** All the stops of the ride, in order. Stops without a section show only on the map. */
export const route: Stop[] = [
  { id: 'manali', place: 'Manali', altitude: 2050, lat: 32.24, lon: 77.19, scene: 'valley', section: 'about', label: 'About' },
  { id: 'jispa', place: 'Jispa', altitude: 3200, lat: 32.64, lon: 77.19, scene: 'river', section: 'journey', label: 'The road so far' },
  { id: 'leh', place: 'Leh', altitude: 3500, lat: 34.15, lon: 77.58, scene: 'town', section: 'numbers', label: 'In numbers' },
  { id: 'nubra', place: 'Nubra', altitude: 3144, lat: 34.55, lon: 77.56, scene: 'dunes', section: 'work', label: 'Work' },
  { id: 'turtuk', place: 'Turtuk', altitude: 2900, lat: 34.85, lon: 76.83 },
  { id: 'pangong', place: 'Pangong Tso', altitude: 4225, lat: 33.92, lon: 78.45, scene: 'lake', section: 'nirmo', label: 'Nirmo' },
  { id: 'hanle', place: 'Hanle', altitude: 4500, lat: 32.78, lon: 78.97 },
  { id: 'umling', place: 'Umling La', altitude: 5798, lat: 32.7, lon: 79.28, scene: 'pass', section: 'craft', label: 'What I do' },
  { id: 'tsomoriri', place: 'Tso Moriri', altitude: 4522, lat: 32.97, lon: 78.26, scene: 'meadow', section: 'rides', label: 'From the saddle' },
  { id: 'kargil', place: 'Kargil', altitude: 2676, lat: 34.56, lon: 76.13 },
  { id: 'srinagar', place: 'Srinagar', altitude: 1585, lat: 34.08, lon: 74.8, scene: 'valley', section: 'contact', label: 'Say hello' },
];

/** The stops that carry a chapter of the home page. */
export const chapters = route.filter((stop): stop is Required<Stop> => Boolean(stop.section));

export const metres = (n: number) => `${n.toLocaleString('en-IN')} m`;
