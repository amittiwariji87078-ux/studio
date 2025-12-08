export const GRID_SIZE = 15;
export const PATH_LENGTH = 52;
export const HOME_STRETCH_LENGTH = 6;
export const FINISH_POSITION = 100;

export const PLAYER_COLORS = ['Red', 'Blue', 'Green', 'Yellow'] as const;
export const PLAYER_START_POSITIONS = {
  Red: 0,
  Blue: 13,
  Green: 26,
  Yellow: 39,
};

export const PLAYER_HOME_STRETCH_START = {
    Red: 51,
    Blue: 12,
    Green: 25,
    Yellow: 38,
};

export const PLAYER_BASE_POSITIONS: { [key: number]: { r: number; c: number }[] } = {
  0: [{ r: 2, c: 2 }, { r: 2, c: 3 }, { r: 3, c: 2 }, { r: 3, c: 3 }], // Red
  1: [{ r: 2, c: 11 }, { r: 2, c: 12 }, { r: 3, c: 11 }, { r: 3, c: 12 }], // Blue
  2: [{ r: 11, c: 2 }, { r: 11, c: 3 }, { r: 12, c: 2 }, { r: 12, c: 3 }], // Green
  3: [{ r: 11, c: 11 }, { r: 11, c: 12 }, { r: 12, c: 11 }, { r: 12, c: 12 }], // Yellow
};

export const SAFE_ZONES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

// Main path around the board
export const MAIN_PATH: { r: number; c: number }[] = [
  // Red -> Blue
  { r: 6, c: 1 }, { r: 6, c: 2 }, { r: 6, c: 3 }, { r: 6, c: 4 }, { r: 6, c: 5 },
  { r: 5, c: 6 }, { r: 4, c: 6 }, { r: 3, c: 6 }, { r: 2, c: 6 }, { r: 1, c: 6 },
  { r: 0, c: 7 }, { r: 1, c: 8 }, { r: 2, c: 8 }, { r: 3, c: 8 }, { r: 4, c: 8 }, { r: 5, c: 8 },
  // Blue -> Green
  { r: 6, c: 9 }, { r: 6, c: 10 }, { r: 6, c: 11 }, { r: 6, c: 12 }, { r: 6, c: 13 },
  { r: 7, c: 14 }, { r: 8, c: 13 }, { r: 8, c: 12 }, { r: 8, c: 11 }, { r: 8, c: 10 }, { r: 8, c: 9 },
  // Green -> Yellow
  { r: 9, c: 8 }, { r: 10, c: 8 }, { r: 11, c: 8 }, { r: 12, c: 8 }, { r: 13, c: 8 },
  { r: 14, c: 7 }, { r: 13, c: 6 }, { r: 12, c: 6 }, { r: 11, c: 6 }, { r: 10, c: 6 }, { r: 9, c: 6 },
  // Yellow -> Red
  { r: 8, c: 5 }, { r: 8, c: 4 }, { r: 8, c: 3 }, { r: 8, c: 2 }, { r: 8, c: 1 },
  { r: 7, c: 0 }, { r: 6, c: 1 }
];

// Home stretch paths for each player
export const HOME_STRETCHES: { [key: number]: { r: number; c: number }[] } = {
  0: [ // Red
    { r: 7, c: 1 }, { r: 7, c: 2 }, { r: 7, c: 3 }, { r: 7, c: 4 }, { r: 7, c: 5 }, { r: 7, c: 6 },
  ],
  1: [ // Blue
    { r: 1, c: 7 }, { r: 2, c: 7 }, { r: 3, c: 7 }, { r: 4, c: 7 }, { r: 5, c: 7 }, { r: 6, c: 7 },
  ],
  2: [ // Green
    { r: 13, c: 7 }, { r: 12, c: 7 }, { r: 11, c: 7 }, { r: 10, c: 7 }, { r: 9, c: 7 }, { r: 8, c: 7 },
  ],
  3: [ // Yellow
    { r: 7, c: 13 }, { r: 7, c: 12 }, { r: 7, c: 11 }, { r: 7, c: 10 }, { r: 7, c: 9 }, { r: 7, c: 8 },
  ],
};

export const BOARD_LAYOUT: (string | null)[][] = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));

// Populate layout with visual info
PLAYER_BASE_POSITIONS[0].forEach(p => BOARD_LAYOUT[p.r][p.c] = 'base-red');
PLAYER_BASE_POSITIONS[1].forEach(p => BOARD_LAYOUT[p.r][p.c] = 'base-blue');
PLAYER_BASE_POSITIONS[2].forEach(p => BOARD_LAYOUT[p.r][p.c] = 'base-green');
PLAYER_BASE_POSITIONS[3].forEach(p => BOARD_LAYOUT[p.r][p.c] = 'base-yellow');

HOME_STRETCHES[0].forEach(p => BOARD_LAYOUT[p.r][p.c] = 'home-red');
HOME_STRETCHES[1].forEach(p => BOARD_LAYOUT[p.r][p.c] = 'home-blue');
HOME_STRETCHES[2].forEach(p => BOARD_LAYOUT[p.r][p.c] = 'home-green');
HOME_STRETCHES[3].forEach(p => BOARD_LAYOUT[p.r][p.c] = 'home-yellow');

MAIN_PATH.forEach((p, i) => {
  if (!BOARD_LAYOUT[p.r][p.c]) BOARD_LAYOUT[p.r][p.c] = 'path';
  if (SAFE_ZONES.has(i)) BOARD_LAYOUT[p.r][p.c] = 'safe';
});

// Center
BOARD_LAYOUT[7][7] = 'home-triangle';
