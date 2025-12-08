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
  | { type: 'START_GAME'; gameMode: 'computer' | 'pass-n-play'; humanPlayer: User; allUsers: User[]; teamConfig?: '1v1' | '1v3' | '2v2' }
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
      const { gameMode, humanPlayer, allUsers, teamConfig = '1v3' } = action;
      const players: Player[] = [];
      const botUsers = allUsers.filter(u => u.isBot && u.uid !== humanPlayer.uid);
      const usedBotIds = new Set<string>();

      const getUniqueBot = (): User => {
        const availableBots = botUsers.filter(b => !usedBotIds.has(b.uid));
        if (availableBots.length === 0) {
            // Fallback if we run out of unique bots
            return { uid: `BOT${Math.random()}`, name: 'Bot', games: 0, wins: 0, captures: 0, score: 1000, stars: 5, protectionStars: 0, friends: [], isBot: true };
        }
        const bot = availableBots[Math.floor(Math.random() * availableBots.length)];
        usedBotIds.add(bot.uid);
        return bot;
      };
      
      // Player 0 is always the human, and always Red
      players.push({ id: 0, name: humanPlayer.name, color: 'Red', isHuman: true, isAI: false, uid: humanPlayer.uid });

      if (gameMode === 'pass-n-play') {
        players.push({ id: 1, name: 'Player 2', color: 'Blue', isHuman: true, isAI: false, uid: 'p2' });
        players.push({ id: 2, name: 'Player 3', color: 'Green', isHuman: true, isAI: false, uid: 'p3' });
        players.push({ id: 3, name: 'Player 4', color: 'Yellow', isHuman: true, isAI: false, uid: 'p4' });
      } else { // Computer mode
        switch (teamConfig) {
          case '1v1': {
            const bot1 = getUniqueBot();
            players.push({ id: 1, name: bot1.name, color: 'Blue', isHuman: false, isAI: true, uid: bot1.uid });
            players.push({ id: 2, name: 'P3_DEACTIVATED', color: 'Green', isHuman: false, isAI: false, deactivated: true, uid: 'p3_deactivated' });
            players.push({ id: 3, name: 'P4_DEACTIVATED', color: 'Yellow', isHuman: false, isAI: false, deactivated: true, uid: 'p4_deactivated' });
            break;
          }
          case '2v2': {
             const bot1 = getUniqueBot();
             const allyBot = getUniqueBot(); 
            // Player 2 is the ally (Green), Players 1 and 3 are opponents (Blue, Yellow)
            players.push({ id: 1, name: bot1.name, color: 'Blue', isHuman: false, isAI: true, uid: bot1.uid });
            players.push({ id: 2, name: allyBot.name, color: 'Green', isHuman: false, isAI: true, uid: allyBot.uid }); 
            const bot3 = getUniqueBot();
            players.push({ id: 3, name: bot3.name, color: 'Yellow', isHuman: false, isAI: true, uid: bot3.uid });
            break;
          }
          case '1v3':
          default: {
            const bot1 = getUniqueBot();
            const bot2 = getUniqueBot();
            const bot3 = getUniqueBot();
            players.push({ id: 1, name: bot1.name, color: 'Blue', isHuman: false, isAI: true, uid: bot1.uid });
            players.push({ id: 2, name: bot2.name, color: 'Green', isHuman: false, isAI: true, uid: bot2.uid });
            players.push({ id: 3, name: bot3.name, color: 'Yellow', isHuman: false, isAI: true, uid: bot3.uid });
            break;
          }
        }
      }

      const initialTokens: GameState['tokens'] = {};
      // Ensure all 4 player slots are initialized, even if deactivated
      for (let i = 0; i < 4; i++) {
        initialTokens[i] = [-1, -1, -1, -1];
      }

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
        if (!player) return state; // Player might be deactivated
        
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
                const hasCompletedLap = pos => {
                    const start = PLAYER_START_POSITIONS[player.color];
                    if (start === 1) return true; // Red starts at 1, always considered completed lap
                    return pos >= start;
                };

                if (hasCompletedLap(currentPos) && endPos > homeStretchStart && currentPos <= homeStretchStart) {
                    const stepsIntoHome = endPos - homeStretchStart;
                    newPos = 52 + stepsIntoHome - 1;
                } else {
                    newPos = endPos >= PATH_LENGTH ? (endPos - PATH_LENGTH) : endPos;
                }
            }
        }
        
        // Cap position at finish line
        if (newPos > 52 + HOME_STRETCH_LENGTH) newPos = currentPos; // Move is invalid if it overshoots
        if (newPos === 52 + HOME_STRETCH_LENGTH) newPos = FINISH_POSITION;

        if (newPos === currentPos) return state; // invalid move

        // check for kill
        if (newPos > 0 && newPos < PATH_LENGTH && !SAFE_ZONES.has(newPos)) {
            for (let pId = 0; pId < state.players.length; pId++) {
                if (pId !== playerId && state.tokens[pId]) {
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
    const player = state.players.find(p => p.id === playerId);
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

            const hasCompletedLap = () => {
                const pStartPos = PLAYER_START_POSITIONS[player.color];
                // Red starts at 1, so their lap is 'complete' relative to the home entry at 52.
                if (pStartPos === 1) return true;
                // For others, they must have passed their start position.
                // This logic is tricky. A simple way: if a token's position is numerically less than its start,
                // it must have wrapped around.
                return pos < pStartPos;
            };

            if (pos < homeStretchStart && endPos >= homeStretchStart && hasCompletedLap()) {
                 const stepsIntoHome = endPos - homeStretchStart;
                 newPos = 52 + stepsIntoHome;
                 if (newPos <= 52 + HOME_STRETCH_LENGTH) {
                    const finalPos = newPos === 52 + HOME_STRETCH_LENGTH ? FINISH_POSITION : newPos;
                    moves.push({ tokenIndex: i, newPosition: finalPos, isKill: false });
                 }
            } else {
                newPos = endPos >= PATH_LENGTH ? (endPos - PATH_LENGTH) : endPos;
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
