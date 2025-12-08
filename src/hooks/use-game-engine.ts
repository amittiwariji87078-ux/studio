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

type GameAction =
  | { type: 'START_GAME'; gameMode: 'computer' | 'pass-n-play'; humanPlayer: User }
  | { type: 'SET_DICE_VAL'; value: number }
  | { type: 'START_ROLL' }
  | { type: 'MOVE_TOKEN'; playerId: number; tokenIndex: number }
  | { type: 'NEXT_TURN' }
  | { type: 'UNDO_MOVE' }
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
      };
    }
    
    case 'START_ROLL':
      return { ...state, isRolling: true, diceVal: null };

    case 'SET_DICE_VAL':
      return { ...state, diceVal: action.value, isRolling: false };

    case 'MOVE_TOKEN': {
        const { playerId, tokenIndex } = action;
        if (state.diceVal === null) return state;

        const newTokens = JSON.parse(JSON.stringify(state.tokens));
        const currentPos = newTokens[playerId][tokenIndex];
        let newPos = currentPos;
        const player = state.players[playerId];

        // Move out of base
        if (currentPos === -1 && state.diceVal === 6) {
            newPos = PLAYER_START_POSITIONS[player.color];
        } else if (currentPos !== -1 && currentPos < FINISH_POSITION) {
            const homeStretchStart = PLAYER_HOME_STRETCH_START[player.color];
            
            if (currentPos >= 52) { // Already in home stretch
                 newPos = currentPos + state.diceVal;
            } else { // On main path
                const nextPathPos = currentPos + state.diceVal;

                // Check for wrap around for players other than Red
                if (player.color !== 'Red' && currentPos < PLAYER_START_POSITIONS.Red && nextPathPos >= PLAYER_START_POSITIONS.Red) {
                    // It doesn't wrap into home stretch, it wraps around the main board
                }

                // Check for entering home stretch
                if (currentPos < homeStretchStart && nextPathPos >= homeStretchStart && ( (player.color === 'Red' && currentPos < 52) || (player.color !== 'Red' && currentPos > 0) ) ) {
                     const stepsIntoHome = nextPathPos - homeStretchStart;
                     newPos = 52 + stepsIntoHome;
                } else {
                     newPos = nextPathPos % PATH_LENGTH;
                     if (newPos === 0) newPos = PATH_LENGTH; // position 52 is 0 in modulo
                }
            }
        }
        
        if (newPos >= 52 + HOME_STRETCH_LENGTH) newPos = FINISH_POSITION; // Reached home

        // check for kill
        if (newPos > 0 && newPos <= PATH_LENGTH && !SAFE_ZONES.has(newPos)) {
            for (let pId = 0; pId < state.players.length; pId++) {
                if (pId !== playerId) {
                    newTokens[pId] = newTokens[pId].map((pos: number) => pos === newPos ? -1 : pos) as TokenState;
                }
            }
        }
        
        newTokens[playerId][tokenIndex] = newPos;

        // Check for winner
        const allHome = newTokens[playerId].every((pos: number) => pos === FINISH_POSITION);
        const winner = allHome ? state.players[playerId] : null;

        const history = [...state.history, { tokens: state.tokens, turn: state.turn }];

        return { ...state, tokens: newTokens, winner, history };
    }

    case 'NEXT_TURN': {
        const nextTurn = (state.turn + 1) % state.players.length;
        return { ...state, turn: nextTurn, diceVal: null };
    }
    
    case 'UNDO_MOVE': {
        if(state.history.length === 0) return state;
        const lastState = state.history[state.history.length - 1];
        return {
            ...state,
            tokens: lastState.tokens,
            turn: lastState.turn,
            winner: null,
            diceVal: null,
            history: state.history.slice(0, -1),
        };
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

      if (pos === -1) {
        if (dice === 6) {
          moves.push({ tokenIndex: i, newPosition: startPos, isKill: false });
        }
      } else {
        const homeStretchStart = PLAYER_HOME_STRETCH_START[player.color];
        let newPos;

        if(pos >= 52) { // In home stretch
            newPos = pos + dice;
            if(newPos < 52 + HOME_STRETCH_LENGTH) {
                moves.push({tokenIndex: i, newPosition: newPos, isKill: false});
            } else if (newPos === 52 + HOME_STRETCH_LENGTH) {
                moves.push({tokenIndex: i, newPosition: FINISH_POSITION, isKill: false});
            }
        } else {
            // Check for entry into home stretch
            const pathTurns = (pos < homeStretchStart && (pos + dice) >= homeStretchStart);
            const isRedCrossingFinish = player.color === 'Red' && pos < 52 && (pos + dice) >= 52;

            if (isRedCrossingFinish || (pathTurns && player.color !== 'Red')) {
                const homeSteps = (pos + dice) - homeStretchStart;
                newPos = 52 + homeSteps;
                if(homeSteps <= HOME_STRETCH_LENGTH) {
                   moves.push({ tokenIndex: i, newPosition: newPos, isKill: false });
                } else if (homeSteps === HOME_STRETCH_LENGTH + 1) {
                   moves.push({ tokenIndex: i, newPosition: FINISH_POSITION, isKill: false });
                }
            } else {
                newPos = (pos + dice) % PATH_LENGTH;
                if (newPos === 0) newPos = PATH_LENGTH; // Path is 1-52
                moves.push({ tokenIndex: i, newPosition: newPos, isKill: false });
            }
        }
      }
    });
    return moves;
  }, [state.players, state.tokens]);

  return { state, dispatch, getPossibleMoves };
};
