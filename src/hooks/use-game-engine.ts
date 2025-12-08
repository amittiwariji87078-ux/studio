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
  PLAYER_COLORS,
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
      const players: Player[] = PLAYER_COLORS.map((color, index) => {
        if (index === 0) { // Human player
            return { id: 0, name: action.humanPlayer.name, color: 'Red', isHuman: true, isAI: false };
        }
        return { id: index, name: `P${index + 1}`, color: color, isHuman: !isComputer, isAI: isComputer };
      });

      const initialTokens = { 0: [-1,-1,-1,-1], 1: [-1,-1,-1,-1], 2: [-1,-1,-1,-1], 3: [-1,-1,-1,-1] };
      return {
        ...createInitialState(),
        gameMode: action.gameMode,
        players,
        tokens: initialTokens,
        scores: { 0: 0, 1: 0, 2: 0, 3: 0 },
        turn: 0,
        gameId: Date.now(),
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
        let capturedOpponent = false;

        // Move out of base
        if (currentPos === -1 && state.diceVal === 6) {
            newPos = PLAYER_START_POSITIONS[player.color];
        } else if (currentPos !== -1 && currentPos < FINISH_POSITION) {
            const homeStretchStart = PLAYER_HOME_STRETCH_START[player.color];
            
            if (currentPos >= 52) { // Already in home stretch
                 newPos = currentPos + state.diceVal;
            } else { // On main path
                let endPos = currentPos + state.diceVal;

                // Check for entering home stretch
                // A player must complete a full lap of the board to enter their home stretch.
                 const hasCompletedLap = state.history.some(h => 
                    h.tokens?.[playerId]?.[tokenIndex] > homeStretchStart && h.tokens[playerId][tokenIndex] <= PATH_LENGTH
                 ) || (player.color === 'Red' && currentPos > PLAYER_HOME_STRETCH_START['Yellow']);


                if (hasCompletedLap && endPos > homeStretchStart && currentPos <= homeStretchStart) {
                    const stepsIntoHome = endPos - homeStretchStart;
                    newPos = 52 + stepsIntoHome - 1;
                } else {
                    newPos = endPos > PATH_LENGTH ? (endPos - PATH_LENGTH) : endPos;
                }
            }
        }
        
        // Cap position at finish line
        if (newPos > 52 + HOME_STRETCH_LENGTH) newPos = currentPos; // Move is invalid if it overshoots
        if (newPos === 52 + HOME_STRETCH_LENGTH) newPos = FINISH_POSITION;

        if (newPos === currentPos) return state; // invalid move

        // check for kill
        if (newPos > 0 && newPos <= PATH_LENGTH && !SAFE_ZONES.has(newPos)) {
            for (let pId = 0; pId < state.players.length; pId++) {
                if (pId !== playerId) {
                    newTokens[pId] = newTokens[pId].map((pos: number, tIndex: number) => {
                       if (pos === newPos) {
                           capturedOpponent = true;
                           const tokenProgressScore = (state.tokens[pId][tIndex] > 0 && state.tokens[pId][tIndex] <= 52) ? state.tokens[pId][tIndex] : 0;
                           const captureBonus = 25 + tokenProgressScore;
                           newScores[playerId] += captureBonus;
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
        
        // Bonus for reaching home
        if(newPos === FINISH_POSITION) {
            newScores[playerId] += 50;
        }

        // Check for winner
        const allHome = newTokens[playerId].every((pos: number) => pos === FINISH_POSITION);
        const winner = allHome ? state.players[playerId] : null;

        const history = [...state.history, { tokens: state.tokens, scores: state.scores, captures: state.captures, turn: state.turn }];

        // Player gets another turn if they roll a 6, get a token home, or capture an opponent
        const getsAnotherTurn = state.diceVal === 6 || newPos === FINISH_POSITION || capturedOpponent;

        return { 
            ...state, 
            tokens: newTokens, 
            winner, 
            scores: newScores, 
            captures: newCaptures, 
            history,
            getsAnotherTurn,
        };
    }

    case 'NEXT_TURN': {
        // If the player had a special move, they don't advance turn
        if (state.getsAnotherTurn) {
             return { ...state, diceVal: null, isRolling: false, getsAnotherTurn: false };
        }
        const nextTurn = (state.turn + 1) % state.players.length;
        return { ...state, turn: nextTurn, diceVal: null, getsAnotherTurn: false };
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
        if (pos >= 52) { // In home stretch
            newPos = pos + dice;
            if (newPos <= 52 + HOME_STRETCH_LENGTH) {
                const finalPos = newPos === 52 + HOME_STRETCH_LENGTH ? FINISH_POSITION : newPos;
                moves.push({ tokenIndex: i, newPosition: finalPos, isKill: false });
            }
        } else { // On main path
            let endPos = pos + dice;

             const hasCompletedLap = state.history.some(h => 
                h.tokens?.[playerId]?.[i] > homeStretchStart && h.tokens[playerId][i] <= PATH_LENGTH
             ) || (player.color === 'Red' && pos > PLAYER_HOME_STRETCH_START['Yellow']);


            if (hasCompletedLap && endPos > homeStretchStart && pos <= homeStretchStart) {
                 const stepsIntoHome = endPos - homeStretchStart;
                 newPos = 52 + stepsIntoHome - 1;
                 if (newPos <= 52 + HOME_STRETCH_LENGTH) {
                    const finalPos = newPos === 52 + HOME_STRETCH_LENGTH ? FINISH_POSITION : newPos;
                    moves.push({ tokenIndex: i, newPosition: finalPos, isKill: false });
                 }
            } else {
                newPos = endPos > PATH_LENGTH ? endPos - PATH_LENGTH : endPos;
                const killCheck = isKill(newPos, playerId, state.tokens, state.players);
                moves.push({ tokenIndex: i, newPosition: newPos, ...killCheck });
            }
        }
      }
    });
    return moves;
  }, [state.players, state.tokens, state.history]);

  return { state, dispatch, getPossibleMoves };
};
