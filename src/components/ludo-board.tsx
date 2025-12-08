"use client";

import { cn } from '@/lib/utils';
import { BOARD_LAYOUT, GRID_SIZE, MAIN_PATH, HOME_STRETCHES, PLAYER_BASE_POSITIONS, FINISH_POSITION, PLAYER_START_POSITIONS } from '@/lib/game-constants';
import type { GameState, Player } from '@/lib/types';
import { Star } from 'lucide-react';
import React from 'react';

export const playerColorCSS: Record<string, string> = {
    Red: 'hsl(var(--p-red))',
    Blue: 'hsl(var(--p-blue))',
    Green: 'hsl(var(--p-green))',
    Yellow: 'hsl(var(--p-yellow))',
};

const cellColorClasses: { [key: string]: string } = {
  'base-red': 'bg-red-500/80',
  'base-blue': 'bg-blue-500/80',
  'base-green': 'bg-green-500/80',
  'base-yellow': 'bg-yellow-400/80',
  'home-red': 'bg-red-500/50',
  'home-blue': 'bg-blue-500/50',
  'home-green': 'bg-green-500/50',
  'home-yellow': 'bg-yellow-400/50',
  'safe': 'bg-neutral-200',
  'path': 'bg-neutral-200/90',
  'home-triangle': 'bg-transparent',
};

const BoardCells = React.memo(({ turnPlayerId, players }: { turnPlayerId: number; players: Player[] }) => {
    const turnColor = players[turnPlayerId]?.color.toLowerCase();
    
    return (
        <>
            {BOARD_LAYOUT.flat().map((type, i) => {
                let content = null;
                if (type === 'safe') {
                    content = <Star className="w-5 h-5 text-gray-500" fill="currentColor" />;
                } else if (type && type.startsWith('base-')) {
                    content = (
                        <div className="w-10 h-10 bg-white/30 rounded-md grid grid-cols-2 grid-rows-2 gap-1 p-1">
                            <div className="w-full h-full rounded-full bg-white/50 border-2 border-gray-400/50"></div>
                            <div className="w-full h-full rounded-full bg-white/50 border-2 border-gray-400/50"></div>
                            <div className="w-full h-full rounded-full bg-white/50 border-2 border-gray-400/50"></div>
                            <div className="w-full h-full rounded-full bg-white/50 border-2 border-gray-400/50"></div>
                        </div>
                    );
                }


                return (
                    <div
                        key={i}
                        className={cn(
                            "flex items-center justify-center aspect-square border border-black/10",
                            type ? cellColorClasses[type] : 'bg-transparent'
                        )}
                    >
                       {content}
                    </div>
                );
            })}
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[33.33%] h-[33.33%]">
                <div className="w-full h-full relative">
                    <div className="absolute top-0 left-0 w-1/2 h-1/2 bg-red-500" style={{clipPath: 'polygon(0 0, 100% 0, 0 100%)'}}></div>
                    <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-blue-500" style={{clipPath: 'polygon(100% 0, 100% 100%, 0 0)'}}></div>
                    <div className="absolute bottom-0 right-0 w-1/2 h-1/2 bg-green-500" style={{clipPath: 'polygon(100% 100%, 0 100%, 100% 0)'}}></div>
                    <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-yellow-400" style={{clipPath: 'polygon(0 100%, 0 0, 100% 100%)'}}></div>
                </div>
            </div>
        </>
    );
});
BoardCells.displayName = 'BoardCells';

interface LudoBoardProps {
  tokens: GameState['tokens'];
  players: Player[];
  onTokenClick: (tokenIndex: number) => void;
  highlightedTokens: number[];
  highlightedSuggestion: number | null;
  isHumanTurn: boolean;
  turnPlayerId: number;
}


export default function LudoBoard({ tokens, players, onTokenClick, highlightedTokens, highlightedSuggestion, isHumanTurn, turnPlayerId }: LudoBoardProps) {
  const boardRef = React.useRef<HTMLDivElement>(null);
  
  const getTokenPosition = (playerId: number, tokenIndex: number): { top: string; left: string } => {
    const pos = tokens[playerId]?.[tokenIndex];
    if (pos === undefined) return { top: '50%', left: '50%'};

    let gridPos: { r: number; c: number } | null = null;
    
    if (pos === -1) {
      gridPos = PLAYER_BASE_POSITIONS[playerId][tokenIndex];
    } else if (pos >= 52 && pos < FINISH_POSITION) {
      const homeIndex = pos - 52;
      if (HOME_STRETCHES[playerId] && HOME_STRETCHES[playerId][homeIndex]) {
        gridPos = HOME_STRETCHES[playerId][homeIndex];
      }
    } else if (pos === FINISH_POSITION) {
        const homeStretchEnd = HOME_STRETCHES[playerId][5];
        const offsets = [{r: -0.5, c: -0.5}, {r: -0.5, c: 0.5}, {r: 0.5, c: -0.5}, {r: 0.5, c: 0.5}];
        gridPos = { r: homeStretchEnd.r + offsets[tokenIndex].r, c: homeStretchEnd.c + offsets[tokenIndex].c };
    } else if (pos > 0 && pos <= MAIN_PATH.length) {
      gridPos = MAIN_PATH[pos-1];
    }

    if (!gridPos) return { top: '50%', left: '50%' };
    
    const top = `${(gridPos.r / GRID_SIZE) * 100 + (100 / GRID_SIZE / 2)}%`;
    const left = `${(gridPos.c / GRID_SIZE) * 100 + (100 / GRID_SIZE / 2)}%`;
    
    return { top, left };
  };

  return (
    <div ref={boardRef} className="w-full aspect-square bg-neutral-100 rounded-lg overflow-hidden relative shadow-lg border-4 border-black/20 p-2">
        <div className="relative w-full h-full grid grid-cols-15 grid-rows-15 gap-0 z-0">
            <BoardCells turnPlayerId={turnPlayerId} players={players} />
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
                                width: '6.0%', 
                                height: '6.0%',
                            }}
                            className={cn(
                                "token absolute rounded-full flex items-center justify-center text-white font-black text-xs md:text-sm shadow-lg shadow-black/60 transition-all duration-300 ease-in-out border-2 border-white -translate-x-1/2 -translate-y-1/2 z-10",
                                isHumanTurn && isTurnPlayer && 'cursor-pointer',
                                canMove && "animate-pulse ring-4 ring-white ring-offset-2 ring-offset-black/50 scale-125 z-20",
                                highlightedSuggestion === ti && "ring-4 ring-offset-4 ring-cyan-400"
                            )}
                        >
                            <div className="w-3 h-3 rounded-full bg-white/50"></div>
                        </div>
                    )
                })
            )}
        </div>
    </div>
  );
}
