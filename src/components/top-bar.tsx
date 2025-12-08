"use client";

import type { User } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Coins, Check } from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';

interface TopBarProps {
  user: User;
  onProfileClick: () => void;
}

export default function TopBar({ user, onProfileClick }: TopBarProps) {
  const avatarImg = PlaceHolderImages.find(p => p.id === 'avatar');
  const hasMembership = user.membership && user.membership.expiresAt > Date.now();

  return (
    <div 
        className="flex items-center gap-2.5 p-2 rounded-2xl bg-gradient-to-b from-white/5 to-white/[.01] mb-3 cursor-pointer hover:bg-white/10 transition-colors"
        onClick={onProfileClick}
    >
      <div className="flex gap-3 items-center">
        <div className="relative">
            <Avatar className="h-12 w-12 rounded-xl border-2 border-white/5">
                {avatarImg && <AvatarImage src={avatarImg.imageUrl} alt="avatar" data-ai-hint={avatarImg.imageHint}/>}
                <AvatarFallback className="bg-primary/20 rounded-xl">{user.name.charAt(0)}</AvatarFallback>
            </Avatar>
            {hasMembership && (
                <div className="absolute -bottom-1 -right-1 bg-blue-500 rounded-full p-0.5 border-2 border-card">
                    <Check className="w-3 h-3 text-white" />
                </div>
            )}
        </div>
        <div>
          <div className="font-extrabold text-white">{user.name}</div>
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
