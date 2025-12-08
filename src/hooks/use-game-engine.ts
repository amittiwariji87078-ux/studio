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
  | { type: 'START_GAME'; gameMode: 'computer' | 'pass-n-play'; humanPlayer: User, teamConfig?: '1v1' | '1v3' | '2v2' }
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
      const { gameMode, humanPlayer, teamConfig = '1v3' } = action;
      const players: Player[] = [];
      
      // Player 0 is always the human
      players.push({ id: 0, name: humanPlayer.name, color: 'Red', isHuman: true, isAI: false });

      if (gameMode === 'pass-n-play') {
        players.push({ id: 1, name: 'Player 2', color: 'Blue', isHuman: true, isAI: false });
        players.push({ id: 2, name: 'Player 3', color: 'Green', isHuman: true, isAI: false });
        players.push({ id: 3, name: 'Player 4', color: 'Yellow', isHuman: true, isAI: false });
      } else { // Computer mode
        switch (teamConfig) {
          case '1v1':
            players.push({ id: 1, name: 'Bot 1', color: 'Blue', isHuman: false, isAI: true });
            // Deactivate other players
            players.push({ id: 2, name: 'P3', color: 'Green', isHuman: false, isAI: false, deactivated: true });
            players.push({ id: 3, name: 'P4', color: 'Yellow', isHuman: false, isAI: false, deactivated: true });
            break;
          case '2v2':
            players.push({ id: 1, name: 'Bot 1', color: 'Blue', isHuman: false, isAI: true });
            players.push({ id: 2, name: 'Ally', color: 'Green', isHuman: false, isAI: true }); // Should be human friend ideally
            players.push({ id: 3, name: 'Bot 2', color: 'Yellow', isHuman: false, isAI: true });
            break;
          case '1v3':
          default:
            players.push({ id: 1, name: 'Bot 1', color: 'Blue', isHuman: false, isAI: true });
            players.push({ id: 2, name: 'Bot 2', color: 'Green', isHuman: false, isAI: true });
            players.push({ id: 3, name: 'Bot 3', color: 'Yellow', isHuman: false, isAI: true });
            break;
        }
      }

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

                // A player must complete a full lap of the board to enter their home stretch.
                const completedLap = currentPos > homeStretchStart || (player.color === 'Red' && state.history.some(h => h.tokens?.[playerId]?.[tokenIndex] > 0));


                if (completedLap && endPos > homeStretchStart && currentPos <= homeStretchStart) {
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
        
        let nextTurn = (state.turn + 1) % state.players.length;
        // Skip deactivated players
        while(state.players[nextTurn]?.deactivated) {
            nextTurn = (nextTurn + 1) % state.players.length;
        }
        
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
    if (!player || !playerTokens || player.deactivated) return [];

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

            const completedLap = pos > homeStretchStart || (player.color === 'Red' && state.history.some(h => h.tokens?.[playerId]?.[i] > 0));


            if (completedLap && endPos > homeStretchStart && pos <= homeStretchStart) {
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
