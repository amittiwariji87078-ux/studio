"use client";

import type { User } from '@/lib/types';
import Image from 'next/image';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Coins, Crown } from 'lucide-react';
import { getRank } from '@/lib/rank-constants';
import { cn } from '@/lib/utils';

interface TopBarProps {
  user: User;
  onProfileClick: () => void;
}

export default function TopBar({ user, onProfileClick }: TopBarProps) {
  const hasMembership = user.membership && user.membership.expiresAt > Date.now();
  const rank = getRank(user.stars || 0);

  return (
    <div 
        className="flex items-center gap-2.5 p-2 rounded-2xl bg-gradient-to-b from-white/5 to-white/[.01] mb-3 cursor-pointer hover:bg-white/10 transition-colors"
        onClick={onProfileClick}
    >
      <div className="flex gap-3 items-center">
        <div className="relative">
            <Avatar className="h-12 w-12 rounded-xl border-2 border-white/5">
                <AvatarImage src={user.avatar || `https://i.pravatar.cc/150?u=${user.uid}`} alt="avatar" />
                <AvatarFallback className="bg-primary/20 rounded-xl">{user.name.charAt(0)}</AvatarFallback>
            </Avatar>
            {hasMembership && (
                <div className="absolute -bottom-2 -right-2 bg-yellow-500 rounded-full p-1 border-2 border-card">
                    <Crown className="w-4 h-4 text-white" fill="white" />
                </div>
            )}
        </div>
        <div>
          <div className="font-extrabold flex items-center gap-2">
            <span className={cn(hasMembership ? 'golden-name' : 'text-white')}>{user.name}</span>
            <Image src={rank.logoUrl} alt={rank.name} width={20} height={20} unoptimized />
          </div>
          <div className="text-xs text-muted-foreground">Click to view profile</div>
        </div>
      </div>
      <div className="ml-auto font-extrabold text-accent flex gap-2 items-center bg-black/20 px-3 py-1.5 rounded-lg">
        <Coins className="w-4 h-4 text-yellow-400" />
        <span>{user.score}</span>
      </div>
    </div>
  );
}
