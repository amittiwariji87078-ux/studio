export type PlayerColor = 'Red' | 'Green' | 'Yellow' | 'Blue';

export interface Gift {
  id: string;
  name: string;
  from: string;
  claimed: boolean;
  type: 'resource' | 'membership' | 'skin';
  amount?: number; // for coins or stars
  duration?: 'daily' | 'weekly' | 'monthly'; // for membership
  skinId?: 'fire_effect' | 'car_skin';
}

export interface Player {
  id: number;
  name: string;
  color: PlayerColor;
  isHuman: boolean;
  isAI?: boolean;
  deactivated?: boolean;
  uid: string;
  teamId?: number;
  membership?: User['membership'];
  activeSkin?: User['activeSkin'];
  lifelines?: User['lifelines'];
  isShielded?: boolean;
}

export type TokenState = number[]; // Array of 4 token positions, -1 for base

export interface GameState {
  gameMode: 'computer' | 'pass-n-play' | null;
  players: Player[];
  tokens: Record<number, TokenState>;
  scores: Record<number, number>;
  captures: Record<number, number>;
  turn: number;
  diceVal: number | null;
  winner: Player | null;
  isRolling: boolean;
  gameId: number;
  history: { tokens: Record<number, TokenState>; scores: Record<number, number>; captures: Record<number, number>, turn: number }[];
  aiDifficulty: 'easy' | 'normal' | 'hard';
  getsAnotherTurn?: boolean;
  turnStartTime: number | null;
  turnTimer: NodeJS.Timeout | null;
  shieldTimers: Record<number, NodeJS.Timeout | null>;
  usedExtraRoll: boolean;
}

export interface User {
  uid: string;
  name: string;
  avatar?: string;
  games: number;
  wins: number;
  captures: number;
  score: number;
  stars: number;
  protectionStars: number;
  friends: string[];
  sentRequests?: string[];
  isBot?: boolean;
  isNewUser?: boolean;
  isGuest?: boolean;
  password?: string;
  membership?: {
    type: 'monthly' | 'weekly' | 'daily';
    expiresAt: number;
  };
  inventory?: string[];
  lifelines: {
    extraMoves: number;
    shields: number;
    extraRolls: number;
  };
  activeSkin?: string;
  lastCoinClaim?: number;
  lastStarClaim?: number;
  mail: {
    gifts: Gift[];
  };
  lastGameRewardClaimed?: number;
  activeBoosters?: {
    [boosterId: string]: number; // key is booster id, value is expiry timestamp
  };
  lastAdCoinClaim?: number;
  miniGameWallet?: number;
}

export interface Rank {
    name: string;
    minStars: number;
    logoUrl: string;
}

export interface PossibleMove {
  tokenIndex: number;
  newPosition: number;
  isKill: boolean;
  capturedPlayerId?: number;
  isSuggestion?: boolean;
}

export type Screen = 'splash' | 'lobby' | 'game' | 'profile' | 'leaderboard' | 'friend-lobby';

export type Lifeline = 'extra_move' | 'shield' | 'extra_roll';

export interface SpinWheelItem {
    type: 'coins' | 'lifeline' | 'token-skin' | 'effect';
    value: number | string;
    label: string;
    isGrand?: boolean;
    rarity?: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
}

export interface CollectionItem {
    id: string;
    name: string;
    type: 'token-skin' | 'effect';
    icon: React.ReactNode;
}

export type AviatorStatus = "waiting" | "betting" | "playing" | "crashed";
export type ColorTradingStatus = "betting" | "spinning" | "finished";
