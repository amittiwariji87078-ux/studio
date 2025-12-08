"use client";

import { useReducer, useCallback } from 'react';
import type { GameState, Player, TokenState, PossibleMove, User } from '@/lib/types';
import {
  PLAYER_START_POSITIONS,
  PATH_LENGTH,
  PLAYER_HOME_STRETCH_START,
  HOME_STRETCH_LENGTH,
  FINISH_POSITION,
  SAFE_ZONES,
} from '@/lib/game-constants';
import { isKill } from '@/lib/game-logic';

type GameAction =
  | { type: 'START_GAME'; gameMode: 'computer' | 'pass-n-play'; humanPlayer: User }
  | { type: 'SET_DICE_VAL'; value: number }
  | { type: 'START_ROLL' }
  | { type: 'MOVE_TOKEN'; playerId: number; tokenIndex: number }
  | { type: 'NEXT_TURN' }
  | { type: 'RESET_GAME' }
  | { type: 'SET_AI_DIFFICULTY'; difficulty: 'easy' | 'normal' | 'hard' };

const createInitialState = (): GameState => ({
  gameMode: null,
  players: [],
  tokens: {},
  turn: 0,
  diceVal: null,
  winner: null,
  isRolling: false,
  gameId: Date.now(),
  history: [],
  aiDifficulty: 'normal',
  scores: { 0: 0, 1: 0, 2: 0, 3: 0 },
  captures: { 0: 0, 1: 0, 2: 0, 3: 0 },
});

const gameReducer = (state: GameState, action: GameAction): GameState => {
  switch (action.type) {
    case 'START_GAME': {
      const isComputer = action.gameMode === 'computer';
      const players: Player[] = [
        { id: 0, name: action.humanPlayer.name, color: 'Red', isHuman: true },
        { id: 1, name: 'P2', color: 'Blue', isHuman: !isComputer, isAI: isComputer },
        { id: 2, name: 'P3', color: 'Green', isHuman: !isComputer, isAI: isComputer },
        { id: 3, name: 'P4', color: 'Yellow', isHuman: !isComputer, isAI: isComputer },
      ];
      const initialTokens = { 0: [-1,-1,-1,-1], 1: [-1,-1,-1,-1], 2: [-1,-1,-1,-1], 3: [-1,-1,-1,-1] };
      return {
        ...createInitialState(),
        gameMode: action.gameMode,
        players,
        tokens: initialTokens,
        turn: 0,
        gameId: Date.now(),
        scores: { 0: 0, 1: 0, 2: 0, 3: 0 },
      };
    }
    
    case 'RESET_GAME': {
        return createInitialState();
    }

    case 'START_ROLL':
      return { ...state, isRolling: true, diceVal: null };

    case 'SET_DICE_VAL':
      return { ...state, diceVal: action.value, isRolling: false };

    case 'MOVE_TOKEN': {
        const { playerId, tokenIndex } = action;
        if (state.diceVal === null) return state;

        let newTokens = JSON.parse(JSON.stringify(state.tokens));
        const currentPos = newTokens[playerId][tokenIndex];
        let newPos = currentPos;
        const player = state.players[playerId];
        let newScores = {...state.scores};
        let newCaptures = {...state.captures};

        // Move out of base
        if (currentPos === -1 && state.diceVal === 6) {
            newPos = PLAYER_START_POSITIONS[player.color];
        } else if (currentPos !== -1 && currentPos < FINISH_POSITION) {
            const homeStretchStart = PLAYER_HOME_STRETCH_START[player.color];
            
            if (currentPos >= 52) { // Already in home stretch
                 newPos = currentPos + state.diceVal;
            } else { // On main path
                let nextPathPos = currentPos + state.diceVal;

                // Handle path wrapping for non-Red players
                if(player.color !== 'Red' && currentPos < homeStretchStart && (nextPathPos > PATH_LENGTH)) {
                    nextPathPos = nextPathPos % PATH_LENGTH;
                }
                
                // Check for entering home stretch
                const entersHome = (pos: number, roll: number, start: number) => {
                    if (player.color === 'Red') return pos < start && pos + roll >= start;
                    return pos < start && (pos + roll) >= start;
                };

                if (entersHome(currentPos, state.diceVal, homeStretchStart)) {
                     const stepsIntoHome = nextPathPos - homeStretchStart;
                     newPos = 52 + stepsIntoHome;
                } else {
                     newPos = nextPathPos;
                }
            }
        }
        
        if (newPos > 52 + HOME_STRETCH_LENGTH) newPos = FINISH_POSITION; // Cap at finish
        if (newPos === 52 + HOME_STRETCH_LENGTH) newPos = FINISH_POSITION;


        // check for kill
        if (newPos > 0 && newPos <= PATH_LENGTH && !SAFE_ZONES.has(newPos)) {
            for (let pId = 0; pId < state.players.length; pId++) {
                if (pId !== playerId) {
                    newTokens[pId] = newTokens[pId].map((pos: number, tIdx: number) => {
                       if (pos === newPos) {
                           const capturedTokenScore = newScores[pId] > 0 ? Math.floor(newScores[pId] / newTokens[pId].filter((t: number) => t !== -1).length) : 0;
                           newScores[playerId] += capturedTokenScore;
                           newScores[pId] -= capturedTokenScore;
                           if (newScores[pId] < 0) newScores[pId] = 0;
                           newCaptures[playerId]++;
                           return -1; // Send token back to base
                       }
                       return pos;
                    }) as TokenState;
                }
            }
        }
        
        newTokens[playerId][tokenIndex] = newPos;
        if(currentPos !== -1 && newPos !== FINISH_POSITION) {
             newScores[playerId] += state.diceVal;
        }

        // Check for winner
        const allHome = newTokens[playerId].every((pos: number) => pos === FINISH_POSITION);
        const winner = allHome ? state.players[playerId] : null;

        const history = [...state.history, { tokens: state.tokens, scores: state.scores, captures: state.captures, turn: state.turn }];

        return { ...state, tokens: newTokens, winner, scores: newScores, captures: newCaptures, history };
    }

    case 'NEXT_TURN': {
        const nextTurn = (state.turn + 1) % state.players.length;
        return { ...state, turn: nextTurn, diceVal: null };
    }

    case 'SET_AI_DIFFICULTY':
      return { ...state, aiDifficulty: action.difficulty };

    default:
      return state;
  }
};

