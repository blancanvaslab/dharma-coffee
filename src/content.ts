/**
 * All visitor-facing content lives here.
 * Every fact is sourced in docs/facts.md. Do not add years, products, prices,
 * reviews or facilities that are not verified there.
 *
 * Optional chapters are switched with the `show` flags below. A chapter whose flag
 * is false is removed from the page AND from the navigation.
 */

export const show = {
  /** 05 / The Space: needs rights-cleared café photography (see docs/assets.md). */
  space: false,
  /** 08 / Guest voices: needs an attributable review with reuse permission. */
  guestVoices: false,
  /** Prices are hidden because the latest official catalogue (Jul–Sep 2026) may be out of date. */
  prices: false,
} as const;

export const brand = {
  name: 'Dharma Boutique Roastery',
  wordmark: 'Dharma',
  sub: 'Boutique Roastery',
  city: 'Semarang',
};

export const contact = {
  addressLines: ['Jl. Wotgandul Barat No. 14', 'Kranggan, Semarang Tengah', 'Semarang, Central Java 50137'],
  addressShort: 'Jl. Wotgandul Barat No. 14, Semarang',
  directionsUrl:
    'https://www.google.com/maps/search/?api=1&query=Dharma%20Boutique%20Roastery%2C%20Jl.%20Wotgandul%20Barat%20No.14%2C%20Kranggan%2C%20Semarang',
  whatsappDisplay: '+62 877 4526 7123',
  whatsappUrl: 'https://wa.me/6287745267123',
  email: 'hello@dharmaboutiqueroastery.com',
  instagramHandle: '@dharmaboutiqueroastery',
  instagramUrl: 'https://www.instagram.com/dharmaboutiqueroastery/',
  catalogueUrl: 'https://heyzine.com/flip-book/0e87fb392d.html',
  hours: [
    { label: 'Café & roastery', value: 'Monday – Saturday', detail: '9.00 – 16.30' },
    { label: 'Museum tour', value: 'Friday & Saturday', detail: '11.00 and 13.00' },
    { label: 'Sunday', value: 'Closed', detail: '' },
  ],
};

export const nav = [
  { id: 'story', label: 'Our Story' },
  { id: 'roastery', label: 'Roastery' },
  { id: 'coffee', label: 'Coffee' },
  { id: 'journal', label: 'Journal' },
  { id: 'life', label: 'Life at Dharma' },
  { id: 'visit', label: 'Visit Us' },
] as const;

export const hero = {
  titleBold: 'Old Soul.',
  titleItalic: 'Fresh Roast.',
  lines: ['A little corner of Semarang.', 'A long history of coffee.'],
  explore: 'Explore',
};

export const story = {
  title: 'Before your first sip, there was a story.',
  intro:
    'Dharma Boutique Roastery is a historic coffee roasting house that has worked for more than a century. The story moved from West Java to Central Java before it found the street it still calls home.',
  /**
   * Verified milestones (see docs/facts.md). Coordinates place each checkpoint on the atlas:
   * Cimahi and Semarang are city centres, because the exact earlier sites are not documented;
   * No. 14 is the address itself (Google Maps place, checked Dec 2026).
   */
  milestones: [
    {
      year: '1915',
      short: 'Cimahi',
      place: 'Cimahi, near Bandung',
      text: 'The story begins in Cimahi, near Bandung.',
      card: 'Our story began in 1915 in Cimahi, near Bandung in West Java. The town is on record, but the exact site of those first years is not, so the map marks Cimahi itself rather than an address.',
      at: 'cimahi' as const,
    },
    {
      year: '1924',
      short: 'Semarang',
      place: 'Semarang',
      text: 'The roasting house officially starts operating in Semarang.',
      card: 'In 1924 the roasting house officially started operating in Semarang, on the north coast of Central Java, about 320 km east of Cimahi. Its first address in the city is not recorded, so the map marks Semarang itself.',
      at: 'semarang' as const,
    },
    {
      year: '1926',
      short: 'No. 14',
      place: 'Wotgandul Barat No. 14',
      text: 'It settles on Wotgandul Barat, a busy street in Semarang’s Chinatown, where it continues today.',
      card: 'In 1926 the house settled at Wotgandul Barat No. 14, a bustling street in Semarang’s Chinatown, and it is still here today. Of every place in the story, this is the only one with a street address on record.',
      at: 'no14' as const,
    },
    {
      year: 'Today',
      short: 'Today',
      place: 'Roastery & coffee shop',
      text: 'Roasting carries on at the same address, and the house now serves freshly brewed coffee too.',
      card: 'Roasting carries on at the same address, and the house now serves freshly brewed coffee too.',
      at: 'no14' as const,
    },
  ],
  places: {
    cimahi: { name: 'Cimahi', lon: 107.5425, lat: -6.8722, approx: true },
    semarang: { name: 'Semarang', lon: 110.4167, lat: -6.9667, approx: true },
    no14: { name: 'Jl. Wotgandul Barat No. 14', lon: 110.42453, lat: -6.97891, approx: false },
  },
  /** The last card: the same checkpoint as 1926, now with the visit details from `contact` */
  destination: { name: 'Dharma Boutique Roastery', cta: 'Get directions' },
  skip: 'Skip the journey',
  routeNote: 'The line links the places in the story. It is not a recorded travel route.',
};

