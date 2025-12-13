'use client';

import type { User } from '@/lib/types';
import Image from 'next/image';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { User as UserIcon, Check, Swords, Star, Shield, Gift, Edit, Crown, LogOut, LogIn, UserPlus } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { getRank } from '@/lib/rank-constants';
import { cn } from '@/lib/utils';
import { useUserStore } from '@/hooks/use-user-store';

interface ProfileScreenProps {
  user: User;
  onBack: () => void;
  onEditProfile: () => void;
  onRedeemCode: () => void;
  onLogout: () => void;
  onCreateAccount: () => void;
  onLogin: () => void;
}

const StatCard = ({ icon, label, value }: { icon: React.ReactNode, label: string, value: string | number }) => (
    <div className="flex-1 bg-white/5 p-3 rounded-lg text-center">
        <div className="font-black text-2xl text-white">{value}</div>
        <div className="text-xs text-muted-foreground flex items-center justify-center gap-1 mt-1">
            {icon} {label}
        </div>
    </div>
);

export default function ProfileScreen({ user, onBack, onEditProfile, onRedeemCode, onLogout, onCreateAccount, onLogin }: ProfileScreenProps) {
  const { currentUser } = useUserStore();
  const isOwnProfile = currentUser?.uid === user.uid;
  const isGuest = !currentUser || currentUser.isGuest;
  const hasMembership = user.membership && user.membership.expiresAt > Date.now();
  const rank = getRank(user.stars || 0);

  return (
    <div className={cn('app max-w-xs mx-auto min-h-dvh', 'p-3')}>
        <div className={cn("rounded-lg", hasMembership && "golden-bg")}>
            <Card className={cn(
                "bg-gradient-to-b from-white/5 to-transparent border-white/10 mt-3",
                hasMembership && "bg-transparent border-yellow-400/50"
            )}>
                <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                        <div className="flex gap-4 items-center">
                            <div className="relative">
                                <Avatar className="h-16 w-16 rounded-xl border-2 border-white/5">
                                    <AvatarImage src={user.avatar || `https://i.pravatar.cc/150?u=${user.uid}`} alt="profile avatar" />
                                    <AvatarFallback className="rounded-xl bg-primary/20">{user?.name?.charAt(0) || '?'}</AvatarFallback>
                                </Avatar>
                                {hasMembership && (
                                <div className="absolute -bottom-2 -right-2 bg-yellow-500 rounded-full p-1 border-2 border-card">
                                        <Crown className="w-4 h-4 text-white" fill="white" />
                                    </div>
                                )}
                            </div>
                            <div className="flex flex-col justify-center">
                                <h2 className={cn("font-black text-xl", hasMembership ? "golden-name" : "text-white")}>{user?.name}</h2>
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
                            <span className="text-2xl font-black text-white">{user?.stars || 0}</span>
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

                    {isOwnProfile && (
                        <div className="grid grid-cols-1 gap-3 mt-4">
                            {!isGuest && <Button variant="outline" onClick={onEditProfile}><Edit className="w-4 h-4 mr-2" /> Edit Profile</Button>}
                            {!isGuest && <Button variant="outline" onClick={onRedeemCode}><Gift className="w-4 h-4 mr-2" /> Redeem Code</Button>}
                            {isGuest ? (
                                <>
                                    <Button onClick={onCreateAccount}><UserPlus className="w-4 h-4 mr-2" /> Create Account</Button>
                                    <Button variant="secondary" onClick={onLogin}><LogIn className="w-4 h-4 mr-2" /> Login</Button>
                                </>
                            ) : (
                                <Button variant="destructive" onClick={onLogout}><LogOut className="w-4 h-4 mr-2" /> Logout</Button>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    </div>
  );
}
