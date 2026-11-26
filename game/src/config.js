// SKYFERRY tuning, archipelago layout, rings and contracts.
// One job: every number the rest of the game reads, in one place.

// World: 12,000 px wide, sea level at y=560. The plane flies in world
// coordinates with y growing downward; altitude is (SEA_Y - y) in feet.
export const WORLD_W = 12000;
export const SEA_Y = 560;
export const VIEW_W = 1280;
export const VIEW_H = 720;

// Flight model.
export const FLIGHT = {
  maxThrottle: 1,
  thrust: 260,        // px/s^2 at full throttle along the nose
  drag: 0.22,         // quadratic-ish damping on speed
  gravity: 150,       // px/s^2 pulling down
  lift: 0.55,         // how much speed turns into climb at a pitched nose
  pitchRate: 2.4,     // rad/s at full deflection
  maxSpeed: 520,      // px/s, about 210 kt on the HUD
  stallSpeed: 110,    // below this the nose drops
  brake: 0.55,        // airbrake drag multiplier
  fuelBurn: 2.6,      // % per second at full throttle
  fuelBurnIdle: 0.35, // % per second at idle
};

// The seven islands of the Merpati chain, west to east. Home island carries
// the only paved runway; the others have grass strips and mail beacons.
export const ISLANDS = [
  { name: 'HOME',   x0: 100,  x1: 1500, peak: 150, runway: true,  beacon: null,   color: '#5d8a4a' },
  { name: 'KELAPA', x0: 1950, x1: 3100, peak: 210, runway: false, beacon: 2525,   color: '#6a9a52' },
  { name: 'BATU',   x0: 3450, x1: 4400, peak: 260, runway: false, beacon: 3925,   color: '#7a7f6a' },
  { name: 'SEROJA', x0: 4900, x1: 6200, peak: 180, runway: false, beacon: 5550,   color: '#5d8a4a' },
  { name: 'MERPATI',x0: 6650, x1: 7900, peak: 240, runway: false, beacon: 7275,   color: '#6a9a52' },
  { name: 'KARANG', x0: 8300, x1: 9500, peak: 200, runway: false, beacon: 8900,   color: '#8a7a5a' },
  { name: 'SENJA',  x0: 9900, x1: 11400, peak: 280, runway: false, beacon: 10650, color: '#7a6a8a' },
];

// Fourteen glowing target rings hung along the mail routes.
export const RINGS = [
  { x: 900,  y: 300, r: 46 }, { x: 1700, y: 210, r: 44 }, { x: 2300, y: 150, r: 42 },
  { x: 3200, y: 260, r: 44 }, { x: 3800, y: 140, r: 42 }, { x: 4700, y: 300, r: 46 },
  { x: 5400, y: 170, r: 42 }, { x: 6300, y: 250, r: 44 }, { x: 7100, y: 130, r: 42 },
  { x: 8000, y: 280, r: 46 }, { x: 8800, y: 160, r: 42 }, { x: 9700, y: 260, r: 44 },
  { x: 10500, y: 150, r: 42 }, { x: 11200, y: 280, r: 46 },
];

// Three drifting storm cells: turbulence, rain, lightning, slow hull damage.
export const STORMS = [
  { x: 4200, y: 180, r: 260, drift: 6 },
  { x: 7600, y: 150, r: 300, drift: -5 },
  { x: 10300, y: 200, r: 240, drift: 7 },
];

// Six contracts, each a different goal. Completing all six wins the day.
export const CONTRACTS = [
  { id: 'mail',    name: 'Mail Run',      desc: 'Deliver parcels to 3 island beacons (fly low and slow over a beacon)', goal: 3, reward: 750 },
  { id: 'rings',   name: 'Ring Rally',    desc: 'Fly through 14 target rings across the chain', goal: 14, reward: 900 },
  { id: 'islands', name: 'Island Hopper', desc: 'Touch down on all 7 islands', goal: 7, reward: 800 },
  { id: 'storm',   name: 'Storm Rescue',  desc: 'Cross 3 storm cells and live to tell it', goal: 3, reward: 1000 },
  { id: 'landing', name: 'Soft Touch',    desc: 'Land 3 times with gear down and vertical speed under 60 ft/s', goal: 3, reward: 650 },
  { id: 'speed',   name: 'Speed Trial',   desc: 'Hold over 180 kt for 10 seconds total', goal: 10, reward: 700 },
];

export const SCORES = {
  ring: 100,
  delivery: 250,
  islandFirst: 50,
  stormCross: 200,
  softLanding: 150,
  hardLanding: 40,
  contractBonus: 0, // contracts pay their own reward on completion
};

export const PLANE = {
  startX: 700,
  startY: 430,
  radius: 16,
  hull: 100,
  fuel: 100,
};