export const roastery = {
  title: 'Before the brew comes the roast.',
  intro: 'Every cup here starts as a hard, green seed. Follow one bean through the heat.',
  beats: [
    {
      n: '01',
      name: 'Green',
      text: 'Dense, pale and smelling of grass. The raw bean still holds its water, and none of the flavour you know is there yet.',
      alt: 'Engraving of a small, smooth green coffee bean with light hatching.',
    },
    {
      n: '02',
      name: 'Expansion',
      text: 'Heat drives the moisture out. The bean swells, grows lighter and turns from green to yellow to brown.',
      alt: 'Engraving of a larger, swollen coffee bean with denser hatching.',
    },
    {
      n: '03',
      name: 'The split',
      text: 'Pressure cracks the bean along its centre cut. Sugars caramelise, and the smell of coffee finally fills the room.',
      alt: 'Engraving of a dark roasted coffee bean, cracked open along its centre.',
    },
  ],
  note: 'A general guide to what heat does to coffee. Each origin is roasted to its own profile, so ask at the counter how today’s beans were taken.',
};

export type Bean = { name: string };
export type Collection = { id: string; title: string; titleItalic: string; blurb: string; beans: Bean[] };

/** Names as printed in the official Product Catalogue (Jul – Sep 2026). */
export const coffee = {
  title: 'What’s in the cup?',
  intro: 'Indonesian beans, roasted in Semarang. Availability changes with each roast, so ask what is on the shelf today.',
  collections: [
    {
      id: 'arabica',
      title: 'The Arabica',
      titleItalic: 'Collection',
      blurb: 'Twenty-five Arabica coffees, from Bajawa to Toraja.',
      beans: [
        'Arabica Bajawa', 'Bener Meriah Wine', 'Arabica Halu', 'Ijen Caramella', 'Arabica Ijen Wine', 'Java Ratamba Wine',
        'Kayu Aro Anaerob', 'Arabica Kelir Anaerob', 'Arabica Kelir Natural', 'Arabica Kelir Wine', 'Kintamani Wine', 'Arabica Loa',
        'Malabar Extended', 'Malabar Luwak', 'Malabar Wine', 'Arabica Manglayang', 'Manglayang Wine', 'Pantan Musara',
        'Papua Wamena', 'Posong Natural', 'Pulosari Wine', 'Sidikalang Wine', 'Solok Radjo', 'Toraja Pulu-Pulu', 'Toraja Sesean',
      ].map((name) => ({ name })),
    },
    {
      id: 'robusta',
      title: 'The Robusta',
      titleItalic: 'Collection',
      blurb: 'Eight Robusta coffees, from Bajawa to Temanggung.',
      beans: [
        'Robusta Bajawa', 'Dharmalux FW', 'Robusta Gayo', 'Robusta Java Mocca', 'Robusta Lanang', 'Robusta NTB Luwak',
        'Nusantara Honey', 'Robusta Temanggung',
      ].map((name) => ({ name })),
    },
    {
      id: 'special',
      title: 'The Special',
      titleItalic: 'Varieties',
      blurb: 'Two Yellow Caturra coffees from Malabar.',
      beans: ['Yellow Caturra Malabar Honey', 'Yellow Caturra Malabar Natural'].map((name) => ({ name })),
    },
  ] satisfies Collection[],
  catalogueLabel: 'View the product catalogue',
  askLabel: 'Ask about beans on WhatsApp',
};

/** 06 / The Journal. Articles themselves live in /content/journal (see docs/journal.md). */
export const journal = {
  titleBold: 'Beyond',
  titleItalic: 'the Cup.',
  intro: 'Stories, discoveries, and little details from the world of Dharma.',
  /** Beside the headline of /journal */
  archiveIntro: 'Notes from the roastery, stories from Semarang, and the rituals we bring to every cup.',
  /** Under the headline on the home page */
  homeIntro:
    'Stories from our roastery, memories from our past, and perspectives from those who have discovered Dharma along the way.',
  cta: 'Explore the Journal',
  read: 'Read Story',
  emptyTitle: 'The first stories are on their way.',
  emptyNote: 'Until then, the newest moments from No. 14 are on Instagram.',
  empty: 'The first stories are still being written. Until then, the newest moments from No. 14 are on Instagram.',
};

/** 07 / Social Diary. Posts live in src/data/social.ts (see docs/social.md). */
export const life = {
  titleBold: 'Life at',
  titleItalic: 'Dharma.',
  intro: 'Little moments from behind the counter and beyond.',
  cta: 'Follow on Instagram',
  empty: 'Reels from the roastery will appear here once they are cleared for the site. For now, the latest moments live on Instagram.',
};

export const visit = {
  title: 'Good coffee is worth the trip.',
  intro: 'Find the roasting house in Semarang’s Chinatown. There is only one official Dharma Boutique Roastery.',
  directions: 'Get directions',
};

export const footer = {
  credit:
    'Illustrations are interpretive artwork made for this site, not archival records. Wordmark set in Fraunces as a provisional placeholder for the official logo.',
};
