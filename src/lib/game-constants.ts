
export const GRID_SIZE = 15;
export const PATH_LENGTH = 52;
export const HOME_STRETCH_LENGTH = 6;
export const FINISH_POSITION = 100;

export const PLAYER_COLORS = ['Red', 'Blue', 'Green', 'Yellow'] as const;
export const PLAYER_START_POSITIONS: Record<string, number> = {
  Red: 1,
  Blue: 14,
  Green: 27,
  Yellow: 40,
};

export const PLAYER_HOME_STRETCH_START: Record<string, number> = {
    Red: 52, // Red enters its home stretch after passing tile 51
    Blue: 13,
    Green: 26,
    Yellow: 39,
};

export const PLAYER_BASE_POSITIONS: { [key: number]: { r: number; c: number }[] } = {
  0: [{ r: 1.5, c: 1.5 }, { r: 1.5, c: 3.5 }, { r: 3.5, c: 1.5 }, { r: 3.5, c: 3.5 }], // Red
  1: [{ r: 1.5, c: 10.5 }, { r: 1.5, c: 12.5 }, { r: 3.5, c: 10.5 }, { r: 3.5, c: 12.5 }], // Blue
  3: [{ r: 10.5, c: 1.5 }, { r: 10.5, c: 3.5 }, { r: 12.5, c: 1.5 }, { r: 12.5, c: 3.5 }], // Yellow
  2: [{ r: 10.5, c: 10.5 }, { r: 10.5, c: 12.5 }, { r: 12.5, c: 10.5 }, { r: 12.5, c: 12.5 }], // Green
};

export const SAFE_ZONES = new Set([1, 9, 14, 22, 27, 35, 40, 48]);

// Main path around the board (0-indexed for array, but positions are 1-52)
export const MAIN_PATH: { r: number; c: number }[] = [
    { r: 6, c: 1 }, { r: 6, c: 2 }, { r: 6, c: 3 }, { r: 6, c: 4 }, { r: 6, c: 5 }, // 1-5
    { r: 5, c: 6 }, { r: 4, c: 6 }, { r: 3, c: 6 }, { r: 2, c: 6 }, { r: 1, c: 6 }, { r: 0, c: 6 }, // 6-11
    { r: 0, c: 7 }, // 12 (entry to Blue home)
    { r: 0, c: 8 }, { r: 1, c: 8 }, { r: 2, c: 8 }, { r: 3, c: 8 }, { r: 4, c: 8 }, { r: 5, c: 8 }, // 14-18
    { r: 6, c: 9 }, { r: 6, c: 10 }, { r: 6, c: 11 }, { r: 6, c: 12 }, { r: 6, c: 13 }, { r: 6, c: 14 }, // 19-24
    { r: 7, c: 14 }, // 25 (entry to Green home)
    { r: 8, c: 14 }, { r: 8, c: 13 }, { r: 8, c: 12 }, { r: 8, c: 11 }, { r: 8, c: 10 }, { r: 8, c: 9 }, // 27-31
    { r: 9, c: 8 }, { r: 10, c: 8 }, { r: 11, c: 8 }, { r: 12, c: 8 }, { r: 13, c: 8 }, { r: 14, c: 8 }, // 32-37
    { r: 14, c: 7 }, // 38 (entry to Yellow home)
    { r: 14, c: 6 }, { r: 13, c: 6 }, { r: 12, c: 6 }, { r: 11, c: 6 }, { r: 10, c: 6 }, { r: 9, c: 6 }, // 40-44
    { r: 8, c: 5 }, { r: 8, c: 4 }, { r: 8, c: 3 }, { r: 8, c: 2 }, { r: 8, c: 1 }, { r: 8, c: 0 }, // 45-50
    { r: 7, c: 0 }, // 51 (entry to Red home)
    { r: 6, c: 0 }, // 52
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
    { r: 7, c: 13 }, { r: 7, c: 12 }, { r: 7, c: 11 }, { r: 7, c: 10 }, { r: 7, c: 9 }, { r: 7, c: 8 },
  ],
  3: [ // Yellow
    { r: 13, c: 7 }, { r: 12, c: 7 }, { r: 11, c: 7 }, { r: 10, c: 7 }, { r: 9, c: 7 }, { r: 8, c: 7 },
  ],
};

