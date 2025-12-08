"use client";

import { useReducer, useCallback, useEffect } from 'react';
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

const TURN_DURATION = 15000; // 15 seconds

type GameAction =
  | { type: 'START_GAME'; gameMode: 'computer' | 'pass-n-play'; humanPlayer: User; allUsers: User[]; teamConfig?: '1v1' | '1v3' | '2v2' }
  | { type: 'SET_DICE_VAL'; value: number }
  | { type: 'START_ROLL' }
  | { type: 'MOVE_TOKEN'; playerId: number; tokenIndex: number }
  | { type: 'NEXT_TURN' }
  | { type: 'RESET_GAME' }
  | { type: 'SET_AI_DIFFICULTY'; difficulty: 'easy' | 'normal' | 'hard' }
  | { type: 'START_TURN_TIMER'; turn: number; timerId: NodeJS.Timeout }
  | { type: 'CLEAR_TURN_TIMER' };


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
  turnStartTime: null,
  turnTimer: null,
});

const gameReducer = (state: GameState, action: GameAction): GameState => {
  // Clear any existing timer when an action occurs
  if (state.turnTimer) {
      if (action.type !== 'START_TURN_TIMER') {
        clearTimeout(state.turnTimer);
      }
  }
    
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
            players.push({ id: 1, name: 'P2_DEACTIVATED', color: 'Blue', isHuman: false, isAI: false, deactivated: true, uid: 'p2_deactivated' });
            players.push({ id: 2, name: bot1.name, color: 'Green', isHuman: false, isAI: true, uid: bot1.uid });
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
        turn: -1, // Will be incremented to 0 by the upcoming NEXT_TURN
        gameId: Date.now(),
      };
    }
    
    case 'RESET_GAME': {
        if(state.turnTimer) clearTimeout(state.turnTimer);
        return createInitialState();
    }

    case 'START_ROLL':
      return { ...state, isRolling: true, diceVal: null };

    case 'SET_DICE_VAL':
      return { ...state, diceVal: action.value, isRolling: false, turnTimer: null };

    case 'MOVE_TOKEN': {
        const { playerId, tokenIndex } = action;
        if (state.diceVal === null) return state;

        let newTokens = JSON.parse(JSON.stringify(state.tokens));
        const currentPos = newTokens[playerId][tokenIndex];
        let newPos = currentPos;
        const player = state.players.find(p => p.id === playerId);
        if (!player || player.deactivated) return state; 
        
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

                const startPosPlayer = PLAYER_START_POSITIONS[player.color];
                const hasCompletedLap = pos => {
                   if (startPosPlayer === 1) return true; // Red always considered completed
                   if (pos < startPosPlayer && currentPos >= startPosPlayer) return true; // Wrapped around
                   if (pos >= startPosPlayer && currentPos >= startPosPlayer) return true; // Started and still on first lap
                   return false; // not yet reached start
                };

                if (currentPos < homeStretchStart && endPos >= homeStretchStart && hasCompletedLap(currentPos)) {
                    const stepsIntoHome = endPos - homeStretchStart;
                    newPos = 52 + stepsIntoHome;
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
                    newTokens[pId] = newTokens[pId].map((pos: number) => {
                       if (pos === newPos) {
                           capturedOpponent = true;
                           const captureBonus = 25;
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

        const allHome = newTokens[playerId].every((pos: number) => pos === FINISH_POSITION);
        if (allHome) {
            // Find if there are other active players.
            const activePlayers = state.players.filter(p => !p.deactivated && !newTokens[p.id].every(pos => pos === FINISH_POSITION));
            
            // If this is the last or second-to-last player finishing, the game is over.
            if(activePlayers.length <= 1) {
                const winner = state.players.find(p => p.id === playerId);
                return { ...state, winner, tokens: newTokens, scores: newScores, captures: newCaptures, turnTimer: null };
            }
        }

        const history = [...state.history, { tokens: state.tokens, scores: state.scores, captures: state.captures, turn: state.turn }];

        const getsAnotherTurn = state.diceVal === 6 || newPos === FINISH_POSITION || capturedOpponent;
        
        // Immediately move to next turn's logic if no other turn is granted
        let nextTurn = state.turn;
        let nextState: GameState = { ...state, tokens: newTokens, scores: newScores, captures: newCaptures, history };

        if (!getsAnotherTurn) {
            let currentTurn = state.turn;
            do {
                currentTurn = (currentTurn + 1) % state.players.length;
            } while (state.players[currentTurn]?.deactivated || newTokens[currentTurn]?.every(p => p === FINISH_POSITION));
            nextTurn = currentTurn;
            nextState = { ...nextState, turn: nextTurn, diceVal: null };
        } else {
             nextState = { ...nextState, diceVal: null };
        }

        return {
            ...nextState,
            turnStartTime: Date.now(), // Reset timer for the next (or same) player
            turnTimer: null,
        };
    }

    case 'NEXT_TURN': {
        let currentTurn = state.turn;
        // Find the next active player
        do {
            currentTurn = (currentTurn + 1) % state.players.length;
        } while (state.players[currentTurn]?.deactivated || state.tokens[currentTurn]?.every(p => p === FINISH_POSITION));
        
        return {
            ...state,
            turn: currentTurn,
            diceVal: null,
            isRolling: false,
            turnStartTime: Date.now(),
            turnTimer: null,
        };
    }

    case 'START_TURN_TIMER':
      return { ...state, turnTimer: action.timerId, turnStartTime: Date.now() };
    
    case 'CLEAR_TURN_TIMER':
      if (state.turnTimer) clearTimeout(state.turnTimer);
      return { ...state, turnTimer: null };

    case 'SET_AI_DIFFICULTY':
      return { ...state, aiDifficulty: action.difficulty };

    default:
      return state;
  }
};

export const useGameEngine = () => {
  const [state, dispatch] = useReducer(gameReducer, createInitialState());

  useEffect(() => {
    if (state.winner || state.gameMode === null) {
      if (state.turnTimer) clearTimeout(state.turnTimer);
      return;
    }

    if (state.turnTimer) clearTimeout(state.turnTimer);

    const timerId = setTimeout(() => {
        console.log(`Player ${state.turn}'s time is up!`);
        dispatch({ type: 'NEXT_TURN' });
    }, TURN_DURATION);
    
    dispatch({ type: 'START_TURN_TIMER', turn: state.turn, timerId });
    
    return () => clearTimeout(timerId);

  }, [state.turn, state.winner, state.gameId, state.gameMode]);


  const getPossibleMoves = useCallback((playerId: number, dice: number): PossibleMove[] => {
    if (dice === null) return [];
    const player = state.players.find(p => p.id === playerId);
    const playerTokens = state.tokens[playerId];
    if (!player || !playerTokens || player.deactivated) return [];

    const moves: PossibleMove[] = [];

    playerTokens.forEach((pos, i) => {
      if (pos === FINISH_POSITION) return;
      let newPos;
      
      const startPos = PLAYER_START_POSITIONS[player.color];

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
            
            const startPosPlayer = PLAYER_START_POSITIONS[player.color];
            const hasCompletedLap = currentPos => {
               if (startPosPlayer === 1) return true; // Red starts at 1, so their lap is 'complete' relative to the home entry at 52.
               if (homeStretchStart < startPosPlayer) { // Blue and Green
                   return currentPos < startPosPlayer;
               } else { // Yellow
                   return currentPos > homeStretchStart || currentPos < startPosPlayer;
               }
            };
            

            if (pos < homeStretchStart && endPos >= homeStretchStart && hasCompletedLap(pos)) {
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

  const augmentedDispatch = (action: GameAction) => {
    if(state.turnTimer) clearTimeout(state.turnTimer);
    dispatch(action);
  };

  return { state, dispatch: augmentedDispatch, getPossibleMoves };
};
