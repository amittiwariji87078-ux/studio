'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Input } from "@/components/ui/input";
import { Label } from './ui/label';
import type { User, Gift, SpinWheelItem, CollectionItem } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Check, Mail, ServerCrash, UserPlus, Star, Trophy, Shield, ShoppingCart, Gift as GiftIcon, Clock, Gem, PlayCircle, Edit, Car, Sparkles, LogOut, Send, Crown, Dices, Zap, ShieldCheck, Briefcase, Coins, Box, BadgePercent, X, LogIn } from 'lucide-react';
import { useUserStore } from '@/hooks/use-user-store';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { formatDistanceToNowStrict } from 'date-fns';
import { cn } from '@/lib/utils';
import { RANKS, getRank, getNextSeasonReset, SEASON_DURATION } from '@/lib/rank-constants';
import { useToast } from '@/hooks/use-toast';
import { Checkbox } from './ui/checkbox';


const availableAvatars = [
    'https://i.pravatar.cc/150?u=a',
    'https://i.pravatar.cc/150?u=b',
    'https://i.pravatar.cc/150?u=c',
    'https://i.pravatar.cc/150?u=d',
    'https://i.pravatar.cc/150?u=e',
    'https://i.pravatar.cc/150?u=f',
];

interface CreateAccountModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreate: (name: string, uid: string, pass: string) => void;
}

