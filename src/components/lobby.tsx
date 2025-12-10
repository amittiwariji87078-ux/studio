"use client";

import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Mail, ShoppingCart, Trophy, Star, Users, Briefcase, Box, TrendingUp, Gem } from 'lucide-react';
import OnlineFriends from './online-friends';
import { cn } from '@/lib/utils';

interface LobbyProps {
  onShowLeaderboard: () => void;
  onAddFriendClick: () => void;
  onMailClick: () => void;
  onShopClick: () => void;
  onOnlineFriendsClick: () => void;
  onRankClick: () => void;
  onCollectionClick: () => void;
  onSpinClick: () => void;
  onTradingClick: () => void;
  onMembershipClick: () => void;
  unreadMailCount: number;
}

const LobbyMenuButton = ({ children, className, ...props }: React.ComponentProps<typeof Button>) => (
    <Button 
        variant="secondary"
        className={cn("w-full justify-start text-left font-bold text-sm bg-white/5 hover:bg-white/10 border border-white/10 relative", className)}
        {...props}
    >
        {children}
    </Button>
);

export default function Lobby({ onShowLeaderboard, onAddFriendClick, onMailClick, onShopClick, onOnlineFriendsClick, onRankClick, onCollectionClick, onSpinClick, onTradingClick, onMembershipClick, unreadMailCount }: LobbyProps) {

    return (
        <div className="flex flex-col">
          <div className="grid grid-cols-1 gap-2">
              <div className="w-full space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                     <Button onClick={onAddFriendClick} className="font-bold text-xs h-16 flex-col gap-1 bg-white/5 hover:bg-white/10 border border-white/10"><Users />Friends</Button>
                     <Button onClick={onShopClick} className="font-bold text-xs h-16 flex-col gap-1 bg-white/5 hover:bg-white/10 border border-white/10"><ShoppingCart />Shop</Button>
                     <Button onClick={onShowLeaderboard} className="font-bold text-xs h-16 flex-col gap-1 bg-white/5 hover:bg-white/10 border border-white/10"><Trophy />Leaderboard</Button>
                     <Button onClick={onTradingClick} className="font-bold text-xs h-16 flex-col gap-1 bg-green-500/10 border-green-500/20 hover:bg-green-500/20"><TrendingUp className="text-green-400"/> Trading</Button>
                     <Button onClick={onRankClick} className="font-bold text-xs h-16 flex-col gap-1 bg-white/5 hover:bg-white/10 border border-white/10"><Star />Rank</Button>
                     <Button onClick={onCollectionClick} className="font-bold text-xs h-16 flex-col gap-1 bg-white/5 hover:bg-white/10 border border-white/10"><Briefcase />Collection</Button>
                  </div>
                   <LobbyMenuButton onClick={onSpinClick} className="bg-yellow-500/10 border-yellow-500/20 hover:bg-yellow-500/20"><Box className="mr-2 text-yellow-400"/> Mystery Box</LobbyMenuButton>
                  <div className="grid grid-cols-2 gap-2">
                     <LobbyMenuButton onClick={onMailClick}>
                        <Mail className="mr-2" /> Mail
                        {unreadMailCount > 0 && <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center animate-pulse">{unreadMailCount}</span>}
                    </LobbyMenuButton>
                     <LobbyMenuButton onClick={onMembershipClick}>
                        <Gem className="mr-2" /> Membership
                    </LobbyMenuButton>
                  </div>
              </div>
          </div>
        </div>
    );
}
