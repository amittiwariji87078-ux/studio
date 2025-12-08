"use client";

import { cn } from '@/lib/utils';
import { BOARD_LAYOUT, GRID_SIZE, MAIN_PATH, HOME_STRETCHES, PLAYER_BASE_POSITIONS, FINISH_POSITION, PLAYER_START_POSITIONS } from '@/lib/game-constants';
import type { GameState, Player } from '@/lib/types';
import { Home, Star } from 'lucide-react';
import React from 'react';

interface LudoBoardProps {
    tokens: GameState['tokens'];
    players: Player[];
    onTokenClick: (tokenIndex: number) => void;
    highlightedTokens: number[];
    highlightedSuggestion: number | null;
    isHumanTurn: boolean;
    turnPlayerId: number;
}

const cellColorClasses: { [key: string]: string } = {
  'base-red': 'bg-red-500/20',
  'base-blue': 'bg-blue-500/20',
  'base-green': 'bg-green-500/20',
  'base-yellow': 'bg-yellow-500/20',
  'home-red': 'bg-red-500/40',
  'home-blue': 'bg-blue-500/40',
  'home-green': 'bg-green-500/40',
  'home-yellow': 'bg-yellow-500/40',
  'safe': 'bg-white/10',
  'path': 'bg-white/5',
  'home-triangle': 'bg-gradient-to-br from-red-500 via-blue-500 to-yellow-500',
};

const playerColorCSS: Record<string, string> = {
    Red: 'hsl(var(--p-red))',
    Blue: 'hsl(var(--p-blue))',
    Green: 'hsl(var(--p-green))',
    Yellow: 'hsl(var(--p-yellow))',
};

// Memoize board cells to prevent re-renders on every token move
const BoardCells = React.memo(() => {
    return (
        <>
            {BOARD_LAYOUT.flat().map((type, i) => {
                const isStart = Object.values(PLAYER_START_POSITIONS).includes(MAIN_PATH.findIndex(p => p.r * GRID_SIZE + p.c === i));
                return (
                    <div
                        key={i}
                        className={cn(
                            "rounded-md flex items-center justify-center aspect-square",
                            type ? cellColorClasses[type] : 'bg-transparent',
                        )}
                    >
                        {type === 'safe' && <Star className="w-3 h-3 text-yellow-300/50" />}
                        {type === 'home-triangle' && <Home className="w-8 h-8 text-white/80" />}
                        {isStart && <Star className="w-4 h-4 text-white/70" />}
                    </div>
                );
            })}
        </>
    );
});
BoardCells.displayName = 'BoardCells';


export default function LudoBoard({ tokens, players, onTokenClick, highlightedTokens, highlightedSuggestion, isHumanTurn, turnPlayerId }: LudoBoardProps) {
  const boardRef = React.useRef<HTMLDivElement>(null);
  
  const getTokenPosition = (playerId: number, tokenIndex: number): { top: string; left: string } => {
    const pos = tokens[playerId][tokenIndex];
    let gridPos: { r: number; c: number } | null = null;
    
    if (pos === -1) {
      gridPos = PLAYER_BASE_POSITIONS[playerId][tokenIndex];
    } else if (pos >= 52 && pos < FINISH_POSITION) { // Home stretch
      const homeIndex = pos - 52;
      if (HOME_STRETCHES[playerId] && HOME_STRETCHES[playerId][homeIndex]) {
        gridPos = HOME_STRETCHES[playerId][homeIndex];
      }
    } else if (pos === FINISH_POSITION) { // Finished
      gridPos = { r: 7, c: 7 };
    } else if (pos >= 0 && pos < MAIN_PATH.length) { // Main path
      gridPos = MAIN_PATH[pos];
    }

    if (!gridPos) return { top: '50%', left: '50%' };
    
    const top = `${(gridPos.r / GRID_SIZE) * 100}%`;
    const left = `${(gridPos.c / GRID_SIZE) * 100}%`;
    
    return { top, left };
  };

  return (
    <div ref={boardRef} className="w-full aspect-square bg-[#07294b] rounded-xl overflow-hidden relative shadow-lg shadow-black/60">
        <div className="absolute inset-0 bg-no-repeat bg-center bg-cover opacity-5 pointer-events-none" style={{backgroundImage: "url('https://www.transparenttextures.com/patterns/wood-pattern.png')"}}></div>
        <div className="relative w-[96%] h-[96%] m-auto grid grid-cols-15 grid-rows-15 gap-1 z-10 p-1 md:p-2">
            <BoardCells />
            {players.map(player =>
                tokens[player.id]?.map((pos, ti) => {
                    const isTurnPlayer = player.id === turnPlayerId;
                    const canMove = isHumanTurn && isTurnPlayer && highlightedTokens.includes(ti);

                    return (
                        <div
                            key={`${player.id}-${ti}`}
                            onClick={() => isHumanTurn && isTurnPlayer && onTokenClick(ti)}
                            style={{
                                ...getTokenPosition(player.id, ti),
                                backgroundColor: playerColorCSS[player.color],
                                width: '6.66%', 
                                height: '6.66%',
                            }}
                            className={cn(
                                "token absolute rounded-full flex items-center justify-center text-white font-black text-xs md:text-sm shadow-lg shadow-black/60 transition-all duration-300 ease-in-out -translate-x-1/2 -translate-y-1/2",
                                pos === -1 && 'w-[5.5%] h-[5.5%]',
                                isHumanTurn && isTurnPlayer && 'cursor-pointer',
                                canMove && "animate-pulse ring-2 ring-white ring-offset-2 ring-offset-black/50 scale-110",
                                highlightedSuggestion === ti && "ring-4 ring-offset-4 ring-cyan-400"
                            )}
                        >
                            {pos === FINISH_POSITION ? <Home className="w-4 h-4"/> : (ti + 1) }
                        </div>
                    )
                })
            )}
        </div>
    </div>
  );
}
