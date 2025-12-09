"use client";

import { cn } from '@/lib/utils';
import { BOARD_LAYOUT, HOME_STRETCHES_ARROWS } from '@/lib/game-constants';
import type { GameState, Player, PossibleMove } from '@/lib/types';
import { Star, ChevronRight, ChevronDown, ChevronUp, ChevronLeft, Car } from 'lucide-react';
import React from 'react';
import { getTokenPosition } from '@/lib/game-logic';

export const playerColorCSS: Record<string, string> = {
    Red: 'hsl(var(--p-red))',
    Blue: 'hsl(var(--p-blue))',
    Green: 'hsl(var(--p-green))',
    Yellow: 'hsl(var(--p-yellow))',
};

const cellColorClasses: { [key: string]: string } = {
  'base-red': 'bg-red-800/80',
  'base-blue': 'bg-blue-800/80',
  'base-green': 'bg-green-800/80',
  'base-yellow': 'bg-yellow-700/80',
  'home-red': 'bg-red-600/70',
  'home-blue': 'bg-blue-600/70',
  'home-green': 'bg-green-600/70',
  'home-yellow': 'bg-yellow-500/70',
  'safe': 'bg-neutral-300/20 border-black/10',
  'path': 'bg-neutral-200/10 border-black/10',
  'home-triangle': 'bg-neutral-900',
};

const ArrowIcon = ({ color, direction }: { color: string, direction: 'up' | 'down' | 'left' | 'right' }) => {
    const className = `w-4 h-4 text-${color}-300`;
    switch (direction) {
        case 'up': return <ChevronUp className={className} />;
        case 'down': return <ChevronDown className={className} />;
        case 'left': return <ChevronLeft className={className} />;
        case 'right': return <ChevronRight className={className} />;
        default: return null;
    }
};

const BoardCells = React.memo(() => {
    return (
        <>
            {BOARD_LAYOUT.flat().map((type, i) => {
                let content = null;
                const arrow = HOME_STRETCHES_ARROWS.find(a => a.index === i);

                if (type === 'safe') {
                    content = <Star className="w-5 h-5 text-yellow-300/50" fill="currentColor" />;
                } else if (arrow) {
                    content = <ArrowIcon color={arrow.color.toLowerCase()} direction={arrow.direction} />;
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
        </>
    );
});
BoardCells.displayName = 'BoardCells';

interface LudoBoardProps {
  tokens: GameState['tokens'];
  players: Player[];
  onTokenClick: (tokenIndex: number) => void;
  highlightedTokens: PossibleMove[];
  isHumanTurn: boolean;
  turnPlayerId: number;
}

export default function LudoBoard({ tokens, players, onTokenClick, highlightedTokens, isHumanTurn, turnPlayerId }: LudoBoardProps) {
  const boardRef = React.useRef<HTMLDivElement>(null);

  const playerColorMap: Record<string, {1: string, 2: string}> = {
    Red: { 1: 'rgba(255, 59, 48, 0.7)', 2: 'rgba(255, 149, 0, 0.7)' },
    Blue: { 1: 'rgba(0, 122, 255, 0.7)', 2: 'rgba(88, 86, 214, 0.7)' },
    Green: { 1: 'rgba(52, 199, 89, 0.7)', 2: 'rgba(48, 209, 88, 0.7)' },
    Yellow: { 1: 'rgba(255, 204, 0, 0.7)', 2: 'rgba(255, 149, 0, 0.7)' },
  };

  return (
    <div ref={boardRef} className="w-full aspect-square bg-neutral-100 rounded-lg overflow-hidden relative shadow-lg border-4 border-black/20 p-2">
        <div className="relative w-full h-full grid grid-cols-15 grid-rows-15 gap-0 z-0">
            <BoardCells />
            {players.map(player => {
                if (!player || player.deactivated) return null;
                const playerDetails = player as Player;
                const hasFireEffect = playerDetails.activeSkin === 'fire_effect';
                const hasCarSkin = playerDetails.activeSkin === 'car_skin';

                return tokens[player.id]?.map((pos, ti) => {
                    const isTurnPlayer = player.id === turnPlayerId;
                    const moveData = highlightedTokens.find(m => m.tokenIndex === ti);
                    const canMove = isHumanTurn && isTurnPlayer && !!moveData;

                    return (
                        <div
                            key={`${player.id}-${ti}`}
                            onClick={() => isHumanTurn && isTurnPlayer && onTokenClick(ti)}
                            style={{
                                ...getTokenPosition(player.id, ti, tokens),
                                backgroundColor: hasCarSkin ? 'transparent' : playerColorCSS[player.color],
                                width: '6.0%', 
                                height: '6.0%',
                            }}
                            className={cn(
                                "token absolute rounded-full flex items-center justify-center text-white font-black text-xs md:text-sm shadow-lg shadow-black/60 transition-all duration-300 ease-in-out border-2 border-white/80 -translate-x-1/2 -translate-y-1/2 z-10",
                                isHumanTurn && isTurnPlayer && 'cursor-pointer',
                                canMove && "ring-4 ring-offset-2 ring-offset-black/50 scale-125 z-20 animate-pulse",
                                canMove && moveData?.isSuggestion ? "ring-yellow-400" : "ring-white",
                                hasCarSkin && "!bg-transparent !border-0"
                            )}
                        >
                            {hasFireEffect && !hasCarSkin && (
                                <div 
                                    className="fire-fx" 
                                    style={{ 
                                        '--fire-color-1': playerColorMap[player.color][1],
                                        '--fire-color-2': playerColorMap[player.color][2]
                                    } as React.CSSProperties}
                                />
                            )}
                            {hasCarSkin ? (
                                <Car 
                                    className="w-full h-full transform-gpu transition-transform group-hover:scale-110 -rotate-90 drop-shadow-lg" 
                                    style={{ color: playerColorCSS[player.color] }}
                                    strokeWidth={1.5}
                                />
                            ) : (
                                <div className="w-[60%] h-[60%] rounded-full bg-white/30 transform-gpu transition-transform group-hover:scale-110"></div>
                            )}
                        </div>
                    )
                })
            })}
        </div>
    </div>
  );
}
