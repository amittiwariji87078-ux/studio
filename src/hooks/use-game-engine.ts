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
  PLAYER_COLORS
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
        let availableBots = botUsers.filter(b => !usedBotIds.has(b.uid));
        if (availableBots.length === 0) {
            // If all unique bots are used, allow reusing them
            availableBots = botUsers;
        }
        if (availableBots.length === 0) {
            // Fallback if no bots exist at all
            return { uid: `BOT${Math.random()}`, name: 'Bot', games: 0, wins: 0, captures: 0, score: 1000, stars: 5, protectionStars: 0, friends: [], isBot: true };
        }
        const bot = availableBots[Math.floor(Math.random() * availableBots.length)];
        usedBotIds.add(bot.uid);
        return bot;
      };
      
      // Player 0 is always the human, and always Red
      players.push({ id: 0, name: humanPlayer.name, color: 'Red', isHuman: true, isAI: false, uid: humanPlayer.uid });
      
      const playerColors = ['Red', 'Blue', 'Green', 'Yellow'];

      if (gameMode === 'pass-n-play') {
          for (let i = 1; i < 4; i++) {
              players.push({ id: i, name: `Player ${i+1}`, color: PLAYER_COLORS[i], isHuman: true, isAI: false, uid: `p${i+1}` });
          }
      } else { // Computer mode
        let playerSetup: (User | null)[] = [humanPlayer];
        
        switch (teamConfig) {
          case '1v1':
            playerSetup = [humanPlayer, null, getUniqueBot(), null];
            break;
          case '2v2':
            playerSetup = [humanPlayer, getUniqueBot(), getUniqueBot(), getUniqueBot()];
            // This setup seems wrong for 2v2. Let's correct it.
            // P0 (Human) and P2 (AI) are team 1. P1 (AI) and P3 (AI) are team 2.
            playerSetup = [humanPlayer, getUniqueBot(), getUniqueBot(), getUniqueBot()];
            break;
          case '1v3':
          default:
            playerSetup = [humanPlayer, getUniqueBot(), getUniqueBot(), getUniqueBot()];
            break;
        }

        for (let i = 1; i < 4; i++) {
          const user = playerSetup[i];
          if(user) {
              players.push({ id: i, name: user.name, color: PLAYER_COLORS[i], isHuman: false, isAI: true, uid: user.uid });
          } else {
              players.push({ id: i, name: `Deactivated`, color: PLAYER_COLORS[i], isHuman: false, isAI: false, deactivated: true, uid: `deactivated_${i}`});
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
        captures: { 0: 0, 1: 0, 2: 0, 3: 0 },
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
        } else if (currentPos > -1 && currentPos < FINISH_POSITION) {
            const homeStretchStart = PLAYER_HOME_STRETCH_START[player.color];
            
            // In home stretch
            if (currentPos >= 52) {
                 newPos = currentPos + state.diceVal;
            } else { 
                // On main path
                let endPos = currentPos + state.diceVal;
                
                // Logic to check if a full lap is completed to enter the home stretch.
                const lapCompleted = () => {
                    if (player.color === 'Red') return true; // Red's entry point is after 51, so they always complete a lap.
                    const entryPoint = PLAYER_HOME_STRETCH_START[player.color];
                    // If start is after entry, you must cross the '0' point.
                    if (PLAYER_START_POSITIONS[player.color] > entryPoint) {
                        return currentPos < PLAYER_START_POSITIONS[player.color] || currentPos >= entryPoint;
                    }
                    // If start is before entry, you just need to pass the entry point.
                    return currentPos >= entryPoint;
                }
                
                // Check if the token is about to pass its home entry point.
                if (currentPos < homeStretchStart && endPos >= homeStretchStart && lapCompleted()) {
                    const stepsIntoHome = endPos - homeStretchStart;
                    newPos = 52 + stepsIntoHome;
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
        if (state.players.length === 0) return state; // Game not started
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
    if (state.winner || state.gameMode === null || state.turn < 0) {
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
      
      const startPos = PLAYER_START_POSITIONS[player.color];

      if (pos === -1) {
        if (dice === 6) {
          const killCheck = isKill(startPos, playerId, state.tokens, state.players);
          moves.push({ tokenIndex: i, newPosition: startPos, ...killCheck });
        }
      } else {
         const homeStretchStart = PLAYER_HOME_STRETCH_START[player.color];
        if (pos >= 52) { // In home stretch
            let newPos = pos + dice;
            if (newPos <= 52 + HOME_STRETCH_LENGTH) {
                const finalPos = newPos === 52 + HOME_STRETCH_LENGTH ? FINISH_POSITION : newPos;
                moves.push({ tokenIndex: i, newPosition: finalPos, isKill: false });
            }
        } else { // On main path
            let endPos = pos + dice;
            
            const lapCompleted = () => {
                if (player.color === 'Red') return true;
                const entryPoint = PLAYER_HOME_STRETCH_START[player.color];
                const startPoint = PLAYER_START_POSITIONS[player.color];
                // If start is after entry, you must cross the '0' point.
                if (startPoint > entryPoint) {
                    return pos < startPoint;
                }
                // If start is before entry, you just need to be at or past entry.
                return endPos >= entryPoint;
            };
            

            if (pos < homeStretchStart && endPos >= homeStretchStart && lapCompleted()) {
                 const stepsIntoHome = endPos - homeStretchStart;
                 let newPos = 52 + stepsIntoHome;
                 if (newPos <= 52 + HOME_STRETCH_LENGTH) {
                    const finalPos = newPos === 52 + HOME_STRETCH_LENGTH ? FINISH_POSITION : newPos;
                    moves.push({ tokenIndex: i, newPosition: finalPos, isKill: false });
                 }
            } else {
                let newPos = endPos >= PATH_LENGTH ? (endPos - PATH_LENGTH) : endPos;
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
