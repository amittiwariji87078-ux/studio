"use client";

import type { User, Rank } from '@/lib/types';
import Image from 'next/image';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { User as UserIcon, Check, Swords, Star, Shield, Gift, Edit, Crown } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { getRank, RANKS } from '@/lib/rank-constants';
import { cn } from '@/lib/utils';

interface ProfileScreenProps {
  user: User;
  allUsers: Record<string, User>;
  onBack: () => void;
  onRedeemClick: () => void;
  onEditProfileClick: () => void;
}

const StatCard = ({ icon, label, value }: { icon: React.ReactNode, label: string, value: string | number }) => (
    <div className="flex-1 bg-white/5 p-3 rounded-lg text-center">
        <div className="font-black text-2xl text-white">{value}</div>
        <div className="text-xs text-muted-foreground flex items-center justify-center gap-1 mt-1">
            {icon} {label}
        </div>
    </div>
);

export default function ProfileScreen({ user, allUsers, onBack, onRedeemClick, onEditProfileClick }: ProfileScreenProps) {
  const hasMembership = user.membership && user.membership.expiresAt > Date.now();
  const rank = getRank(user.stars || 0);

  return (
    <Card className={cn(
        "bg-gradient-to-b from-white/5 to-transparent border-white/10 mt-3",
        hasMembership && "bg-gradient-to-br from-yellow-800/50 via-yellow-600/20 to-yellow-800/50 border-yellow-400/50"
    )}>
        <CardContent className="p-4">
            <div className="flex justify-between items-center">
                <div className="flex gap-4 items-center">
                     <div className="relative">
                        <Avatar className="h-16 w-16 rounded-xl border-2 border-white/5">
                            <AvatarImage src={user.avatar || `https://i.pravatar.cc/150?u=${user.uid}`} alt="profile avatar" />
                            <AvatarFallback className="rounded-xl bg-primary/20">{user?.name?.charAt(0) || '?'}</AvatarFallback>
                        </Avatar>
                        {hasMembership && (
                            <div className="absolute -bottom-2 -right-2 bg-yellow-500 rounded-full p-1 border-2 border-card">
                                <Crown className="w-4 h-4 text-white" />
                            </div>
                        )}
                    </div>
                    <div>
                        <h2 className="font-black text-xl text-white">{user?.name}</h2>
                        <p className="text-xs text-muted-foreground font-mono">UID: {user?.uid}</p>
                    </div>
                </div>
                <div>
                    <Button variant="secondary" onClick={onBack}>Back</Button>
                </div>
            </div>
            
            <div className="flex items-center justify-center my-4 bg-white/5 p-2 rounded-lg gap-6">
                 <div className="flex flex-col items-center justify-center">
                    <Image src={rank.logoUrl} alt={rank.name} width={40} height={40} unoptimized />
                    <span className="text-xs font-bold text-white mt-1">{rank.name}</span>
                </div>
                <div className="flex items-center gap-2">
                    <Star className="w-6 h-6 text-yellow-400" fill="currentColor"/>
                    <span className="text-2xl font-black text-white">{user?.stars || 0} Stars</span>
                </div>
                <div className="flex items-center gap-2">
                    <Shield className="w-6 h-6 text-blue-400" fill="currentColor"/>
                    <span className="text-2xl font-black text-white">{user?.protectionStars || 0}</span>
                </div>
            </div>

            <div className="flex gap-3 mt-4">
                <StatCard icon={<UserIcon className="w-3 h-3"/>} label="Games" value={user?.games || 0} />
                <StatCard icon={<Check className="w-3 h-3"/>} label="Wins" value={user?.wins || 0} />
                <StatCard icon={<Swords className="w-3 h-3"/>} label="Captures" value={user?.captures || 0} />
            </div>

            <div className="grid grid-cols-2 gap-2 mt-4">
                 <Button onClick={onRedeemClick} className="w-full font-bold" variant="outline">
                    <Gift className="mr-2 h-4 w-4" /> Redeem Code
                </Button>
                <Button onClick={onEditProfileClick} className="w-full font-bold" variant="outline">
                    <Edit className="mr-2 h-4 w-4" /> Edit Profile
                </Button>
            </div>

            <div className="mt-4">
                <h3 className="font-bold text-white mb-2">Rank Tiers</h3>
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                    {RANKS.map((r, index) => (
                        <div key={r.name} className="flex items-center justify-between p-2 rounded-lg bg-white/5">
                            <div className="flex items-center gap-3">
                                <Image src={r.logoUrl} alt={r.name} width={24} height={24} unoptimized />
                                <span className="font-bold text-white">{r.name}</span>
                            </div>
                            <div className="text-sm text-yellow-400 font-bold flex items-center gap-1">
                                <Star className="w-4 h-4"/> {r.minStars}
                                {RANKS[index + 1] ? ` - ${RANKS[index+1].minStars - 1}` : '+'}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </CardContent>
    </Card>
  );
}
