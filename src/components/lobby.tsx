"use client";

import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Users, Bot, Gamepad, Crown, UserPlus, Mail, ShoppingCart, BarChart, Trophy, Star } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LobbyProps {
  onStartGame: (mode: 'computer' | 'pass-n-play') => void;
  onShowProfile: () => void;
  onShowLeaderboard: () => void;
  onShowCreateAccount: () => void;
}

const LobbyMenuButton = ({ children, ...props }: React.ComponentProps<typeof Button>) => (
    <Button 
        variant="secondary"
        className="w-full justify-start text-left font-bold text-sm bg-white/5 hover:bg-white/10 border border-white/10"
        {...props}
    >
        {children}
    </Button>
);

const GameModeButton = ({ children, className, ...props }: React.ComponentProps<typeof Button>) => (
    <Button
        className={cn("h-auto w-full text-center font-black text-lg text-accent-foreground bg-gradient-to-b from-accent to-yellow-600 shadow-lg shadow-black/40 hover:from-yellow-500 hover:to-yellow-700 transition-all duration-300 py-4", className)}
        {...props}
    >
        {children}
    </Button>
);

export default function Lobby({ onStartGame, onShowProfile, onShowLeaderboard, onShowCreateAccount }: LobbyProps) {
    const bannerImg = PlaceHolderImages.find(p => p.id === 'banner');

    return (
        <div className="flex flex-col h-[calc(100vh-100px)]">
          <div className="grid grid-cols-[1fr_auto] gap-4">
              <div className="w-48 space-y-2">
                  <LobbyMenuButton onClick={onShowProfile}><UserPlus className="mr-2" /> Add Friend</LobbyMenuButton>
                  <LobbyMenuButton disabled><ShoppingCart className="mr-2" /> Shop</LobbyMenuButton>
                  <LobbyMenuButton onClick={onShowLeaderboard}><Trophy className="mr-2" /> Leaderboard</LobbyMenuButton>
                  <LobbyMenuButton disabled><Mail className="mr-2" /> Mail</LobbyMenuButton>
                  <LobbyMenuButton disabled><Star className="mr-2" /> Rank</LobbyMenuButton>
              </div>

              <div className="flex flex-col items-center justify-center space-y-2">
                  <Card className="bg-white/5 border-white/10 p-2">
                      <div className="text-white text-center font-bold">Online Players</div>
                      <div className="text-accent text-3xl font-black text-center">12</div>
                  </Card>
              </div>
          </div>
          <div className="mt-auto grid grid-cols-2 gap-4">
              <GameModeButton onClick={() => onStartGame('computer')}>
                  <Bot className="mr-2" />
                  RANK LUDO MATCH
              </GameModeButton>
              <GameModeButton onClick={() => onStartGame('pass-n-play')}>
                  <Gamepad className="mr-2"/>
                  PASS LUDO PLAY
              </GameModeButton>
          </div>
        </div>
    );
}
