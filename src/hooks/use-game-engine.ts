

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
  | { type: 'START_GAME'; gameMode: 'computer' | 'pass-n-play'; players: User[]; allUsers: User[]; teamConfig?: '1v1' | '1v3' | '2v2' }
  | { type: 'SET_DICE_VAL'; value: number }
  | { type: 'START_ROLL' }
  | { type: 'MOVE_TOKEN'; playerId: number; tokenIndex: number }
  | { type: 'NEXT_TURN' }
  | { type: 'RESET_GAME' }
  | { type: 'SET_AI_DIFFICULTY'; difficulty: 'easy' | 'normal' | 'hard' }
  | { type: 'START_TURN_TIMER' }
  | { type: 'GAME_OVER_REWARD'; coinBoosters: User['activeBoosters'] }
  | { type: 'CLEAR_TURN_TIMER' }
  | { type: 'ACTIVATE_SHIELD'; playerId: number }
  | { type: 'DEACTIVATE_SHIELD'; playerId: number }
  | { type: 'USE_EXTRA_ROLL' };

const defaultUser = {
    uid: 'P_DEFAULT',
    name: 'Player',
    avatar: '',
    games: 0,
    wins: 0,
    captures: 0,
    score: 0,
    stars: 0,
    protectionStars: 0,
    friends: [],
    mail: { gifts: [] },
    lifelines: { extraMoves: 0, shields: 0, extraRolls: 0 },
};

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
  shieldTimers: {},
  usedExtraRoll: false,
});

