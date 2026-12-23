// Everything you're likely to want to edit lives here.

export const LINKS = [
  { id: 'github', label: 'GitHub', handle: 'Rensykes', url: 'https://github.com/Rensykes' },
  { id: 'linkedin', label: 'LinkedIn', handle: 'francesco-lacriola-bari', url: 'https://www.linkedin.com/in/francesco-lacriola-bari' },
  { id: 'reddit', label: 'Reddit', handle: 'u/ren_io', url: 'https://www.reddit.com/user/ren_io/' },
  { id: 'x', label: 'X', handle: '@ByteBakeHouse', url: 'https://x.com/ByteBakeHouse' },
];

export const SPOTIFY_URI = 'spotify:artist:74cOFM745sSsoZ8wGC3rQw';

// Guitar finishes, matched to photos of the real ones. Every colour here can be changed.
export const GUITARS = {
  tele: { name: 'Fender Telecaster', finish: '#2c8adf', flake: '#7accf8', shade: '#0d4582', guard: '#f3ecd4', ply: '#17161a', board: '#7d5339', dots: '#f0e4c6', neck: '#94683c' },
  lp: { name: 'Epiphone Les Paul Studio', finish: '#070607', grain: '#3f3021', guard: '#ece3bd', pearl: '#cfc090', board: '#5f422d', inlay: '#dfe2dc', neck: '#121113', head: '#1f252c', cover: '#dcdccb' },
  es335: { name: 'Gibson ES-335', finish: '#22384e', stripe: '#060608', pin: '#4d5d74', knobs: '#9c5c2a', skirt: '#cfa06a', board: '#3f2616', binding: '#e2d3a8', inlay: '#c9c0a4', head: '#231e1b', edge: '#a89f8a', inside: '#2b2d30' },
};

export const LEDS = {
  warm: { label: 'Warm white', color: '#ffc37a' },
  salmon: { label: 'Salmon', color: '#ff6f5e' },
};

export const ABOUT = {
  identity: {
    titles: ['Architect of Reality', 'Professional Bathroom Singer'],
    aliases: ['Gamer', 'Software Developer'],
    alignment: 'Legendary',
  },
  skill_tree: {
    combat_and_adventure: ['Time travel', 'Zombie hunting', 'Dragon slaying', 'Princess saving', 'Terrorist blasting'],
    arcane_and_technical: ['Spell casting', 'System architecting', 'Bug exorcising', 'Reality-coding', 'World building'],
    leadership_and_strategy: {
      core_competencies: ['Project management', 'Negotiation', 'Strategic planning', 'Puzzle solving'],
      philosophy: 'Mastering the rules of the system to rewrite them.',
    },
  },
  multimedia: {
    vocal_performance: { specialization: 'Acoustic optimization', preferred_venue: 'Bathroom', status: 'Professional' },
  },
  broadcast_node: {
    platform: 'Spotify',
    artist_uri: SPOTIFY_URI,
    status: 'Online',
    current_action: 'Broadcasting legendary anthems',
  },
  metadata: {
    syntax_preference: 'Semicolons are the DNA of existence',
    status: 'Debugging the fabric of reality',
    note: 'If you find this boring, you might be uninspired.',
  },
};

export const PROFILE = {
  name: 'Francesco aka Chicco',
  role: ['Creative Builder', 'Developer', 'Songwriter'],
  location: 'Bari, Italy',
  about: ABOUT,
};

export const STORY = [
  "My hobbies include time travel, zombie hunting, dragon slaying, princess saving, world building, puzzle solving, terrorist blasting, and spell casting. But I don't just inhabit these worlds—I orchestrate them through system architecting, bug exorcising, and reality-coding. While the uninspired see lines of syntax, I see the DNA of digital universes, debugging the fabric of existence one semicolon at a time.",
  'I balance these adventures with professional-grade project management, negotiation, strategy, and leadership. The brainless, unimaginative, and boring might call me a "Gamer" or a "Software Developer." To me, those are just titles for someone who masters the rules of the system—and then rewrites them.',
  'Last but not least, I am a professional bathroom singer (because every great architect knows that acoustics are a non-negotiable part of the stack).',
];