export const useGameEngine = () => {
  const [state, dispatch] = useReducer(gameReducer, createInitialState());

  const getPossibleMoves = useCallback((playerId: number, dice: number): PossibleMove[] => {
    if (dice === null) return [];
    const player = state.players[playerId];
    const playerTokens = state.tokens[playerId];
    if (!player || !playerTokens) return [];

    const moves: PossibleMove[] = [];
    const startPos = PLAYER_START_POSITIONS[player.color];

    playerTokens.forEach((pos, i) => {
      if (pos === FINISH_POSITION) return;
      let newPos;

      if (pos === -1) {
        if (dice === 6) {
          const killCheck = isKill(startPos, playerId, state.tokens, state.players);
          moves.push({ tokenIndex: i, newPosition: startPos, ...killCheck });
        }
      } else {
        const homeStretchStart = PLAYER_HOME_STRETCH_START[player.color];
        
        if(pos >= 52) { // In home stretch
            newPos = pos + dice;
            if(newPos <= 52 + HOME_STRETCH_LENGTH) {
                const finalPos = newPos === 52 + HOME_STRETCH_LENGTH ? FINISH_POSITION : newPos;
                moves.push({tokenIndex: i, newPosition: finalPos, isKill: false});
            }
        } else {
            let nextPathPos = pos + dice;
             if(player.color !== 'Red' && pos > homeStretchStart && nextPathPos > PATH_LENGTH) {
                nextPathPos %= PATH_LENGTH;
            }

            const entersHome = (p: number, r: number, start: number) => {
                 if (player.color === 'Red') {
                    return p <= 51 && (p + r) > 51;
                 }
                 return p < start && (p + r) >= start;
            };

            if (entersHome(pos, dice, homeStretchStart)) {
                const homeSteps = nextPathPos - homeStretchStart;
                newPos = 52 + homeSteps;
                if(newPos <= 52 + HOME_STRETCH_LENGTH) {
                   const finalPos = newPos === 52 + HOME_STRETCH_LENGTH ? FINISH_POSITION : newPos;
                   moves.push({ tokenIndex: i, newPosition: finalPos, isKill: false });
                }
            } else {
                newPos = (pos + dice - 1) % PATH_LENGTH + 1;
                const killCheck = isKill(newPos, playerId, state.tokens, state.players);
                moves.push({ tokenIndex: i, newPosition: newPos, ...killCheck });
            }
        }
      }
    });
    return moves;
  }, [state.players, state.tokens]);

  return { state, dispatch, getPossibleMoves };
};
