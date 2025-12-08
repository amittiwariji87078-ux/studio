"use client";

import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Mail, ShoppingCart, Trophy, Star, Users } from 'lucide-react';
import OnlineFriends from './online-friends';

interface LobbyProps {
  onShowLeaderboard: () => void;
  onAddFriendClick: () => void;
  onMailClick: () => void;
  onRankClick: () => void;
  onShopClick: () => void;
  onOnlineFriendsClick: () => void;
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

export default function Lobby({ onShowLeaderboard, onAddFriendClick, onMailClick, onRankClick, onOnlineFriendsClick, onShopClick }: LobbyProps) {
    const bannerImg = PlaceHolderImages.find(p => p.id === 'banner');

    return (
        <div className="flex flex-col">
          <div className="grid grid-cols-[1fr_auto] gap-4">
              <div className="w-48 space-y-2">
                  <LobbyMenuButton onClick={onAddFriendClick}><Users className="mr-2" /> Add Friend</LobbyMenuButton>
                  <LobbyMenuButton onClick={onShopClick}><ShoppingCart className="mr-2" /> Shop</LobbyMenuButton>
                  <LobbyMenuButton onClick={onShowLeaderboard}><Trophy className="mr-2" /> Leaderboard</LobbyMenuButton>
                  <LobbyMenuButton onClick={onMailClick}><Mail className="mr-2" /> Mail</LobbyMenuButton>
                  <LobbyMenuButton onClick={onRankClick}><Star className="mr-2" /> Rank</LobbyMenuButton>
              </div>

              <OnlineFriends onOnlineFriendsClick={onOnlineFriendsClick} />
          </div>
        </div>
    );
}