export const BOARD_LAYOUT: (string | null)[][] = Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));

// Bases
for(let i=0; i<6; i++) for(let j=0; j<6; j++) BOARD_LAYOUT[i][j] = 'base-red';
for(let i=0; i<6; i++) for(let j=9; j<15; j++) BOARD_LAYOUT[i][j] = 'base-blue';
for(let i=9; i<15; i++) for(let j=0; j<6; j++) BOARD_LAYOUT[i][j] = 'base-yellow';
for(let i=9; i<15; i++) for(let j=9; j<15; j++) BOARD_LAYOUT[i][j] = 'base-green';


// Main Path
MAIN_PATH.forEach((p, i) => {
  if (p.r >= 0 && p.r < GRID_SIZE && p.c >= 0 && p.c < GRID_SIZE && BOARD_LAYOUT[p.r]) {
    BOARD_LAYOUT[p.r][p.c] = 'path';
    if (SAFE_ZONES.has(i + 1)) BOARD_LAYOUT[p.r][p.c] = 'safe';
  }
});

// Home Stretches
HOME_STRETCHES[0].forEach(p => { if (p.r >= 0 && p.r < GRID_SIZE && p.c >= 0 && p.c < GRID_SIZE && BOARD_LAYOUT[p.r]) BOARD_LAYOUT[p.r][p.c] = 'home-red'; });
HOME_STRETCHES[1].forEach(p => { if (p.r >= 0 && p.r < GRID_SIZE && p.c >= 0 && p.c < GRID_SIZE && BOARD_LAYOUT[p.r]) BOARD_LAYOUT[p.r][p.c] = 'home-blue'; });
HOME_STRETCHES[2].forEach(p => { if (p.r >= 0 && p.r < GRID_SIZE && p.c >= 0 && p.c < GRID_SIZE && BOARD_LAYOUT[p.r]) BOARD_LAYOUT[p.r][p.c] = 'home-green'; });
HOME_STRETCHES[3].forEach(p => { if (p.r >= 0 && p.r < GRID_SIZE && p.c >= 0 && p.c < GRID_SIZE && BOARD_LAYOUT[p.r]) BOARD_LAYOUT[p.r][p.c] = 'home-yellow'; });


// Home Triangle
BOARD_LAYOUT[7][7] = 'home-triangle';

// Start positions markers
if (MAIN_PATH[PLAYER_START_POSITIONS.Red-1]) {
    const { r, c } = MAIN_PATH[PLAYER_START_POSITIONS.Red-1];
    if (BOARD_LAYOUT[r]) BOARD_LAYOUT[r][c] = 'home-red';
}
if (MAIN_PATH[PLAYER_START_POSITIONS.Blue-1]) {
    const { r, c } = MAIN_PATH[PLAYER_START_POSITIONS.Blue-1];
    if (BOARD_LAYOUT[r]) BOARD_LAYOUT[r][c] = 'home-blue';
}
if (MAIN_PATH[PLAYER_START_POSITIONS.Green-1]) {
    const { r, c } = MAIN_PATH[PLAYER_START_POSITIONS.Green-1];
    if (BOARD_LAYOUT[r]) BOARD_LAYOUT[r][c] = 'home-green';
}
if (MAIN_PATH[PLAYER_START_POSITIONS.Yellow-1]) {
    const { r, c } = MAIN_PATH[PLAYER_START_POSITIONS.Yellow-1];
    if (BOARD_LAYOUT[r]) BOARD_LAYOUT[r][c] = 'home-yellow';
}

export const HOME_STRETCHES_ARROWS: { index: number; color: 'Red' | 'Blue' | 'Green' | 'Yellow'; direction: 'up' | 'down' | 'left' | 'right' }[] = [
    { index: 7 * 15 + 2, color: 'Red', direction: 'right' },
    { index: 2 * 15 + 7, color: 'Blue', direction: 'down' },
    { index: 7 * 15 + 12, color: 'Green', direction: 'left' },
    { index: 12 * 15 + 7, color: 'Yellow', direction: 'up' },
];

export const playerColorCSS: Record<string, string> = {
    Red: 'hsl(var(--p-red))',
    Blue: 'hsl(var(--p-blue))',
    Green: 'hsl(var(--p-green))',
    Yellow: 'hsl(var(--p-yellow))',
};
