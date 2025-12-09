"use client";

import type { User } from '@/lib/types';
import Image from 'next/image';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader } from './ui/card';
import { Crown, Star } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { getRank } from '@/lib/rank-constants';
import { cn } from '@/lib/utils';

interface LeaderboardScreenProps {
  users: User[];
  onClose: () => void;
  onViewProfile: (user: User) => void;
}

export default function LeaderboardScreen({ users, onClose, onViewProfile }: LeaderboardScreenProps) {
  const rankColors = [
    'text-yellow-400',
    'text-gray-300',
    'text-yellow-600',
  ];

  // Sort users by stars descending
  const sortedUsers = [...users].sort((a, b) => (b.stars || 0) - (a.stars || 0));

  return (
    <Card className="bg-gradient-to-b from-white/5 to-transparent border-white/10 mt-3">
      <CardHeader className="p-4">
        <div className="flex justify-between items-center">
            <h2 className="font-black text-xl text-white flex items-center gap-2"><Crown /> Leaderboard</h2>
            <Button variant="secondary" onClick={onClose}>Close</Button>
        </div>
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <div className="space-y-2 max-h-[70vh] overflow-y-auto pr-1">
          {sortedUsers.map((user, index) => {
            if (!user) return null;
            const rank = getRank(user.stars || 0);
            const hasMembership = user.membership && user.membership.expiresAt > Date.now();
            return (
                <div key={user.uid || index} className="flex justify-between items-center p-2 rounded-lg bg-white/5 border-b border-white/5 last:border-b-0 cursor-pointer hover:bg-white/10" onClick={() => onViewProfile(user)}>
                <div className="flex items-center gap-3">
                    <span className={`font-black text-lg w-6 text-center ${rankColors[index] || 'text-muted-foreground'}`}>{index + 1}</span>
                    <div className="relative">
                        <Avatar className="h-10 w-10 rounded-lg">
                            <AvatarImage src={user.avatar || `https://i.pravatar.cc/150?u=${user.uid}`} alt="avatar" />
                            <AvatarFallback className="rounded-lg bg-primary/20">{user.name?.charAt(0) || '?'}</AvatarFallback>
                        </Avatar>
                        {hasMembership && (
                            <div className="absolute -bottom-1 -right-1 bg-yellow-500 rounded-full p-0.5 border-2 border-card">
                                <Crown className="w-3 h-3 text-white" fill="white" />
                            </div>
                        )}
                        <Image src={rank.logoUrl} alt={rank.name} width={20} height={20} className="absolute -bottom-2 -right-2" unoptimized />
                    </div>
                    <div>
                        <div className={cn("font-bold", hasMembership ? 'golden-name' : 'text-white')}>{user.name || 'Unknown User'}</div>
                        <div className="text-xs text-muted-foreground font-mono">{user.uid}</div>
                    </div>
                </div>
                <div className="flex items-center gap-1 font-bold text-white">
                    <Star className={`w-4 h-4 ${user.stars > 0 ? 'text-yellow-400' : 'text-gray-500'}`} fill="currentColor" />
                    {user.stars || 0}
                </div>
                </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  );
}
