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
  | { type: 'START_TURN_TIMER' }
  | { type: 'CLEAR_TURN_TIMER' };


const createInitialState = (): GameState => ({
  gameMode: null,
  players: [],
  tokens: {},
  turn: -1,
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
  if (state.turnTimer && action.type !== 'START_TURN_TIMER') {
      clearTimeout(state.turnTimer);
  }
    
  switch (action.type) {
    case 'START_GAME': {
      const { gameMode, humanPlayer, allUsers, teamConfig = '1v3' } = action;
      let players: Player[] = [];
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
      
      // Player 0 is always the human player and is Red
      players.push({ id: 0, name: humanPlayer.name, color: 'Red', isHuman: true, isAI: false, uid: humanPlayer.uid });
      
      const playerColors = PLAYER_COLORS;

      if (gameMode === 'pass-n-play') {
          for (let i = 1; i < 4; i++) {
              players.push({ id: i, name: `Player ${i+1}`, color: playerColors[i], isHuman: true, isAI: false, uid: `p${i+1}` });
          }
      } else { // Computer mode
        let playerSetup: (User | null)[];
        
        switch (teamConfig) {
          case '1v1':
            // Human (Red) vs AI (Green)
            playerSetup = [humanPlayer, null, getUniqueBot(), null];
            break;
          case '2v2':
            // Human (Red) & AI (Blue) vs AI (Green) & AI (Yellow)
             playerSetup = [humanPlayer, getUniqueBot(), getUniqueBot(), getUniqueBot()];
             // For 2v2, the human's partner is player 2 (Green)
             // Let's adjust for Red & Blue vs Green & Yellow
             players = [
                { id: 0, name: humanPlayer.name, color: 'Red', isHuman: true, isAI: false, uid: humanPlayer.uid },
                { id: 1, name: getUniqueBot().name, color: 'Blue', isHuman: false, isAI: true, uid: getUniqueBot().uid },
                { id: 2, name: getUniqueBot().name, color: 'Green', isHuman: false, isAI: true, uid: getUniqueBot().uid },
                { id: 3, name: getUniqueBot().name, color: 'Yellow', isHuman: false, isAI: true, uid: getUniqueBot().uid },
             ];
            break;
          case '1v3':
          default:
            playerSetup = [humanPlayer, getUniqueBot(), getUniqueBot(), getUniqueBot()];
            break;
        }

        if (teamConfig !== '2v2') {
            players = [];
            // Player 0 is always the human
            players.push({ id: 0, name: humanPlayer.name, color: 'Red', isHuman: true, isAI: false, uid: humanPlayer.uid });

            // Fill other player slots
            for (let i = 1; i < 4; i++) {
                const user = playerSetup[i];
                if (user) {
                    players.push({ id: i, name: user.name, color: playerColors[i], isHuman: false, isAI: true, uid: user.uid });
                } else {
                    players.push({ id: i, name: `Empty`, color: playerColors[i], isHuman: false, isAI: false, deactivated: true, uid: `deactivated_${i}`});
                }
            }
        }
      }

      const initialTokens: GameState['tokens'] = {};
      players.forEach(p => {
        if (!p.deactivated) {
          initialTokens[p.id] = [-1, -1, -1, -1];
        }
      });
      
      const firstActivePlayer = players.find(p => !p.deactivated);
      
      return {
        ...createInitialState(),
        gameMode: action.gameMode,
        players,
        tokens: initialTokens,
        turn: firstActivePlayer ? firstActivePlayer.id : -1,
        gameId: Date.now(),
        turnStartTime: Date.now(),
      };
    }
    
    case 'RESET_GAME': {
        if(state.turnTimer) clearTimeout(state.turnTimer);
        return createInitialState();
    }

    case 'START_ROLL':
      return { ...state, isRolling: true, diceVal: null, turnTimer: null };

    case 'SET_DICE_VAL':
      return { ...state, diceVal: action.value, isRolling: false };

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

        const moves = getPossibleMoves(playerId, state.diceVal, state.tokens, state.players);
        const move = moves.find(m => m.tokenIndex === tokenIndex);
        
        if (!move) {
            return state; // Invalid move
        }

        newPos = move.newPosition;

        if (newPos === currentPos) return state; // No change in position means invalid move logic somewhere

        if (newPos > 0 && newPos < PATH_LENGTH && !SAFE_ZONES.has(newPos)) {
            for (const p of state.players) {
                if (p.id !== playerId && !p.deactivated && newTokens[p.id]) {
                    newTokens[p.id] = newTokens[p.id].map((pos: number) => {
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
        
        if(newPos === FINISH_POSITION) {
            newScores[playerId] += 50;
        }

        const allHome = newTokens[playerId].every((pos: number) => pos === FINISH_POSITION);
        if (allHome) {
            const activePlayers = state.players.filter(p => !p.deactivated && (!newTokens[p.id] || !newTokens[p.id].every(pos => pos === FINISH_POSITION)));
            
            if(activePlayers.length <= 1) {
                const winner = state.players.find(p => p.id === playerId);
                return { ...state, winner, tokens: newTokens, scores: newScores, captures: newCaptures, turnTimer: null };
            }
        }

        const history = [...state.history, { tokens: state.tokens, scores: state.scores, captures: state.captures, turn: state.turn }];

        const getsAnotherTurn = state.diceVal === 6 || newPos === FINISH_POSITION || capturedOpponent;
        
        let nextTurn = state.turn;
        let nextState: GameState = { ...state, tokens: newTokens, scores: newScores, captures: newCaptures, history, diceVal: null };

        if (!getsAnotherTurn) {
            let currentTurn = state.turn;
            do {
                currentTurn = (currentTurn + 1) % state.players.length;
            } while (state.players[currentTurn]?.deactivated || newTokens[currentTurn]?.every(p => p === FINISH_POSITION));
            nextTurn = currentTurn;
            nextState = { ...nextState, turn: nextTurn };
        }

        return {
            ...nextState,
            turnStartTime: Date.now(),
        };
    }

    case 'NEXT_TURN': {
        let currentTurn = state.turn;
        if (state.players.length === 0 || currentTurn < 0) return state;
        let nextTurn = (currentTurn + 1) % state.players.length;
        
        while(state.players[nextTurn]?.deactivated || state.tokens[nextTurn]?.every(p => p === FINISH_POSITION)) {
            nextTurn = (nextTurn + 1) % state.players.length;
            if(nextTurn === currentTurn) { // Full circle, maybe game over
                return state;
            }
        }
        
        return {
            ...state,
            turn: nextTurn,
            diceVal: null,
            isRolling: false,
            turnStartTime: Date.now(),
        };
    }

    case 'START_TURN_TIMER':
      return { ...state, turnStartTime: Date.now() };
    
    case 'CLEAR_TURN_TIMER':
      if (state.turnTimer) clearTimeout(state.turnTimer);
      return { ...state, turnTimer: null };

    case 'SET_AI_DIFFICULTY':
      return { ...state, aiDifficulty: action.difficulty };

    default:
      return state;
  }
};


// This is a helper function that should be outside the reducer to be used in getPossibleMoves.
const getPossibleMoves = (playerId: number, dice: number, tokens: GameState['tokens'], players: Player[]): PossibleMove[] => {
    if (dice === null) return [];
    const player = players.find(p => p.id === playerId);
    const playerTokens = tokens[playerId];
    if (!player || !playerTokens || player.deactivated) return [];

    const moves: PossibleMove[] = [];

    playerTokens.forEach((pos, i) => {
      if (pos === FINISH_POSITION) return;
      
      const startPos = PLAYER_START_POSITIONS[player.color];

      if (pos === -1) {
        if (dice === 6) {
          const killCheck = isKill(startPos, playerId, tokens, players);
          moves.push({ tokenIndex: i, newPosition: startPos, ...killCheck });
        }
      } else {
        const homeStretchEntry = PLAYER_HOME_STRETCH_START[player.color];
        
        if (pos >= 52) { // In home stretch
            let newPos = pos + dice;
            if (newPos <= 52 + HOME_STRETCH_LENGTH) {
                const finalPos = newPos === 52 + HOME_STRETCH_LENGTH ? FINISH_POSITION : newPos;
                moves.push({ tokenIndex: i, newPosition: finalPos, isKill: false });
            }
        } else { // On main path
            let endPos = pos + dice;

            // Check if the token is about to cross its home stretch entry point.
            // A token has completed a lap if its current position is before its entry point
            // and its new position is at or after it. This handles the wraparound case for Red.
            const hasCompletedLap = (player.color === 'Red') 
                ? true // Red's entry point is after the wrap-around, so any move crossing 52 is a lap
                : (pos < homeStretchEntry && endPos >= homeStretchEntry);

            if (hasCompletedLap) {
                // Check if the token passes its home stretch entry
                let passesHomeEntry = false;
                if (player.color === 'Red') {
                    // Red's home entry is 52. If it wraps around, it's considered passing.
                    passesHomeEntry = pos > endPos || endPos > homeStretchEntry;
                } else {
                    passesHomeEntry = pos < homeStretchEntry && endPos >= homeStretchEntry;
                }
                
                if (passesHomeEntry) {
                     const stepsIntoHome = endPos - homeStretchEntry;
                     let newPos = 52 + stepsIntoHome;
                     if (newPos <= 52 + HOME_STRETCH_LENGTH) {
                        const finalPos = newPos === 52 + HOME_STRETCH_LENGTH ? FINISH_POSITION : newPos;
                        moves.push({ tokenIndex: i, newPosition: finalPos, isKill: false });
                     }
                     // If it overshoots, it's not a valid home stretch move, so we don't add it.
                } else {
                    // Does not enter home stretch, just moves along the path
                    let newPos = endPos >= PATH_LENGTH ? (endPos - PATH_LENGTH + 1) : endPos;
                     if(newPos === 0) newPos = 52; // Fix for wrapping around to 0
                    const killCheck = isKill(newPos, playerId, tokens, players);
                    moves.push({ tokenIndex: i, newPosition: newPos, ...killCheck });
                }

            } else {
                let newPos = endPos >= PATH_LENGTH ? (endPos - PATH_LENGTH + 1) : endPos;
                 if(newPos === 0) newPos = 52; // Fix for wrapping around to 0
                const killCheck = isKill(newPos, playerId, tokens, players);
                moves.push({ tokenIndex: i, newPosition: newPos, ...killCheck });
            }
        }
      }
    });
    return moves;
  };


export const useGameEngine = () => {
  const [state, dispatch] = useReducer(gameReducer, createInitialState());

  useEffect(() => {
    let timerId: NodeJS.Timeout | null = null;
    if (state.winner || state.gameMode === null || state.turn < 0 || !state.turnStartTime) {
      if (state.turnTimer) clearTimeout(state.turnTimer);
      return;
    }

    if (state.turnTimer) clearTimeout(state.turnTimer);

    timerId = setTimeout(() => {
        dispatch({ type: 'NEXT_TURN' });
    }, TURN_DURATION);
    
    // Using a new state object for the timer to avoid direct mutation
    const newState = {...state, turnTimer: timerId};
    
    return () => {
        if(timerId) clearTimeout(timerId)
    };

  }, [state.turn, state.winner, state.gameId, state.turnStartTime]);


  const getMoves = useCallback((playerId: number, dice: number): PossibleMove[] => {
    return getPossibleMoves(playerId, dice, state.tokens, state.players);
  }, [state.players, state.tokens]);

  return { state, dispatch, getPossibleMoves: getMoves };
};