export function CreateAccountModal({ isOpen, onClose, onCreate }: CreateAccountModalProps) {
    const [name, setName] = useState('');
    const [password, setPassword] = useState('');
    const [selectedUID, setSelectedUID] = useState<string | null>(null);
    const [availableUIDs, setAvailableUIDs] = useState<string[]>([]);
    
    useEffect(() => {
        if (isOpen) {
            // Generate 4 random UIDs
            const uids = Array.from({ length: 4 }, () => 
                `U${Math.floor(10000000 + Math.random() * 90000000)}`
            );
            setAvailableUIDs(uids);
            setSelectedUID(uids[0]);
            setName('');
            setPassword('');
        }
    }, [isOpen]);

    const handleCreate = () => {
        if (name.trim() && selectedUID && password.trim()) {
            onCreate(name.trim(), selectedUID, password.trim());
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md bg-card border-border">
                <DialogHeader>
                    <DialogTitle>Create Your Account</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">Enter Your Name</Label>
                        <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your Name" />
                    </div>
                    <div className="space-y-2">
                         <Label>Choose Your UID</Label>
                         <div className="grid grid-cols-2 gap-2">
                            {availableUIDs.map(uid => (
                                <Button 
                                    key={uid} 
                                    variant={selectedUID === uid ? 'default' : 'outline'}
                                    onClick={() => setSelectedUID(uid)}
                                >
                                    {uid}
                                </Button>
                            ))}
                         </div>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="password">Create a Password</Label>
                        <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button onClick={handleCreate}>Create Account</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

interface LoginModalProps {
    isOpen: boolean;
    onClose: () => void;
    onLogin: (uid: string, pass: string) => void;
}

export function LoginModal({ isOpen, onClose, onLogin }: LoginModalProps) {
    const [uid, setUid] = useState('');
    const [password, setPassword] = useState('');

    const handleLogin = () => {
        if (uid.trim() && password.trim()) {
            onLogin(uid.trim(), password.trim());
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md bg-card border-border">
                <DialogHeader>
                    <DialogTitle>Login to Your Account</DialogTitle>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                        <Label htmlFor="login-uid">Your UID</Label>
                        <Input id="login-uid" value={uid} onChange={(e) => setUid(e.target.value)} placeholder="Enter UID" />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="login-password">Password</Label>
                        <Input id="login-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter Password" />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button onClick={handleLogin}>Login</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

interface EditProfileModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (name: string, avatar: string) => void;
    currentUser: User | null;
}

export function EditProfileModal({ isOpen, onClose, onSave, currentUser }: EditProfileModalProps) {
    const [name, setName] = useState(currentUser?.name || '');
    const [selectedAvatar, setSelectedAvatar] = useState(currentUser?.avatar || availableAvatars[0]);

    useEffect(() => {
        if (currentUser) {
            setName(currentUser.name);
            setSelectedAvatar(currentUser.avatar || `https://i.pravatar.cc/150?u=${currentUser.uid}`);
        }
    }, [currentUser, isOpen]);

    const handleSave = () => {
        if (name.trim()) {
            onSave(name.trim(), selectedAvatar);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px] bg-card border-border">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Edit /> Edit Profile</DialogTitle>
                    <DialogDescription>
                        Change your name and avatar.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-6 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="name" className="text-right">Name</Label>
                        <Input
                            id="name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="col-span-3 bg-black/20 border-white/10"
                            placeholder="Your Name"
                        />
                    </div>
                    <div>
                        <Label className="text-center block mb-2">Choose Avatar</Label>
                        <div className="flex flex-wrap gap-2 justify-center">
                            {availableAvatars.map(avatarUrl => (
                                <Avatar 
                                    key={avatarUrl} 
                                    className={cn("h-16 w-16 rounded-xl cursor-pointer ring-2 ring-transparent hover:ring-primary", selectedAvatar === avatarUrl && "ring-primary")}
                                    onClick={() => setSelectedAvatar(avatarUrl)}
                                >
                                    <AvatarImage src={avatarUrl} />
                                    <AvatarFallback>AV</AvatarFallback>
                                </Avatar>
                            ))}
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit" onClick={handleSave} className="bg-accent text-accent-foreground font-bold">Save Changes</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}



interface AddFriendModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAdd: (uid: string) => void;
}

export function AddFriendModal({ isOpen, onClose, onAdd }: AddFriendModalProps) {
    const [friendUID, setFriendUID] = useState('');

    const handleAdd = () => {
        if(friendUID.trim()) {
            onAdd(friendUID.trim());
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px] bg-card border-border">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><UserPlus /> Add a Friend</DialogTitle>
                    <DialogDescription>
                        Enter your friend's UID to add them to your friends list.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="friendUID" className="text-right">Friend UID</Label>
                        <Input
                            id="friendUID"
                            placeholder="UXXXXXXXX or BOTXX"
                            value={friendUID}
                            onChange={(e) => setFriendUID(e.target.value.toUpperCase())}
                            className="col-span-3 bg-black/20 border-white/10"
                        />
                    </div>
                </div>
                <DialogFooter>
                     <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit" onClick={handleAdd} className="bg-accent text-accent-foreground font-bold">Add Friend</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

interface FriendsListModalProps {
    isOpen: boolean;
    onClose: () => void;
    onInvite: (user: User) => void;
    onViewProfile: (uid: string) => void;
    onAddFriend: (uid: string) => void;
}

export function FriendsListModal({ isOpen, onClose, onInvite, onViewProfile, onAddFriend }: FriendsListModalProps) {
    const { users, currentUser } = useUserStore();
    
    const friends = currentUser?.friends.map(fid => users[fid]).filter(Boolean) || [];
    const sentRequests = currentUser?.sentRequests?.map(uid => users[uid]).filter(Boolean) || [];
    
    // Mock online status
    const getOnlineStatus = (uid: string) => parseInt(uid.replace(/\D/g,''), 10) % 2 === 0;

    const allOnlineUsers = Object.values(users).filter(u => getOnlineStatus(u.uid) && u.uid !== currentUser?.uid);
    const realPlayers = allOnlineUsers.filter(u => !u.isBot);
    const botPlayers = allOnlineUsers.filter(u => u.isBot);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md bg-card border-border">
                <DialogHeader>
                    <DialogTitle>Invite Friend</DialogTitle>
                </DialogHeader>
                 <Tabs defaultValue="friends" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="friends">Friends</TabsTrigger>
                        <TabsTrigger value="open-world">Open World</TabsTrigger>
                    </TabsList>
                    <TabsContent value="friends">
                        <div className="mt-4 max-h-[50vh] overflow-y-auto pr-2 space-y-2">
                            {friends.length > 0 ? friends.map(friend => (
                                <div key={friend.uid} className="flex items-center justify-between p-2 rounded-lg bg-white/5">
                                    <div className="flex items-center gap-3 cursor-pointer" onClick={() => onViewProfile(friend.uid)}>
                                        <Avatar className="h-10 w-10 rounded-lg">
                                            <AvatarImage src={friend.avatar || `https://i.pravatar.cc/150?u=${friend.uid}`} alt={friend.name} />
                                            <AvatarFallback>{friend.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="font-bold text-white">{friend.name}</p>
                                            <div className="flex items-center gap-1 text-xs">
                                                <span className={`w-2 h-2 rounded-full ${getOnlineStatus(friend.uid) ? 'bg-green-500' : 'bg-gray-500'}`}></span>
                                                <span className="text-muted-foreground">{getOnlineStatus(friend.uid) ? 'Online' : 'Offline'}</span>
                                            </div>
                                        </div>
                                    </div>
                                    <Button size="sm" disabled={!getOnlineStatus(friend.uid)} onClick={() => onInvite(friend)}>Invite</Button>
                                </div>
                            )) : (
                                <p className="text-muted-foreground text-center py-8">You haven't added any friends yet.</p>
                            )}
                        </div>
                    </TabsContent>
                    <TabsContent value="open-world">
                         <div className="mt-4 max-h-[50vh] overflow-y-auto pr-2 space-y-2">
                            {[...realPlayers, ...botPlayers].map(user => (
                                 <div key={user.uid} className="flex items-center justify-between p-2 rounded-lg bg-white/5">
                                    <div className="flex items-center gap-3 cursor-pointer" onClick={() => onViewProfile(user.uid)}>
                                        <Avatar className="h-10 w-10 rounded-lg">
                                            <AvatarImage src={user.avatar || `https://i.pravatar.cc/150?u=${user.uid}`} alt={user.name} />
                                            <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="font-bold text-white">{user.name}</p>
                                            <div className="flex items-center gap-1 text-xs">
                                                 <span className={`w-2 h-2 rounded-full ${getOnlineStatus(user.uid) ? 'bg-green-500' : 'bg-gray-500'}`}></span>
                                                <span className="text-muted-foreground">{getOnlineStatus(user.uid) ? 'Online' : 'Offline'}</span>
                                            </div>
                                        </div>
                                    </div>
                                    {!currentUser?.friends.includes(user.uid) && !currentUser?.sentRequests?.includes(user.uid) && (
                                        <Button variant="ghost" size="icon" onClick={() => onAddFriend(user.uid)}>
                                            <UserPlus className="w-5 h-5 text-green-400" />
                                        </Button>
                                    )}
                                     {currentUser?.sentRequests?.includes(user.uid) && (
                                        <div className="text-xs text-yellow-400 flex items-center gap-1"><Clock className="w-3 h-3"/>Pending</div>
                                     )}
                                </div>
                            ))}
                        </div>
                    </TabsContent>
                </Tabs>
                <DialogFooter className="mt-4">
                    <Button variant="outline" onClick={onClose}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

const Countdown = ({ to, onEnd, isShort }: { to: number; onEnd?: () => void, isShort?: boolean }) => {
    const calculateTimeLeft = () => {
        const difference = to - Date.now();
        let timeLeft = {
            days: 0,
            hours: 0,
            minutes: 0,
            seconds: 0,
        };

        if (difference > 0) {
            timeLeft = {
                days: Math.floor(difference / (1000 * 60 * 60 * 24)),
                hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
                minutes: Math.floor((difference / 1000 / 60) % 60),
                seconds: Math.floor((difference / 1000) % 60),
            };
        }

        return timeLeft;
    };

    const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

    useEffect(() => {
        const timer = setTimeout(() => {
            const newTimeLeft = calculateTimeLeft();
            setTimeLeft(newTimeLeft);
            if (newTimeLeft.days === 0 && newTimeLeft.hours === 0 && newTimeLeft.minutes === 0 && newTimeLeft.seconds === 0) {
                if (onEnd) onEnd();
            }
        }, 1000);

        return () => clearTimeout(timer);
    });

    const timerComponents: string[] = [];
    if (timeLeft.days > 0) timerComponents.push(`${timeLeft.days}d`);
    if (timeLeft.hours > 0) timerComponents.push(`${timeLeft.hours}h`);
    if (timeLeft.minutes > 0) timerComponents.push(`${timeLeft.minutes}m`);
    timerComponents.push(`${timeLeft.seconds}s`);
    
    const shortTimer = `${timeLeft.days}d ${timeLeft.hours}h ${timeLeft.minutes}m ${timeLeft.seconds}s`;

    if (timeLeft.days === 0 && timeLeft.hours === 0 && timeLeft.minutes === 0 && timeLeft.seconds === 0) {
        return <span className="text-xs font-semibold text-red-400">Expired</span>;
    }

    return (
        <span className="text-xs font-semibold text-white">
            {isShort ? shortTimer : timerComponents.join(' ') + ' left'}
        </span>
    );
};


interface MailboxModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onClaim: (type: 'coins' | 'stars') => void;
  onClaimGift: (giftId: string) => void;
}

export function MailboxModal({ isOpen, onClose, currentUser, onClaim, onClaimGift }: MailboxModalProps) {
    if (!currentUser) return null;
    const hasMembership = currentUser?.membership && currentUser.membership.expiresAt > Date.now();
    const canClaimCoins = !currentUser?.lastCoinClaim || Date.now() - currentUser.lastCoinClaim > 24 * 60 * 60 * 1000;
    const canClaimStars = !currentUser?.lastStarClaim || Date.now() - currentUser.lastStarClaim > 24 * 60 * 60 * 1000;
    
    const unreadGifts = currentUser?.mail.gifts.filter(g => !g.claimed) || [];
    
    const getTimeToNextClaim = (lastClaim: number | undefined) => {
        if (!lastClaim) return 0;
        const nextClaimTime = lastClaim + (24 * 60 * 60 * 1000);
        return Math.max(0, nextClaimTime - Date.now());
    };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Mail/> Mailbox</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="daily" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="daily">Daily</TabsTrigger>
                <TabsTrigger value="gifts">Gifts</TabsTrigger>
                <TabsTrigger value="requests">Requests</TabsTrigger>
            </TabsList>
            <TabsContent value="daily">
                {hasMembership ? (
                     <div className="mt-4 max-h-[60vh] overflow-y-auto pr-2 space-y-2">
                        <div className="flex items-center justify-between p-2 rounded-lg bg-white/5">
                          <div>
                            <p className="font-bold text-white">1000 Coins</p>
                            <p className="text-xs text-muted-foreground">Your daily membership reward.</p>
                          </div>
                          {canClaimCoins ? (
                             <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => onClaim('coins')}><Check className="w-4 h-4 mr-1"/> Claim</Button>
                          ) : (
                              <div className="text-xs text-yellow-400">
                                <Countdown to={currentUser!.lastCoinClaim! + 24*60*60*1000} />
                              </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between p-2 rounded-lg bg-white/5">
                          <div>
                            <p className="font-bold text-white">5 Protection Stars</p>
                            <p className="text-xs text-muted-foreground">Your daily membership reward.</p>
                          </div>
                          {canClaimStars ? (
                            <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => onClaim('stars')}><Check className="w-4 h-4 mr-1"/> Claim</Button>
                          ) : (
                              <div className="text-xs text-yellow-400">
                                <Countdown to={currentUser!.lastStarClaim! + 24*60*60*1000} />
                              </div>
                          )}
                        </div>
                    </div>
                ) : (
                     <div className="text-center py-8 text-muted-foreground flex flex-col items-center gap-2">
                        <GiftIcon className="w-8 h-8"/>
                        <p>No daily rewards available.</p>
                        <p className="text-xs">Purchase a membership to receive daily gifts!</p>
                    </div>
                )}
            </TabsContent>
            <TabsContent value="gifts">
                 <div className="mt-4 max-h-[60vh] overflow-y-auto pr-2 space-y-2">
                    {unreadGifts.length > 0 ? unreadGifts.map(gift => (
                        <div key={gift.id} className="flex items-center justify-between p-2 rounded-lg bg-white/5">
                            <div>
                                <p className="font-bold text-white">{gift.name}</p>
                                <p className="text-xs text-muted-foreground">From: {gift.from}</p>
                            </div>
                            <Button size="sm" className="bg-green-600 hover:bg-green-700" onClick={() => onClaimGift(gift.id)}>
                                <Check className="w-4 h-4 mr-1"/> Claim
                            </Button>
                        </div>
                    )) : (
                        <div className="text-center py-8 text-muted-foreground flex flex-col items-center gap-2">
                            <GiftIcon className="w-8 h-8"/>
                            <p>Your gift box is empty.</p>
                        </div>
                    )}
                </div>
            </TabsContent>
            <TabsContent value="requests">
                <div className="text-center py-8 text-muted-foreground flex flex-col items-center gap-2">
                  <ServerCrash className="w-8 h-8"/>
                  <p>No new friend requests.</p>
                </div>
            </TabsContent>
        </Tabs>
         <DialogFooter className="mt-4">
            <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface RankModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
}

export function RankModal({ isOpen, onClose, currentUser }: RankModalProps) {
    if (!currentUser) return null;

    const currentRank = getRank(currentUser.stars);
    const nextRankIndex = RANKS.findIndex(r => r.minStars > currentUser.stars);
    const nextRank = nextRankIndex !== -1 ? RANKS[nextRankIndex] : null;
    const starsForNextRank = nextRank ? nextRank.minStars - currentUser.stars : 0;
    const nextReset = getNextSeasonReset();

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md bg-card border-border">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Trophy/> Rank System</DialogTitle>
                    <DialogDescription>
                        Climb the ranks by winning matches and earning stars!
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                    <div className="text-center mb-4 p-3 rounded-lg bg-white/5">
                        <h3 className="font-bold text-white">Your Rank: {currentRank.name}</h3>
                        {nextRank ? (
                            <p className="text-xs text-muted-foreground">
                                You need <span className="font-bold text-yellow-400">{starsForNextRank} more stars</span> to reach {nextRank.name}.
                            </p>
                        ) : (
                            <p className="text-xs text-yellow-400 font-bold">You are at the highest rank!</p>
                        )}
                         <div className="mt-2 text-xs text-cyan-300 font-bold">
                            Season ends in: <Countdown to={nextReset} isShort={true} />
                        </div>
                    </div>
                     <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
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
                <DialogFooter>
                    <Button onClick={onClose}>Got it!</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}


interface ShopModalProps {
    isOpen: boolean;
    onClose: () => void;
    onPurchase: (item: string, price?: number | null) => void;
    currentUser: User | null;
}

export function ShopModal({ isOpen, onClose, onPurchase, currentUser }: ShopModalProps) {
    if (!currentUser) return null;
    
    const { toast } = useToast();
    const { updateUser } = useUserStore();
    const hasItem = (item: string) => !!currentUser.inventory?.includes(item);
    
    const handleSkinPurchase = (itemName: string, cost: number) => {
        if ((currentUser.score || 0) < cost) {
            toast({ variant: 'destructive', title: 'Not enough coins!', description: `You need at least ${cost} coins to buy this item.` });
            return;
        }

        const newInventory = [...(currentUser.inventory || []), itemName];
        updateUser(currentUser.uid, {
            score: currentUser.score - cost,
            inventory: newInventory,
            activeSkin: itemName, // Auto-equip on purchase
        });

        toast({ title: 'Purchase Successful!', description: `You bought and equipped the ${itemName.replace(/_/g, ' ')}.` });
    };

    const AdForCoins = () => {
        const now = Date.now();
        const lastClaim = currentUser.lastAdCoinClaim || 0;
        const cooldown = 5 * 60 * 1000; // 5 minutes
        const canClaim = now - lastClaim > cooldown;
        const [dummy, setDummy] = useState(0);

        useEffect(() => {
            if (!canClaim) {
                const interval = setInterval(() => {
                    if (Date.now() - lastClaim > cooldown) {
                        setDummy(d => d + 1);
                        clearInterval(interval);
                    } else {
                        setDummy(d => d + 1);
                    }
                }, 1000);
                return () => clearInterval(interval);
            }
        }, [canClaim, lastClaim]);

        return (
             <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                <div className="flex items-center gap-3">
                     <PlayCircle className="w-8 h-8 text-green-400" />
                     <div>
                        <p className="font-bold text-white">Watch Ad</p>
                        <p className="text-xs text-muted-foreground">+100 Coins</p>
                     </div>
                </div>
                <Button onClick={() => onPurchase('ad_for_coins')} disabled={!canClaim} className="font-bold">
                    {canClaim ? 'Watch Ad' : <Countdown to={lastClaim + cooldown} />}
                </Button>
            </div>
        )

    }

    const ShopItem = ({ icon, name, description, cost, itemName, isEquipped, isLifeline, isOwned }: { icon: React.ReactNode, name: string, description: string, cost: number, itemName: string, isEquipped?: boolean, isLifeline?: boolean, isOwned?: boolean }) => (
        <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
            <div className="flex items-center gap-3">
                 {icon}
                 <div>
                    <p className="font-bold text-white">{name}</p>
                    <p className="text-xs text-muted-foreground">{description}</p>
                 </div>
            </div>
            {isOwned && !isLifeline ? (
                 <Button 
                    onClick={() => onPurchase(itemName)}
                    className="font-bold"
                    variant={isEquipped ? 'secondary' : 'default'}
                    disabled={isEquipped}
                >
                    {isEquipped ? 'Equipped' : 'Equip'}
                </Button>
            ) : (
                <Button 
                    onClick={() => isLifeline ? onPurchase(itemName) : handleSkinPurchase(itemName, cost)}
                    disabled={(currentUser.score || 0) < cost}
                    className="font-bold"
                >
                    {cost} Coins
                </Button>
            )}
        </div>
    );
    
     const BoosterItem = ({ name, description, cost, itemName }: { name: string, description: string, cost: number, itemName: string }) => {
        const booster = currentUser.activeBoosters?.[itemName];
        const isActive = booster && booster > Date.now();
        const [_, setForceUpdate] = useState(0);

        const handleEnd = () => {
             setForceUpdate(Date.now());
        }

        return (
            <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                <div className="flex items-center gap-3">
                     <Coins className="w-8 h-8 text-yellow-400" />
                     <div>
                        <p className="font-bold text-white">{name}</p>
                        <p className="text-xs text-muted-foreground">{description}</p>
                     </div>
                </div>
                {isActive ? (
                    <Countdown to={booster} onEnd={handleEnd} />
                ) : (
                     <Button onClick={() => onPurchase(itemName)} disabled={(currentUser.score || 0) < cost} className="font-bold">
                        {cost} Coins
                    </Button>
                )}
            </div>
        );
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-lg bg-card border-border">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><ShoppingCart /> Shop</DialogTitle>
                </DialogHeader>

                <Tabs defaultValue="items" className="w-full">
                    <TabsList className="grid w-full grid-cols-4">
                        <TabsTrigger value="items">Items</TabsTrigger>
                        <TabsTrigger value="boosters">Boosters</TabsTrigger>
                        <TabsTrigger value="lifelines">Lifelines</TabsTrigger>
                        <TabsTrigger value="free">Free Coins</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="items">
                        <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto">
                            <ShopItem 
                                icon={<Sparkles className="w-8 h-8 text-orange-400" />}
                                name="Fire Effect"
                                description="A fiery effect for your tokens."
                                cost={1000}
                                itemName="fire_effect"
                                isEquipped={currentUser.activeSkin === 'fire_effect'}
                                isOwned={hasItem('fire_effect')}
                            />
                             <ShopItem 
                                icon={<Car className="w-8 h-8 text-red-400" />}
                                name="Car Skin"
                                description="Race around the board with a car skin."
                                cost={5000}
                                itemName="car_skin"
                                isEquipped={currentUser.activeSkin === 'car_skin'}
                                isOwned={hasItem('car_skin')}
                            />
                        </div>
                    </TabsContent>
                     <TabsContent value="boosters">
                        <div className="grid gap-4 py-4">
                            <BoosterItem
                                name="50% Coin Boost"
                                description="Get 50% more coins from games for 24h."
                                cost={100}
                                itemName="50_percent_coin_boost"
                            />
                            <BoosterItem
                                name="100% Coin Boost"
                                description="Get 100% more coins from games for 24h."
                                cost={200}
                                itemName="100_percent_coin_boost"
                            />
                        </div>
                    </TabsContent>

                    <TabsContent value="lifelines">
                        <div className="grid gap-4 py-4">
                           <ShopItem 
                                icon={<Shield className="w-8 h-8 text-blue-400" />}
                                name="Protection Star"
                                description="Prevents star loss on defeat. (Consumable)"
                                cost={100}
                                itemName="protection_star"
                                isLifeline
                            />
                           <ShopItem 
                                icon={<Zap className="w-8 h-8 text-yellow-400" />}
                                name="Extra Move"
                                description="Choose your dice number (1-6)."
                                cost={50}
                                itemName="extra_move"
                                isLifeline
                            />
                            <ShopItem 
                                icon={<ShieldCheck className="w-8 h-8 text-green-400" />}
                                name="Shield"
                                description="Your tokens are safe for 20 seconds."
                                cost={50}
                                itemName="shield"
                                isLifeline
                            />
                            <ShopItem 
                                icon={<Dices className="w-8 h-8 text-purple-400" />}
                                name="Extra Roll"
                                description="Get an extra dice roll in your turn."
                                cost={50}
                                itemName="extra_roll"
                                isLifeline
                            />
                        </div>
                    </TabsContent>
                    
                    <TabsContent value="free">
                        <div className="grid gap-4 py-4">
                           <AdForCoins />
                        </div>
                    </TabsContent>

                </Tabs>


                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

interface RedeemCodeModalProps {
    isOpen: boolean;
    onClose: () => void;
    onRedeem: (code: string) => void;
}

export function RedeemCodeModal({ isOpen, onClose, onRedeem }: RedeemCodeModalProps) {
    const [code, setCode] = useState('');

    const handleRedeem = () => {
        if(code.trim()) {
            onRedeem(code.trim());
            // Don't clear code on failure, do it on parent
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px] bg-card border-border">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><GiftIcon /> Redeem Code</DialogTitle>
                    <DialogDescription>
                        Enter a unique code to receive a reward.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="code" className="text-right">Code</Label>
                        <Input 
                            id="code" 
                            value={code} 
                            onChange={(e) => setCode(e.target.value)} 
                            className="col-span-3"
                            placeholder="Enter your code"
                        />
                    </div>
                </div>
                <DialogFooter>
                     <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit" onClick={handleRedeem} className="bg-accent text-accent-foreground font-bold">Redeem</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

interface AdminGiftModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSend: (recipientUid: string, items: { id: string; name: string; amount?: number, duration?: 'monthly' | 'weekly' | 'daily', type?: string, skinId?: string }[]) => void;
    currentUser: User | null;
}

const giftableItems = [
    { id: '1000_coins', name: '1,000 Coins', type: 'resource' },
    { id: '10000_coins', name: '10,000 Coins', type: 'resource' },
    { id: '10_stars', name: '10 Protection Stars', type: 'resource' },
    { id: '100_stars', name: '100 Protection Stars', type: 'resource' },
    { id: 'membership_daily', name: 'Daily Membership (1 day)', type: 'membership'},
    { id: 'membership_weekly', name: 'Weekly Membership (7 days)', type: 'membership'},
    { id: 'membership_monthly', name: 'Monthly Membership (30 days)', type: 'membership'},
    { id: 'fire_effect', name: 'Fire Effect Skin', type: 'skin'},
    { id: 'car_skin', name: 'Car Skin', type: 'skin'},
];

export function AdminGiftModal({ isOpen, onClose, onSend, currentUser }: AdminGiftModalProps) {
    const [recipientUid, setRecipientUid] = useState('');
    const [selectedItems, setSelectedItems] = useState<Record<string, boolean>>({});

    const handleSend = () => {
        const itemsToSend = Object.entries(selectedItems)
            .filter(([_, isSelected]) => isSelected)
            .map(([itemId]) => {
                const item = giftableItems.find(i => i.id === itemId)!;
                let details: any = { id: item.id, name: item.name };
                if (item.id === '1000_coins') details.amount = 1000;
                if (item.id === '10000_coins') details.amount = 10000;
                if (item.id === '10_stars') details.amount = 10;
                if (item.id === '100_stars') details.amount = 100;
                if (item.type === 'membership') details.duration = item.id.split('_')[1];
                if (item.type === 'skin') details.skinId = item.id;
                
                return details;
            });

        if (recipientUid.trim() && itemsToSend.length > 0) {
            onSend(recipientUid.trim(), itemsToSend);
            setRecipientUid('');
            setSelectedItems({});
            onClose();
        }
    };
    
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-lg bg-card border-border">
                <DialogHeader>
                    <DialogTitle>Admin Gift Panel</DialogTitle>
                    <DialogDescription>Send items to any user.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                     <div>
                        <Label htmlFor="recipient-uid">Recipient UID</Label>
                        <Input
                            id="recipient-uid"
                            value={recipientUid}
                            onChange={(e) => setRecipientUid(e.target.value)}
                            placeholder="Enter user's UID"
                        />
                    </div>
                    <div className="space-y-2 max-h-60 overflow-y-auto">
                        <Label>Select Items to Send</Label>
                        {giftableItems.map(item => (
                             <div key={item.id} className="flex items-center space-x-2 p-2 rounded-md hover:bg-white/5">
                                <Checkbox
                                    id={item.id}
                                    checked={selectedItems[item.id] || false}
                                    onCheckedChange={(checked) => {
                                        setSelectedItems(prev => ({ ...prev, [item.id]: !!checked }));
                                    }}
                                />
                                <label htmlFor={item.id} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                    {item.name}
                                </label>
                            </div>
                        ))}
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button onClick={handleSend}><Send className="mr-2"/> Send Gift</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

interface AdminCoinModalProps {
    isOpen: boolean;
    onClose: () => void;
    onGrant: (amount: number) => void;
}

export function AdminCoinModal({ isOpen, onClose, onGrant }: AdminCoinModalProps) {
    const amounts = [1000, 10000, 100000];
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md bg-card border-border">
                <DialogHeader>
                    <DialogTitle>Admin Coin Grant</DialogTitle>
                    <DialogDescription>Select an amount of coins to add to your account.</DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-3 gap-4 py-4">
                    {amounts.map(amount => (
                        <Button key={amount} onClick={() => onGrant(amount)} className="h-16 text-lg">
                           + {amount.toLocaleString()}
                        </Button>
                    ))}
                </div>
                <DialogFooter>
                    <Button variant="secondary" onClick={onClose}>Cancel</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

interface ClaimRewardModalProps {
    isOpen: boolean;
    onClose: () => void;
    gift: Gift | null;
}

export function ClaimRewardModal({ isOpen, onClose, gift }: ClaimRewardModalProps) {
    if (!isOpen || !gift) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-sm bg-card border-border">
                <DialogHeader>
                    <DialogTitle className="sr-only">Claim Reward</DialogTitle>
                </DialogHeader>
                 <div className="flex flex-col items-center justify-center text-center p-6">
                    <GiftIcon className="w-16 h-16 text-yellow-400 animate-bounce" />
                    <h2 className="text-2xl font-black text-accent mt-4">Congratulations!</h2>
                    <p className="text-muted-foreground mt-1">You've received a gift from {gift.from}:</p>
                    <p className="font-bold text-lg text-white mt-2">{gift.name}</p>
                    <Button onClick={onClose} className="mt-6 w-full">Awesome!</Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

// Collection Modal
interface CollectionModalProps {
    isOpen: boolean;
    onClose: () => void;
    currentUser: User | null;
}

export function CollectionModal({ isOpen, onClose, currentUser }: CollectionModalProps) {
    const { updateUser } = useUserStore();
    const { toast } = useToast();
    
    if (!currentUser) return null;

    const handleEquip = (itemId: string) => {
        updateUser(currentUser.uid, { activeSkin: itemId });
        toast({ title: "Item Equipped!" });
    };
    
    const allItems: CollectionItem[] = [
        { id: 'default', name: 'Default', type: 'token-skin', icon: <BadgePercent/> },
        { id: 'fire_effect', name: 'Fire Effect', type: 'effect', icon: <Sparkles/> },
        { id: 'car_skin', name: 'Car Skin', type: 'token-skin', icon: <Car/> },
    ];
    
    const ownedItems = allItems.filter(item => item.id === 'default' || currentUser.inventory?.includes(item.id));
    const tokenSkins = ownedItems.filter(item => item.type === 'token-skin');
    const effects = ownedItems.filter(item => item.type === 'effect');

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-lg bg-card border-border">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Briefcase /> Collection</DialogTitle>
                </DialogHeader>
                <Tabs defaultValue="tokens" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="tokens">Tokens</TabsTrigger>
                        <TabsTrigger value="effects">Effects</TabsTrigger>
                        <TabsTrigger value="items">Items</TabsTrigger>
                    </TabsList>
                    <TabsContent value="tokens">
                         <div className="grid grid-cols-3 gap-4 py-4">
                            {tokenSkins.map(skin => (
                                <div key={skin.id} className="flex flex-col items-center gap-2">
                                    <div className={cn("p-2 rounded-lg bg-white/5 w-24 h-24 flex flex-col items-center justify-center", currentUser.activeSkin === skin.id && "ring-2 ring-accent")}>
                                        {React.cloneElement(skin.icon as React.ReactElement, { className: "w-12 h-12 text-white" })}
                                        <p className="text-xs text-center mt-1 text-white">{skin.name}</p>
                                    </div>
                                    <Button size="sm" disabled={currentUser.activeSkin === skin.id} onClick={() => handleEquip(skin.id)}>
                                        {currentUser.activeSkin === skin.id ? 'Equipped' : 'Equip'}
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </TabsContent>
                     <TabsContent value="effects">
                         <div className="grid grid-cols-3 gap-4 py-4">
                             <div className="flex flex-col items-center gap-2">
                                <div className={cn("p-2 rounded-lg bg-white/5 w-24 h-24 flex flex-col items-center justify-center", !currentUser.activeSkin || currentUser.activeSkin === 'default' || !effects.map(e => e.id).includes(currentUser.activeSkin) ? "ring-2 ring-accent" : "")}>
                                    <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center"><Sparkles className="w-8 h-8 text-muted-foreground" /></div>
                                    <p className="text-xs text-center mt-1 text-white">No Effect</p>
                                </div>
                                <Button size="sm" disabled={!currentUser.activeSkin || !effects.map(e => e.id).includes(currentUser.activeSkin)} onClick={() => handleEquip('default')}>
                                    {'Equipped'}
                                </Button>
                            </div>
                            {effects.map(effect => (
                                <div key={effect.id} className="flex flex-col items-center gap-2">
                                    <div className={cn("p-2 rounded-lg bg-white/5 w-24 h-24 flex flex-col items-center justify-center", currentUser.activeSkin === effect.id && "ring-2 ring-accent")}>
                                        {React.cloneElement(effect.icon as React.ReactElement, { className: "w-12 h-12 text-orange-400" })}
                                         <p className="text-xs text-center mt-1 text-white">{effect.name}</p>
                                    </div>
                                    <Button size="sm" disabled={currentUser.activeSkin === effect.id} onClick={() => handleEquip(effect.id)}>
                                        {currentUser.activeSkin === effect.id ? 'Equipped' : 'Equip'}
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </TabsContent>
                    <TabsContent value="items">
                        <div className="space-y-3 py-4 max-h-60 overflow-y-auto">
                            <div className="flex justify-between items-center bg-white/5 p-3 rounded-lg">
                                <span className="font-bold flex items-center gap-2"><Coins className="text-yellow-400" /> Coins</span>
                                <span className="font-bold">{currentUser.score}</span>
                            </div>
                             <div className="flex justify-between items-center bg-white/5 p-3 rounded-lg">
                                <span className="font-bold flex items-center gap-2"><Shield className="text-blue-400" /> Protection Stars</span>
                                <span className="font-bold">{currentUser.protectionStars}</span>
                            </div>
                            <div className="flex justify-between items-center bg-white/5 p-3 rounded-lg">
                                <span className="font-bold flex items-center gap-2"><Zap className="text-yellow-400" /> Extra Moves</span>
                                <span className="font-bold">{currentUser.lifelines.extraMoves}</span>
                            </div>
                            <div className="flex justify-between items-center bg-white/5 p-3 rounded-lg">
                                <span className="font-bold flex items-center gap-2"><ShieldCheck className="text-green-400" /> Shields</span>
                                <span className="font-bold">{currentUser.lifelines.shields}</span>
                            </div>
                            <div className="flex justify-between items-center bg-white/5 p-3 rounded-lg">
                                <span className="font-bold flex items-center gap-2"><Dices className="text-purple-400" /> Extra Rolls</span>
                                <span className="font-bold">{currentUser.lifelines.extraRolls}</span>
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

const getIconForItem = (item: SpinWheelItem) => {
    switch (item.type) {
        case 'coins':
            return <Coins className={cn("w-8 h-8", item.isGrand ? 'text-yellow-300' : 'text-yellow-500')} />;
        case 'lifeline':
            if (item.value === 'extra_move') return <Zap className="w-8 h-8 text-yellow-400" />;
            if (item.value === 'shield') return <ShieldCheck className="w-8 h-8 text-green-400" />;
            if (item.value === 'extra_roll') return <Dices className="w-8 h-8 text-purple-400" />;
            return <Star className="w-8 h-8 text-gray-400" />;
        case 'token-skin':
            if (item.value === 'car_skin') return <Car className="w-8 h-8 text-red-400" />;
            return <Star className="w-8 h-8 text-gray-400" />;
        case 'effect':
            return <Sparkles className="w-8 h-8 text-orange-400" />;
        default:
            return <Star className="w-8 h-8 text-gray-400" />;
    }
};

// Mystery Box Modal
const mysteryBoxItems: SpinWheelItem[] = [
    { type: 'coins', value: 100, label: '100 Coins', rarity: 'common' },
    { type: 'coins', value: 200, label: '200 Coins', rarity: 'common' },
    { type: 'lifeline', value: 'extra_move', label: 'Extra Move', rarity: 'common' },
    { type: 'coins', value: 500, label: '500 Coins', rarity: 'uncommon' },
    { type: 'lifeline', value: 'shield', label: 'Shield', rarity: 'uncommon' },
    { type: 'lifeline', value: 'extra_roll', label: 'Extra Roll', rarity: 'uncommon' },
    { type: 'coins', value: 1000, label: '1000 Coins', isGrand: true, rarity: 'rare' },
    { type: 'effect', value: 'fire_effect', label: 'Fire Effect', isGrand: true, rarity: 'rare' },
    { type: 'token-skin', value: 'car_skin', label: 'Car Skin', isGrand: true, rarity: 'legendary' },
];

interface MysteryBoxModalProps {
    isOpen: boolean;
    onClose: () => void;
    onOpen: (cost: number) => boolean;
    currentUser: User | null;
}

export function MysteryBoxModal({ isOpen, onClose, onOpen, currentUser }: MysteryBoxModalProps) {
    const [isOpening, setIsOpening] = useState(false);
    const [rewards, setRewards] = useState<SpinWheelItem[]>([]);
    const [showCongrats, setShowCongrats] = useState(false);
    const { updateUser } = useUserStore();
    const { toast } = useToast();

    const handleOpen = async (cost: number, count: number) => {
        if (!currentUser || isOpening) return;
        if (!onOpen(cost)) return;

        setIsOpening(true);
        setRewards([]);
        
        let wonRewards: SpinWheelItem[] = [];

        for(let i=0; i<count; i++) {
            const rand = Math.random() * 100;
            let chosenItem: SpinWheelItem;
            if (rand < 50) chosenItem = mysteryBoxItems.filter(i => i.rarity === 'common')[Math.floor(Math.random() * 3)];
            else if (rand < 80) chosenItem = mysteryBoxItems.filter(i => i.rarity === 'uncommon')[Math.floor(Math.random() * 3)];
            else if (rand < 95) chosenItem = mysteryBoxItems.filter(i => i.rarity === 'rare')[Math.floor(Math.random() * 2)];
            else chosenItem = mysteryBoxItems.find(i => i.rarity === 'legendary')!;

            wonRewards.push(chosenItem);
        }
        
        setShowCongrats(true);
        await new Promise(res => setTimeout(res, 1500)); 
        setShowCongrats(false);
        setRewards(wonRewards);
        
        let finalUpdate: Partial<User> = {};
        let totalCoins = 0;
        let newLifelines = { ...currentUser.lifelines };
        let newInventory = [...(currentUser.inventory || [])];

        wonRewards.forEach(reward => {
            if (reward.type === 'coins') {
                totalCoins += reward.value;
            } else if (reward.type === 'lifeline') {
                if (reward.value === 'extra_move') newLifelines.extraMoves++;
                if (reward.value === 'shield') newLifelines.shields++;
                if (reward.value === 'extra_roll') newLifelines.extraRolls++;
            } else if ((reward.type === 'token-skin' || reward.type === 'effect') && !newInventory.includes(reward.value as any)) {
                 newInventory.push(reward.value as any);
            }
        });

        finalUpdate.score = (currentUser.score || 0) + totalCoins;
        finalUpdate.lifelines = newLifelines;
        finalUpdate.inventory = newInventory;
        updateUser(currentUser.uid, finalUpdate);

        toast({
            title: count > 1 ? `You opened ${count} boxes!` : "You opened a box!",
            description: `Check your collection for new items.`,
        });
    };
    
    const resetAndClose = () => {
        setRewards([]);
        setIsOpening(false);
        onClose();
    }
    
    const renderContent = () => {
        if (showCongrats) {
            return (
                <div className="animate-in fade-in zoom-in-95 flex flex-col items-center">
                    <h2 className="text-2xl font-black text-accent">Congratulations!</h2>
                </div>
            );
        }
        
        if (rewards.length > 0) {
            return (
                <div className="flex flex-col items-center gap-4 w-full">
                    <div className="grid grid-cols-3 gap-4">
                        {rewards.map((reward, i) => (
                            <div key={i} className="flex flex-col items-center justify-center p-2 bg-white/5 rounded-lg animate-in fade-in zoom-in-90">
                            {getIconForItem(reward)}
                                <p className={cn("text-xs mt-1 text-center font-bold", reward.isGrand ? 'text-yellow-300' : 'text-white')}>{reward.label}</p>
                            </div>
                        ))}
                    </div>
                    <Button onClick={() => { setRewards([]); setIsOpening(false); }}>OK</Button>
                </div>
            );
        }

        return (
            <div className={cn("relative transition-transform duration-500 hover:scale-110 cursor-pointer")}>
                <Box className="w-32 h-32 text-yellow-400 drop-shadow-[0_0_15px_rgba(250,204,21,0.5)]" />
            </div>
        );
    }
    
    return (
         <Dialog open={isOpen} onOpenChange={(open) => { if(!isOpening && rewards.length === 0) resetAndClose() }}>
            <DialogContent className="sm:max-w-md bg-card border-border">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Box /> Mystery Box</DialogTitle>
                </DialogHeader>
                <div className="my-8 flex flex-col items-center justify-center min-h-[200px]">
                    {renderContent()}
                </div>
                 <DialogFooter>
                    <Button onClick={() => handleOpen(1000, 1)} disabled={isOpening || rewards.length > 0}>Open x1 (1000 Coins)</Button>
                    <Button onClick={() => handleOpen(10000, 10)} disabled={isOpening || rewards.length > 0}>Open x10 (10000 Coins)</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
export { SpinWheelModal } from './modals-dep';

interface MembershipModalProps {
    isOpen: boolean;
    onClose: () => void;
    onPurchase: (item: string) => void;
}

export function MembershipModal({ isOpen, onClose, onPurchase }: MembershipModalProps) {
    const { currentUser } = useUserStore();
    const [_, setForceUpdate] = useState(0);
    const { toast } = useToast();

    if (!currentUser) {
        return null;
    }

    const hasMembership = currentUser.membership && currentUser.membership.expiresAt > Date.now();
    const handleMembershipEnd = () => {
        setForceUpdate(Date.now());
    };
    
    const handlePurchaseClick = () => {
        toast({
            title: "Coming Soon!",
            description: "Membership purchasing is not yet available.",
        });
    }

    const membershipItems = [
        { name: '1 Day Membership Trial', description: 'Get all membership benefits for 24 hours.', type: 'daily', icon: <PlayCircle className="w-8 h-8 text-green-400" />, actionText: 'Watch Ad', actionStyle: 'bg-green-600 hover:bg-green-700', purchaseKey: 'daily_trial_ad', price: 2 },
        { name: 'Weekly Membership', description: '100 Coins &amp; 2 Protection Stars Daily.', type: 'weekly', icon: <Gem className="w-8 h-8 text-purple-400" />, actionText: '₹9 / week', actionStyle: 'bg-purple-600 hover:bg-purple-700', purchaseKey: 'weekly_membership', price: 9 },
        { name: 'Monthly Membership', description: '10k Coins, 100 daily coins, 2 lifelines per game.', type: 'monthly', icon: <Crown className="w-8 h-8 text-yellow-400" />, actionText: '₹49 / month', actionStyle: 'bg-yellow-500 hover:bg-yellow-600 text-black', purchaseKey: 'monthly_membership', price: 49 },
    ].sort((a) => (hasMembership && currentUser.membership?.type === a.type ? -1 : 1));


     return (
        <Dialog open={isOpen} onOpenChange={onClose}>
             <DialogContent className="sm:max-w-lg bg-card border-border">
                <DialogHeader>
                    <div className="flex justify-between items-center">
                        <DialogTitle className="flex items-center gap-2"><Gem /> Membership</DialogTitle>
                         <DialogClose asChild>
                            <Button variant="ghost" size="icon" className="rounded-full">
                                <X className="h-4 w-4" />
                            </Button>
                        </DialogClose>
                    </div>
                </DialogHeader>
                 <div className="grid gap-4 py-4 max-h-[70vh] overflow-y-auto">
                    {hasMembership && (
                        <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20 text-center">
                            <h3 className="font-bold text-yellow-400">You are a member!</h3>
                            <p className="text-xs text-yellow-200/80">Your {currentUser.membership!.type} membership expires in <Countdown to={currentUser.membership!.expiresAt} onEnd={handleMembershipEnd} />.</p>
                        </div>
                    )}
                    {membershipItems.map((item) => {
                        const isCurrentPlan = hasMembership && currentUser.membership!.type === item.type;
                        
                        // Special handling for the ad-based trial
                        if(item.purchaseKey === 'daily_trial_ad') {
                             return (
                                <div key={item.name} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                                    <div className="flex items-center gap-3">
                                        {item.icon}
                                        <div>
                                            <p className="font-bold text-white">{item.name}</p>
                                            <p className="text-xs text-muted-foreground">{item.description}</p>
                                        </div>
                                    </div>
                                    <Button onClick={handlePurchaseClick} className={cn("font-bold", item.actionStyle)} disabled={hasMembership}>
                                        {hasMembership ? 'Active' : item.actionText}
                                    </Button>
                                </div>
                            );
                        }
                        
                        return (
                            <div key={item.name} className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                                <div className="flex items-center gap-3">
                                    {item.icon}
                                    <div>
                                        <p className="font-bold text-white">{item.name}</p>
                                        <p className="text-xs text-muted-foreground">{item.description}</p>
                                    </div>
                                </div>
                                <Button onClick={handlePurchaseClick} className={cn("font-bold", item.actionStyle)} disabled={isCurrentPlan}>
                                    {isCurrentPlan ? 'Active' : item.actionText}
                                </Button>
                            </div>
                        );
                    })}
                </div>
            </DialogContent>
        </Dialog>
    );
}
