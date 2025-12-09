"use client";

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from './ui/label';
import type { User } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Check, Mail, ServerCrash, UserPlus, Star, Trophy, Shield, ShoppingCart, Gift, Clock, Send, MessageSquare, Crown, Gem, PlayCircle, Edit } from 'lucide-react';
import { useUserStore } from '@/hooks/use-user-store';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { formatDistanceToNowStrict } from 'date-fns';
import { cn } from '@/lib/utils';
import { RANKS, getRank } from '@/lib/rank-constants';

interface CreateAccountModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreate: (name: string) => void;
}

export function CreateAccountModal({ isOpen, onClose, onCreate }: CreateAccountModalProps) {
    const [name, setName] = useState('');

    const handleCreate = () => {
        if(name.trim()) {
            onCreate(name.trim());
            setName('');
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px] bg-card border-border">
                <DialogHeader>
                    <DialogTitle>Create Account</DialogTitle>
                    <DialogDescription>
                        Enter your name to create an account and save your progress.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="name" className="text-right">Name</Label>
                        <Input 
                            id="name" 
                            value={name} 
                            onChange={(e) => setName(e.target.value)} 
                            className="col-span-3"
                            placeholder="Your Name"
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button type="submit" onClick={handleCreate} className="bg-accent text-accent-foreground font-bold">Create</Button>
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

const availableAvatars = [
    'https://i.pravatar.cc/150?u=a',
    'https://i.pravatar.cc/150?u=b',
    'https://i.pravatar.cc/150?u=c',
    'https://i.pravatar.cc/150?u=d',
    'https://i.pravatar.cc/150?u=e',
    'https://i.pravatar.cc/150?u=f',
];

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
    onInvite: (uid: string) => void;
}

export function FriendsListModal({ isOpen, onClose, onInvite }: FriendsListModalProps) {
    const { users, currentUser } = useUserStore();
    const avatarImg = PlaceHolderImages.find(p => p.id === 'avatar');

    const friends = currentUser?.friends.map(fid => users[fid]).filter(Boolean) || [];
    
    // Mock online status
    const getOnlineStatus = (uid: string) => parseInt(uid.replace(/\D/g,''), 10) % 2 === 0;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md bg-card border-border">
                <DialogHeader>
                    <DialogTitle>Online Friends</DialogTitle>
                </DialogHeader>
                 <Tabs defaultValue="friends" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="friends">Friends</TabsTrigger>
                        <TabsTrigger value="requests">Requests</TabsTrigger>
                    </TabsList>
                    <TabsContent value="friends">
                        <div className="mt-4 max-h-[50vh] overflow-y-auto pr-2 space-y-2">
                            {friends.length > 0 ? friends.map(friend => (
                                <div key={friend.uid} className="flex items-center justify-between p-2 rounded-lg bg-white/5">
                                    <div className="flex items-center gap-3">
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
                                    <Button size="sm" disabled={!getOnlineStatus(friend.uid)} onClick={() => onInvite(friend.uid)}>Invite</Button>
                                </div>
                            )) : (
                                <p className="text-muted-foreground text-center py-8">You haven't added any friends yet.</p>
                            )}
                        </div>
                    </TabsContent>
                    <TabsContent value="requests">
                         <div className="mt-4 max-h-[50vh] overflow-y-auto pr-2 space-y-2">
                             <div className="flex items-center justify-between p-2 rounded-lg bg-white/5">
                                <div className="flex items-center gap-3">
                                    <Avatar className="h-10 w-10 rounded-lg">
                                        {avatarImg && <AvatarImage src={avatarImg.imageUrl} alt="Aditya" />}
                                        <AvatarFallback>A</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-bold text-white">Aditya</p>
                                        <p className="text-xs text-muted-foreground">UID: UXYZ123</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                     <span className="text-xs text-yellow-400 flex items-center gap-1"><Clock className="w-3 h-3"/>Pending</span>
                                     <Button variant="ghost" size="sm" className="text-xs">Cancel</Button>
                                </div>
                            </div>
                             <p className="text-muted-foreground text-center text-xs pt-4">This is a mock-up. Full request history will be implemented later.</p>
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

interface MailboxModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MailboxModal({ isOpen, onClose }: MailboxModalProps) {
  const mockRequests = [
    { uid: 'UX12345', name: 'GamerGirl92' },
    { uid: 'UY67890', name: 'LudoKing' },
  ];
  const mockMessages = [
    { from: 'Admin', subject: 'Welcome to Ludo Arena!', body: 'Thanks for joining! Enjoy the game.'},
    { from: 'Rohan', subject: 'Re: Game tomorrow?', body: 'Hey, yeah I am free tomorrow. Let\'s play!'},
  ]
  const mockGifts = [
      { from: 'LudoArena', item: '1000 Coins', reason: 'Welcome Bonus!'}
  ]

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Mail/> Mailbox</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="requests" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="requests">Requests</TabsTrigger>
                <TabsTrigger value="messages">Messages</TabsTrigger>
                <TabsTrigger value="gifts">Gifts</TabsTrigger>
            </TabsList>
            <TabsContent value="requests">
                <div className="mt-4 max-h-[60vh] overflow-y-auto pr-2 space-y-2">
                  {mockRequests.length > 0 ? mockRequests.map(req => (
                    <div key={req.uid} className="flex items-center justify-between p-2 rounded-lg bg-white/5">
                      <div>
                        <p className="font-bold text-white">{req.name}</p>
                        <p className="text-xs text-muted-foreground">{req.uid}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="destructive">Reject</Button>
                        <Button size="sm" className="bg-green-600 hover:bg-green-700"><Check className="w-4 h-4 mr-1"/> Accept</Button>
                      </div>
                    </div>
                  )) : (
                    <div className="text-center py-8 text-muted-foreground flex flex-col items-center gap-2">
                      <ServerCrash className="w-8 h-8"/>
                      <p>No new friend requests.</p>
                    </div>
                  )}
                </div>
            </TabsContent>
            <TabsContent value="messages">
                <div className="mt-4 max-h-[60vh] overflow-y-auto pr-2 space-y-2">
                  {mockMessages.length > 0 ? mockMessages.map((msg, i) => (
                    <div key={i} className="p-2 rounded-lg bg-white/5">
                        <p className="font-bold text-white flex justify-between items-center">{msg.subject} <span className="text-xs font-normal text-muted-foreground">from: {msg.from}</span></p>
                        <p className="text-sm text-muted-foreground mt-1">{msg.body}</p>
                        <div className="flex justify-end mt-2">
                            <Button size="sm" variant="ghost"><MessageSquare className="w-4 h-4 mr-1"/> Reply</Button>
                        </div>
                    </div>
                  )) : (
                    <div className="text-center py-8 text-muted-foreground flex flex-col items-center gap-2">
                      <ServerCrash className="w-8 h-8"/>
                      <p>No new messages.</p>
                    </div>
                  )}
                </div>
            </TabsContent>
            <TabsContent value="gifts">
                 <div className="mt-4 max-h-[60vh] overflow-y-auto pr-2 space-y-2">
                  {mockGifts.length > 0 ? mockGifts.map((gift, i) => (
                    <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-white/5">
                      <div>
                        <p className="font-bold text-white">{gift.item}</p>
                        <p className="text-xs text-muted-foreground">From: {gift.from} ({gift.reason})</p>
                      </div>
                      <Button size="sm" className="bg-green-600 hover:bg-green-700"><Check className="w-4 h-4 mr-1"/> Claim</Button>
                    </div>
                  )) : (
                    <div className="text-center py-8 text-muted-foreground flex flex-col items-center gap-2">
                      <Gift className="w-8 h-8"/>
                      <p>No new gifts.</p>
                    </div>
                  )}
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

const Countdown = ({ to }: { to: number }) => {
    const [time, setTime] = useState(formatDistanceToNowStrict(to, { addSuffix: true }));
    useEffect(() => {
        const interval = setInterval(() => {
            setTime(formatDistanceToNowStrict(to, { addSuffix: true }));
        }, 1000);
        return () => clearInterval(interval);
    }, [to]);
    return <span className="text-xs font-semibold">{`Expires ${time}`}</span>;
}


interface ShopModalProps {
    isOpen: boolean;
    onClose: () => void;
    onPurchase: (item: string) => void;
    currentUser: User | null;
}

export function ShopModal({ isOpen, onClose, onPurchase, currentUser }: ShopModalProps) {
    const canAfford = currentUser && currentUser.score >= 100;
    const hasMembership = currentUser?.membership && currentUser.membership.expiresAt > Date.now();

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-lg bg-card border-border">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><ShoppingCart /> Shop</DialogTitle>
                </DialogHeader>

                <Tabs defaultValue="items" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="items">Items</TabsTrigger>
                        <TabsTrigger value="lifelines">Lifelines</TabsTrigger>
                        <TabsTrigger value="memberships">Memberships</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="items">
                        <div className="grid gap-4 py-4">
                            <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
                                <div className="flex items-center gap-3">
                                     <Shield className="w-8 h-8 text-blue-400" />
                                     <div>
                                        <p className="font-bold text-white">Protection Star</p>
                                        <p className="text-xs text-muted-foreground">Prevents star loss on defeat.</p>
                                     </div>
                                </div>
                                <Button 
                                    onClick={() => onPurchase('protection_star')}
                                    disabled={!canAfford}
                                    className="font-bold"
                                >
                                    100 Coins
                                </Button>
                            </div>
                             {/* More items can be added here */}
                        </div>
                    </TabsContent>

                    <TabsContent value="lifelines">
                        <div className="text-center py-8 text-muted-foreground">
                            <p>Lifeline items coming soon!</p>
                        </div>
                    </TabsContent>

                    <TabsContent value="memberships">
                         <div className="grid gap-4 py-4">
                            {/* Ad Trial */}
                             <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-green-500/10 to-teal-500/10 border border-green-400/20">
                                <div className="flex items-center gap-3">
                                     <PlayCircle className="w-8 h-8 text-green-400" />
                                     <div>
                                        <p className="font-bold text-white">1 Day Membership Trial</p>
                                        <p className="text-xs text-muted-foreground">Get all membership benefits for 24 hours.</p>
                                     </div>
                                </div>
                                {hasMembership && currentUser?.membership?.type === 'daily' ? (
                                     <Countdown to={currentUser.membership.expiresAt} />
                                ) : (
                                    <Button className="font-bold bg-green-600 hover:bg-green-700" onClick={() => onPurchase('daily_trial_ad')} disabled={hasMembership}>
                                        Watch Ad
                                    </Button>
                                )}
                            </div>
                            {/* Weekly Membership */}
                             <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-400/20">
                                <div className="flex items-center gap-3">
                                     <Gem className="w-8 h-8 text-purple-400" />
                                     <div>
                                        <p className="font-bold text-white">Weekly Membership</p>
                                        <ul className="text-xs text-muted-foreground list-disc pl-4 mt-1">
                                            <li>100 Coins Daily</li>
                                            <li>2 Protection Stars Daily</li>
                                        </ul>
                                     </div>
                                </div>
                                {hasMembership && currentUser?.membership?.type === 'weekly' ? (
                                    <Countdown to={currentUser.membership.expiresAt} />
                                ) : (
                                    <Button className="font-bold bg-purple-600 hover:bg-purple-700" disabled={hasMembership}>₹9 / week</Button>
                                )}
                            </div>
                            {/* Monthly Membership */}
                            <div className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border border-yellow-400/20">
                                <div className="flex items-center gap-3">
                                     <Crown className="w-8 h-8 text-yellow-400" />
                                     <div>
                                        <p className="font-bold text-white">Monthly Membership</p>
                                        <ul className="text-xs text-muted-foreground list-disc pl-4 mt-1">
                                            <li>10,000 Coins Instantly</li>
                                            <li>100 Coins Daily for 30 days</li>
                                            <li>2 Lifeline uses per game</li>
                                        </ul>
                                     </div>
                                </div>
                                 {hasMembership && currentUser?.membership?.type === 'monthly' ? (
                                    <Countdown to={currentUser.membership.expiresAt} />
                                 ) : (
                                    <Button className="font-bold bg-yellow-500 hover:bg-yellow-600 text-black" disabled={hasMembership}>₹49 / month</Button>
                                 )}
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
            setCode('');
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px] bg-card border-border">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><Gift /> Redeem Code</DialogTitle>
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
