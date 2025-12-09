'use client';

import type { GameState, Player, User } from '@/lib/types';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Crown, Trophy, Swords } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { playerColorCSS } from '@/lib/game-constants';

interface GameOverScreenProps {
  gameState: GameState;
  onLeave: () => void;
}

interface PlayerStats extends Player {
    rank: number;
    score: number;
    captures: number;
    avatar?: string;
}

export default function GameOverScreen({ gameState, onLeave }: GameOverScreenProps) {
    // Sort players by who finished first (winner), then by score.
    const rankedPlayers: PlayerStats[] = gameState.players
        .map(p => ({
            ...p,
            rank: 0, // will be set later
            score: gameState.scores[p.id],
            captures: gameState.captures[p.id],
        }))
        .sort((a, b) => {
            const aIsWinner = gameState.winner?.id === a.id;
            const bIsWinner = gameState.winner?.id === b.id;

            if (aIsWinner) return -1;
            if (bIsWinner) return 1;
            
            // If neither is the winner, sort by score
            return b.score - a.score;
        })
        .map((p, index) => ({ ...p, rank: index + 1 }));

    const winner = rankedPlayers[0];

  return (
    <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center text-center p-4 z-20">
      <Card className="bg-gradient-to-b from-card to-background border-border animate-in fade-in zoom-in-95 w-full max-w-sm">
        <CardHeader>
          <CardTitle className="flex flex-col items-center justify-center gap-2">
            <Crown className="w-12 h-12 text-yellow-400 animate-pulse" />
            <span className="text-3xl font-black" style={{color: playerColorCSS[winner.color]}}>
                {winner.name} Wins!
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {rankedPlayers.map((player) => (
              <div key={player.id} className="flex justify-between items-center p-2 rounded-lg bg-white/5 border-b border-white/5 last:border-b-0">
                <div className="flex items-center gap-3">
                  <span className="font-black text-lg w-6 text-center">{player.rank}</span>
                  <Avatar className="h-10 w-10 rounded-lg" style={{ borderColor: playerColorCSS[player.color], borderWidth: '2px' }}>
                     <AvatarImage src={(player as Player & {avatar?:string})?.avatar || `https://i.pravatar.cc/150?u=${player.uid}`} alt="avatar" />
                    <AvatarFallback className="rounded-lg bg-primary/20">{player.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="font-bold text-white">{player.name}</div>
                    <div className="text-xs text-muted-foreground flex gap-3">
                      <span><Trophy className="w-3 h-3 inline mr-1"/>{player.score}</span>
                      <span><Swords className="w-3 h-3 inline mr-1"/>{player.captures}</span>
                    </div>
                  </div>
                </div>
                <div className="font-black text-accent text-lg" style={{color: playerColorCSS[player.color]}}>
                    #{player.rank}
                </div>
              </div>
            ))}
          </div>
          <Button onClick={onLeave} className="mt-6 w-full text-lg" size="lg">Back to Lobby</Button>
        </CardContent>
      </Card>
    </div>
  );
}