// Tom's Great Escape — tuning constants for the whole game.
// One place for every number a designer would want to tweak: speeds, sizes,
// spawn gaps, scoring, and the 1,000-metre escape line.

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 800;
export const GROUND_Y = 648; // y of the dirt path the turkey runs on
export const TURKEY_X = 300; // the turkey's fixed screen x while running
export const ESCAPE_DISTANCE_M = 1000; // metres to the farm gate: escape!
export const PIXELS_PER_METRE = 40;

export const RUN = {
  startSpeed: 340, // px per second of world scroll
  maxSpeed: 740,
  speedGainPerMetre: 0.55, // extra px/s for every metre travelled
  gravity: 2600, // px/s^2 pulling the turkey down
  jumpVelocity: -980, // first jump
  doubleJumpVelocity: -840, // second jump, mid-air
  slideTime: 0.55, // seconds a slide lasts
  slideCooldown: 0.25,
  invulnerableTime: 1.4, // seconds of flashing after a stumble
  maxLives: 3,
};

export const SCORE = {
  corn: 10,
  goldenCorn: 50,
  perMetre: 1,
  escapeBonus: 500,
};

export const SPAWN = {
  firstObstacleAt: 420, // px of scroll before the first obstacle appears
  minGap: 340, // px between obstacle groups, shrinks as speed rises
  maxGap: 620,
  cornArcChance: 0.55, // chance an obstacle group carries a corn arc
  goldenCornChance: 0.12,
};

export const FARMER = {
  startGap: 300, // px behind the turkey when the run begins
  lungeOnStumble: 110, // px closer after every stumble
  driftBackPerCorn: 6, // px the farmer falls back per corn eaten
  minGap: 60, // closest he ever gets before the catch
};

export const COLOURS = {
  skyTop: '#2e1a4d',
  skyMid: '#b83a5e',
  skyLow: '#ff8a3d',
  sunCore: '#ffd76a',
  sunGlow: '#ff9e45',
  barnRed: '#a83232',
  barnRoof: '#6e2222',
  fenceBrown: '#7a4a26',
  cornGold: '#e8b93a',
  cornHusk: '#5d8a3c',
  grassDark: '#3f6b2f',
  grassLight: '#6da344',
  dirt: '#8a5a33',
  dirtDark: '#6e4525',
  turkeyBody: '#8a5a2b',
  turkeyDark: '#5e3a1a',
  turkeyLight: '#c98d4b',
  featherTip: '#2f1d0e',
  wattle: '#d92b2b',
  beak: '#f2a007',
  farmerShirt: '#c23b2e',
  farmerOveralls: '#2f5d8a',
  farmerHat: '#d9b96a',
  ovenCream: '#f2e6cf',
  ovenTrim: '#3a3a3a',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#4a2c14',
  hudPanel: 'rgba(20, 10, 30, 0.55)',
  hudText: '#fff3d6',
};
