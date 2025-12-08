import { GRID_SIZE, MAIN_PATH, PLAYER_BASE_POSITIONS, HOME_STRETCHES, FINISH_POSITION, SAFE_ZONES } from "./game-constants";
import type { GameState, Player, PossibleMove } from "./types";

/**
 * Calculates the on-screen pixel position for a token.
 */
export const getTokenPosition = (playerId: number, tokenIndex: number, tokens: GameState['tokens']): { top: string; left: string } => {
    if (!tokens || !tokens[playerId]) {
      return { top: '50%', left: '50%' };
    }
    const pos = tokens[playerId][tokenIndex];
    if (pos === undefined) return { top: '50%', left: '50%' };

    let gridPos: { r: number; c: number } | null = null;

    if (pos === -1) {
        gridPos = PLAYER_BASE_POSITIONS[playerId][tokenIndex];
    } else if (pos >= 52 && pos < FINISH_POSITION) {
        const homeIndex = pos - 52;
        if (HOME_STRETCHES[playerId] && HOME_STRETCHES[playerId][homeIndex]) {
            gridPos = HOME_STRETCHES[playerId][homeIndex];
        }
    } else if (pos === FINISH_POSITION) {
        const homeStretchEnd = HOME_STRETCHES[playerId][5];
        const offsets = [{ r: -0.5, c: -0.5 }, { r: -0.5, c: 0.5 }, { r: 0.5, c: -0.5 }, { r: 0.5, c: 0.5 }];
        gridPos = { r: homeStretchEnd.r + offsets[tokenIndex].r, c: homeStretchEnd.c + offsets[tokenIndex].c };
    } else if (pos > 0 && pos <= MAIN_PATH.length) {
        gridPos = MAIN_PATH[pos - 1];
    }

    if (!gridPos) return { top: '50%', left: '50%' };

    const top = `${(gridPos.r / GRID_SIZE) * 100 + (100 / GRID_SIZE / 2)}%`;
    const left = `${(gridPos.c / GRID_SIZE) * 100 + (100 / GRID_SIZE / 2)}%`;

    return { top, left };
};

/**
 * Checks if a move to a new position results in a kill.
 */
export const isKill = (newPosition: number, currentPlayerId: number, tokens: GameState['tokens'], players: Player[]): {isKill: boolean, capturedPlayerId?: number} => {
    if (newPosition > 0 && newPosition <= MAIN_PATH.length && !SAFE_ZONES.has(newPosition)) {
        for (let pId = 0; pId < players.length; pId++) {
            if (pId !== currentPlayerId) {
                if (tokens[pId]?.includes(newPosition)) {
                    return { isKill: true, capturedPlayerId: pId };
                }
            }
        }
    }
    return { isKill: false };
};
