// config.js — every number that defines Derby Kampung: the pitch, the teams,
// the match clock and the feel of the ball. One place to tune the game.
export const VIEW = { w: 1280, h: 720 };

// The pitch sits between two stands; the ad boards frame it top and bottom.
export const PITCH = {
  x0: 64, y0: 88, x1: 1216, y1: 628,
  get w() { return this.x1 - this.x0; },
  get h() { return this.y1 - this.y0; },
  get cx() { return (this.x0 + this.x1) / 2; },
  get cy() { return (this.y0 + this.y1) / 2; },
};

export const GOAL = {
  halfMouth: 55,      // half the height of the goal mouth, in px
  depth: 26,          // how far the net sticks out past the goal line
  crossbarZ: 30,      // a shot must stay under this height to count
};

export const PLAYER = {
  radius: 13,
  walkSpeed: 168,
  sprintSpeed: 238,
  accel: 1500,
  staminaMax: 100,
  sprintDrain: 24,   // stamina per second while sprinting
  staminaRegen: 13,  // stamina per second while not sprinting
  tackleRange: 24,
  trapRadius: 20,
};

export const BALL = {
  radius: 8,
  groundFriction: 0.55,  // exponential damping per second on the ground:
                         // a 470 pass still travels ~700px, so passes arrive
  airDrag: 0.35,
  gravity: 950,          // px/s^2 pulling the ball's height back down
  passSpeed: 470,
  shotMinSpeed: 540,
  shotMaxSpeed: 860,
};

// A full match is 90 match-minutes; one real second is one match-minute,
// so a half lasts 45 real seconds and a whole game about two minutes.
export const MATCH = {
  halfMinutes: 45,
  minutesPerSecond: 1,
  halftimePauseSec: 3.5,
  goalCelebrationSec: 2.6,
  kickoffBannerSec: 1.8,
};

// Two original kampung sides. Warung Kopi FC attacks right in the first half.
export const TEAMS = {
  home: {
    key: 'home',
    short: 'WKF',
    name: 'Warung Kopi FC',
    chant: 'KOPI PANAS, GOL PANAS!',
    shirt: '#b03a2e', shirtDark: '#7e271e', trim: '#f5c542',
    shorts: '#f5f0e1', socks: '#b03a2e',
    attackDir: 1,
    roster: [
      { num: 1,  name: 'Slamet', role: 'GK' },
      { num: 4,  name: 'Budi',   role: 'DF' },
      { num: 2,  name: 'Agus',   role: 'DF' },
      { num: 8,  name: 'Joko',   role: 'MF' },
      { num: 6,  name: 'Rini',   role: 'MF' },
      { num: 10, name: 'Darto',  role: 'FW' },
      { num: 9,  name: 'Sari',   role: 'FW' },
    ],
  },
  away: {
    key: 'away',
    short: 'KPU',
    name: 'Kampung United',
    chant: 'KAMPUNG BERSATU!',
    shirt: '#2b5ea7', shirtDark: '#1c3f74', trim: '#ffffff',
    shorts: '#1c2f4a', socks: '#2b5ea7',
    attackDir: -1,
    roster: [
      { num: 1,  name: 'Tono',   role: 'GK' },
      { num: 3,  name: 'Wati',   role: 'DF' },
      { num: 5,  name: 'Bambang', role: 'DF' },
      { num: 7,  name: 'Yuni',   role: 'MF' },
      { num: 11, name: 'Rudi',   role: 'MF' },
      { num: 10, name: 'Dewi',   role: 'FW' },
      { num: 9,  name: 'Eko',    role: 'FW' },
    ],
  },
};

// Where each role stands at kick-off, as a fraction of the pitch from the
// team's own goal (0) to the opponent's goal (1). Lines of two straddle the
// centre; see SPREAD in players.js.
export const FORMATION = {
  GK: { along: 0.04 },
  DF: { along: 0.24 },
  MF: { along: 0.46 },
  FW: { along: 0.62 },
};

// Original slogans for the boards around the pitch — no real brands.
export const BOARDS = [
  'KOPI PANAS • GOL PANAS',
  'WARUNG KOPI FC',
  'KAMPUNG UNITED',
  'SEPAK BOLA KAMPUNG',
  'DERBY KAMPUNG 2026',
  'MAIN SAMPAI PELUIT AKHIR',
];