const gameReducer = (state: GameState, action: GameAction): GameState => {
  // Clear any existing timer when an action occurs
  if (state.turnTimer && action.type !== 'START_TURN_TIMER') {
      clearTimeout(state.turnTimer);
  }
    
  switch (action.type) {
    case 'START_GAME': {
      const { gameMode, players: playerUsers, allUsers, teamConfig = '1v3' } = action;
      if (!playerUsers || playerUsers.length === 0) {
        return state; // Cannot start a game without players
      }
      const humanPlayer = playerUsers[0];
      const botUsers = Object.values(allUsers).filter(u => u.isBot && u.uid !== humanPlayer.uid);
      const usedBotIds = new Set<string>();
      
      const getUniqueBot = (): User => {
        const availableBots = botUsers.filter(b => !usedBotIds.has(b.uid));
        if (availableBots.length === 0) {
            console.warn("No unique bots available, reusing bots.");
            const randomBot = botUsers[Math.floor(Math.random() * botUsers.length)];
            if (!randomBot) return { uid: `BOT_FALLBACK`, name: 'Bot', games: 0, wins: 0, captures: 0, score: 1000, stars: 5, protectionStars: 0, friends: [], isBot: true, mail: {gifts: []}, lifelines: { extraMoves: 0, shields: 0, extraRolls: 0 } };
            return randomBot;
        }
        const bot = availableBots[Math.floor(Math.random() * availableBots.length)];
        usedBotIds.add(bot.uid);
        return bot;
      };
      
      let players: Player[] = [];
      const playerColors = PLAYER_COLORS;

      if (gameMode === 'pass-n-play') {
          for (let i = 0; i < 4; i++) {
              if (i < playerUsers.length) {
                  const user = playerUsers[i];
                  // All human players in pass-n-play get the skin of the main user (player 0)
                  players.push({ ...defaultUser, ...user, id: i, color: playerColors[i], isHuman: true, isAI: false, activeSkin: humanPlayer.activeSkin });
              } else {
                  players.push({ id: i, name: `Empty`, color: playerColors[i], isHuman: false, isAI: false, deactivated: true, uid: `deactivated_${i}`, ...defaultUser });
              }
          }
      } else { // Computer mode
        let playerSetup: (User | null)[];
        
        switch (teamConfig) {
          case '1v1':
            playerSetup = [humanPlayer, null, getUniqueBot(), null];
            break;
          case '2v2':
            const partnerBot = getUniqueBot();
            players = [
                { id: 0, name: humanPlayer.name, color: 'Red', isHuman: true, isAI: false, uid: humanPlayer.uid, ...humanPlayer },
                { id: 1, name: getUniqueBot().name, color: 'Blue', isHuman: false, isAI: true, uid: getUniqueBot().uid, ...getUniqueBot() },
                { id: 2, name: partnerBot.name, color: 'Green', isHuman: false, isAI: true, uid: partnerBot.uid, teamId: 0, ...partnerBot },
                { id: 3, name: getUniqueBot().name, color: 'Yellow', isHuman: false, isAI: true, uid: getUniqueBot().uid, teamId: 1, ...getUniqueBot() },
            ];
            players[0].teamId = 0;
            players[1].teamId = 1;
            break;
          case '1v3':
          default:
            playerSetup = playerUsers.concat(Array(4 - playerUsers.length).fill(null));
            if (playerUsers.length < 4) {
                 for(let i=playerUsers.length; i < 4; i++) {
                    playerSetup[i] = getUniqueBot();
                 }
            }
            break;
        }

        if (teamConfig !== '2v2') {
            players = [];
            for (let i = 0; i < 4; i++) {
                const user = playerSetup[i];
                if (user) {
                    const isHuman = i === 0;
                    players.push({ id: i, name: user.name, color: playerColors[i], isHuman: isHuman, isAI: !isHuman, uid: user.uid, ...user });
                } else {
                    players.push({ id: i, name: `Empty`, color: playerColors[i], isHuman: false, isAI: false, deactivated: true, uid: `deactivated_${i}`, ...defaultUser });
                }
            }
        }
      }
      
      // Ensure the human player has the latest activeSkin
      const humanPlayerInGame = players.find(p => p.uid === humanPlayer.uid);
      if(humanPlayerInGame){
        humanPlayerInGame.activeSkin = humanPlayer.activeSkin;
      }
      if(gameMode === 'pass-n-play') {
          players.forEach(p => {
              if (p.isHuman) {
                  p.activeSkin = humanPlayer.activeSkin;
              }
          })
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
        Object.values(state.shieldTimers).forEach(timer => timer && clearTimeout(timer));
        return createInitialState();
    }
    
    case 'GAME_OVER_REWARD': {
      const humanPlayer = state.players.find(p => p.isHuman);
      if (!humanPlayer) return state;

      let coinGain = 100;
      if (action.coinBoosters?.['50_percent_coin_boost'] && action.coinBoosters['50_percent_coin_boost'] > Date.now()) {
          coinGain *= 1.5;
      }
      if (action.coinBoosters?.['100_percent_coin_boost'] && action.coinBoosters['100_percent_coin_boost'] > Date.now()) {
          coinGain *= 2;
      }

      const newScores = {...state.scores};
      newScores[humanPlayer.id] = (newScores[humanPlayer.id] || 0) + Math.round(coinGain);
      
      return { ...state, scores: newScores };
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

        if (move.isKill) {
             for (const p of state.players) {
                if (p.id !== playerId && !p.deactivated && newTokens[p.id]) {
                    newTokens[p.id] = newTokens[p.id].map((pos: number, tIndex: number) => {
                       if (pos === newPos && !state.players[p.id].isShielded) {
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
                 let finalState = { ...state, winner, tokens: newTokens, scores: newScores, captures: newCaptures, turnTimer: null };
                 return finalState;
            }
        }

        const history = [...state.history, { tokens: state.tokens, scores: state.scores, captures: state.captures, turn: state.turn }];

        const getsAnotherTurn = state.diceVal === 6 || newPos === FINISH_POSITION || capturedOpponent || state.usedExtraRoll;
        
        let nextTurn = state.turn;
        let nextState: GameState = { ...state, tokens: newTokens, scores: newScores, captures: newCaptures, history, diceVal: null, usedExtraRoll: false };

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
            usedExtraRoll: false,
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
      
    case 'ACTIVATE_SHIELD': {
        const newPlayers = state.players.map(p =>
            p.id === action.playerId ? { ...p, isShielded: true } : p
        );
        return { ...state, players: newPlayers };
    }

    case 'DEACTIVATE_SHIELD': {
        const newPlayers = state.players.map(p =>
            p.id === action.playerId ? { ...p, isShielded: false } : p
        );
        return { ...state, players: newPlayers, shieldTimers: { ...state.shieldTimers, [action.playerId]: null } };
    }
    
    case 'USE_EXTRA_ROLL': {
        return { ...state, usedExtraRoll: true };
    }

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
        
        if (pos > 52) { // In home stretch (using > 52 to signify home stretch)
            let newPos = pos + dice;
            if (newPos <= 52 + HOME_STRETCH_LENGTH) {
                const finalPos = newPos === 52 + HOME_STRETCH_LENGTH ? FINISH_POSITION : newPos;
                moves.push({ tokenIndex: i, newPosition: finalPos, isKill: false });
            }
        } else { // On main path
            let endPos = pos + dice;

            // This logic determines if the token should enter the home stretch.
            // A token is eligible to enter if its current position is before its home stretch entry point
            // and its new position is at or after it. This needs to handle the wraparound case for Red.
            const isPassingHomeEntry = (player.color === 'Red')
                ? (pos <= 52 && endPos > 52) // Red crosses the 52->1 boundary
                : (pos < homeStretchEntry && endPos >= homeStretchEntry);

            if (isPassingHomeEntry) {
                 const stepsIntoHome = endPos - homeStretchEntry;
                 let newPosInHome = 52 + 1 + stepsIntoHome;
                 if (newPosInHome <= 52 + HOME_STRETCH_LENGTH) {
                    const finalPos = newPosInHome === 52 + HOME_STRETCH_LENGTH ? FINISH_POSITION : newPosInHome;
                    moves.push({ tokenIndex: i, newPosition: finalPos, isKill: false });
                 }
                 // If it overshoots, it's not a valid home stretch move, so we don't add it.
            } else {
                // Does not enter home stretch, just moves along the path
                let newPos = endPos > PATH_LENGTH ? (endPos - PATH_LENGTH) : endPos;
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

  useEffect(() => {
      state.players.forEach(player => {
          if (player.isShielded && !state.shieldTimers[player.id]) {
              const shieldTimer = setTimeout(() => {
                  dispatch({ type: 'DEACTIVATE_SHIELD', playerId: player.id });
              }, 20000); // 20 seconds
              
              // This is a bit of a hack to store the timer without dispatching
              // A better solution might involve a more complex state management for timers
              state.shieldTimers[player.id] = shieldTimer;
          }
      });

      return () => {
          Object.values(state.shieldTimers).forEach(timer => timer && clearTimeout(timer));
      }
  }, [state.players, state.shieldTimers]);


  const getMoves = useCallback((playerId: number, dice: number): PossibleMove[] => {
    return getPossibleMoves(playerId, dice, state.tokens, state.players);
  }, [state.players, state.tokens]);

  return { state, dispatch, getPossibleMoves: getMoves };
};
