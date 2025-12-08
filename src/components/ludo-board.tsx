"use client";

import { cn } from '@/lib/utils';
import { BOARD_LAYOUT } from '@/lib/game-constants';
import type { GameState, Player } from '@/lib/types';
import { Star } from 'lucide-react';
import React from 'react';
import { getTokenPosition } from '@/lib/game-logic';

export const playerColorCSS: Record<string, string> = {
    Red: 'hsl(var(--p-red))',
    Blue: 'hsl(var(--p-blue))',
    Green: 'hsl(var(--p-green))',
    Yellow: 'hsl(var(--p-yellow))',
};

const cellColorClasses: { [key: string]: string } = {
  'base-red': 'bg-red-800',
  'base-blue': 'bg-blue-800',
  'base-green': 'bg-green-800',
  'base-yellow': 'bg-yellow-700',
  'home-red': 'bg-red-600/70',
  'home-blue': 'bg-blue-600/70',
  'home-green': 'bg-green-600/70',
  'home-yellow': 'bg-yellow-500/70',
  'safe': 'bg-neutral-300/20 border-black/10',
  'path': 'bg-neutral-200/10 border-black/10',
  'home-triangle': 'bg-transparent',
};

const BoardCells = React.memo(() => {
    return (
        <>
            {BOARD_LAYOUT.flat().map((type, i) => {
                let content = null;
                if (type === 'safe') {
                    content = <Star className="w-5 h-5 text-yellow-300/50" fill="currentColor" />;
                } else if (type && type.startsWith('base-')) {
                    content = (
                        <div className="w-full h-full bg-black/20 rounded-md grid grid-cols-2 grid-rows-2 gap-1 p-1">
                            <div className="w-full h-full rounded-full bg-white/10 border-2 border-black/20"></div>
                            <div className="w-full h-full rounded-full bg-white/10 border-2 border-black/20"></div>
                            <div className="w-full h-full rounded-full bg-white/10 border-2 border-black/20"></div>
                            <div className="w-full h-full rounded-full bg-white/10 border-2 border-black/20"></div>
                        </div>
                    );
                }

                return (
                    <div
                        key={i}
                        className={cn(
                            "flex items-center justify-center aspect-square border border-black/20",
                            type ? cellColorClasses[type] : 'bg-transparent'
                        )}
                    >
                       {content}
                    </div>
                );
            })}
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[33.33%] h-[33.33%]">
                <div className="w-full h-full relative">
                    <div className="absolute top-0 left-0 w-1/2 h-1/2 bg-red-800" style={{clipPath: 'polygon(0 0, 100% 0, 0 100%)'}}></div>
                    <div className="absolute top-0 right-0 w-1/2 h-1/2 bg-blue-800" style={{clipPath: 'polygon(100% 0, 100% 100%, 0 0)'}}></div>
                    <div className="absolute bottom-0 right-0 w-1/2 h-1/2 bg-green-800" style={{clipPath: 'polygon(100% 100%, 0 100%, 100% 0)'}}></div>
                    <div className="absolute bottom-0 left-0 w-1/2 h-1/2 bg-yellow-700" style={{clipPath: 'polygon(0 100%, 0 0, 100% 100%)'}}></div>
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
  isHumanTurn: boolean;
  turnPlayerId: number;
}

export default function LudoBoard({ tokens, players, onTokenClick, highlightedTokens, isHumanTurn, turnPlayerId }: LudoBoardProps) {
  const boardRef = React.useRef<HTMLDivElement>(null);

  return (
    <div ref={boardRef} className="w-full aspect-square bg-neutral-100 rounded-lg overflow-hidden relative shadow-lg border-4 border-black/20 p-2">
        <div className="relative w-full h-full grid grid-cols-15 grid-rows-15 gap-0 z-0">
            <BoardCells />
            {players.map(player =>
                player && tokens[player.id]?.map((pos, ti) => {
                    const isTurnPlayer = player.id === turnPlayerId;
                    const canMove = isHumanTurn && isTurnPlayer && highlightedTokens.includes(ti);

                    return (
                        <div
                            key={`${player.id}-${ti}`}
                            onClick={() => isHumanTurn && isTurnPlayer && onTokenClick(ti)}
                            style={{
                                ...getTokenPosition(player.id, ti, tokens),
                                backgroundColor: playerColorCSS[player.color],
                                width: '6.0%', 
                                height: '6.0%',
                            }}
                            className={cn(
                                "token absolute rounded-full flex items-center justify-center text-white font-black text-xs md:text-sm shadow-lg shadow-black/60 transition-all duration-300 ease-in-out border-2 border-white/80 -translate-x-1/2 -translate-y-1/2 z-10",
                                isHumanTurn && isTurnPlayer && 'cursor-pointer',
                                canMove && "ring-4 ring-white ring-offset-2 ring-offset-black/50 scale-125 z-20",
                            )}
                        >
                            <div className="w-[60%] h-[60%] rounded-full bg-white/30 transform-gpu transition-transform group-hover:scale-110"></div>
                        </div>
                    )
                })
            )}
        </div>
    </div>
  );
}
