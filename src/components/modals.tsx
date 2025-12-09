'use client';

import { useState, useEffect, useMemo } from 'react';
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
import { Check, Mail, ServerCrash, UserPlus, Star, Trophy, Shield, ShoppingCart, Gift, Clock, Send, MessageSquare, Crown, Gem, PlayCircle, Edit, Car, Sparkles, RefreshCw } from 'lucide-react';
import { useUserStore } from '@/hooks/use-user-store';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { formatDistanceToNowStrict } from 'date-fns';
import { cn } from '@/lib/utils';
import { RANKS, getRank } from '@/lib/rank-constants';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';

interface CreateAccountModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreate: (details: { name: string; uid: string; avatar: string }) => void;
    checkUIDExists: (uid: string) => boolean;
}

const availableAvatars = [
    'https://i.pravatar.cc/150?u=a',
    'https://i.pravatar.cc/150?u=b',
    'https://i.pravatar.cc/150?u=c',
    'https://i.pravatar.cc/150?u=d',
    'https://i.pravatar.cc/150?u=e',
    'https://i.pravatar.cc/150?u=f',
];

export function CreateAccountModal({ isOpen, onClose, onCreate, checkUIDExists }: CreateAccountModalProps) {
    const [step, setStep] = useState(1);
    const [name, setName] = useState('');
    const [suggestedUIDs, setSuggestedUIDs] = useState<string[]>([]);
    const [selectedUID, setSelectedUID] = useState<string | null>(null);
    const [selectedAvatar, setSelectedAvatar] = useState(availableAvatars[0]);

    const generateUIDs = () => {
        const uids: string[] = [];
        while (uids.length < 4) {
            const uid = 'U' + Math.random().toString(36).substring(2, 9).toUpperCase();
            if (!checkUIDExists(uid) && !uids.includes(uid)) {
                uids.push(uid);
            }
        }
        setSuggestedUIDs(uids);
        setSelectedUID(uids[0]);
    };

    useEffect(() => {
        if (isOpen) {
            // Reset state when modal opens
            setStep(1);
            setName('');
            setSuggestedUIDs([]);
            setSelectedUID(null);
            setSelectedAvatar(availableAvatars[0]);
        }
    }, [isOpen]);

    const handleNameNext = () => {
        if (name.trim()) {
            generateUIDs();
            setStep(2);
        }
    };

    const handleUIDNext = () => {
        if (selectedUID) {
            setStep(3);
        }
    };

    const handleCreate = () => {
        if (name.trim() && selectedUID && selectedAvatar) {
            onCreate({
                name: name.trim(),
                uid: selectedUID,
                avatar: selectedAvatar,
            });
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px] bg-card border-border">
                {step === 1 && (
                    <>
                        <DialogHeader>
                            <DialogTitle>Create Your Account</DialogTitle>
                            <DialogDescription>
                                Welcome to Ludo Arena! Let's start with your name.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <Label htmlFor="name">Enter Your Name</Label>
                            <Input
                                id="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Your Name"
                                className="bg-black/20 border-white/10"
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" onClick={handleNameNext} disabled={!name.trim()} className="w-full">Next</Button>
                        </DialogFooter>
                    </>
                )}
                {step === 2 && (
                    <>
                        <DialogHeader>
                            <DialogTitle>Choose Your Unique ID (UID)</DialogTitle>
                            <DialogDescription>
                                This will be your unique identifier in the game.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                             <RadioGroup value={selectedUID || ''} onValueChange={setSelectedUID}>
                                {suggestedUIDs.map(uid => (
                                     <Label key={uid} htmlFor={uid} className="flex items-center justify-between p-3 rounded-md bg-black/20 border border-white/10 cursor-pointer has-[:checked]:border-accent has-[:checked]:bg-accent/10">
                                        <span className="font-mono font-bold">{uid}</span>
                                        <RadioGroupItem value={uid} id={uid} />
                                    </Label>
                                ))}
                            </RadioGroup>
                            <Button variant="ghost" size="sm" onClick={generateUIDs} className="flex items-center gap-2 mx-auto text-xs">
                                <RefreshCw className="w-3 h-3" />
                                Suggest More
                            </Button>
                        </div>
                        <DialogFooter className="grid grid-cols-2 gap-2">
                             <Button type="button" variant="secondary" onClick={() => setStep(1)}>Back</Button>
                            <Button type="button" onClick={handleUIDNext} disabled={!selectedUID}>Next</Button>
                        </DialogFooter>
                    </>
                )}
                {step === 3 && (
                     <>
                        <DialogHeader>
                            <DialogTitle>Select Your Avatar</DialogTitle>
                            <DialogDescription>
                                Choose a profile picture. You can change this later.
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="flex flex-wrap gap-3 justify-center">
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
                        <DialogFooter className="grid grid-cols-2 gap-2">
                            <Button type="button" variant="secondary" onClick={() => setStep(2)}>Back</Button>
                            <Button type="submit" onClick={handleCreate} className="bg-accent text-accent-foreground font-bold">Create Account</Button>
                        </DialogFooter>
                     </>
                )}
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
}

export function FriendsListModal({ isOpen, onClose, onInvite, onViewProfile }: FriendsListModalProps) {
    const { users, currentUser } = useUserStore();
    
    const friends = currentUser?.friends.map(fid => users[fid]).filter(Boolean) || [];
    const sentRequests = currentUser?.sentRequests?.map(uid => users[uid]).filter(Boolean) || [];
    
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
                    <TabsContent value="requests">
                         <div className="mt-4 max-h-[50vh] overflow-y-auto pr-2 space-y-2">
                            {sentRequests.length > 0 ? sentRequests.map(req => (
                                 <div key={req.uid} className="flex items-center justify-between p-2 rounded-lg bg-white/5">
                                    <div className="flex items-center gap-3 cursor-pointer" onClick={() => onViewProfile(req.uid)}>
                                        <Avatar className="h-10 w-10 rounded-lg">
                                            <AvatarImage src={req.avatar || `https://i.pravatar.cc/150?u=${req.uid}`} alt={req.name} />
                                            <AvatarFallback>{req.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <p className="font-bold text-white">{req.name}</p>
                                            <p className="text-xs text-muted-foreground">UID: {req.uid}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                         <span className="text-xs text-yellow-400 flex items-center gap-1"><Clock className="w-3 h-3"/>Pending</span>
                                         <Button variant="ghost" size="sm" className="text-xs">Cancel</Button>
                                    </div>
                                </div>
                            )) : (
                                <p className="text-muted-foreground text-center text-xs pt-4">No pending requests.</p>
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

interface MailboxModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function MailboxModal({ isOpen, onClose }: MailboxModalProps) {
  const mockGifts = [
      { from: 'LudoArena', item: '1000 Coins', reason: 'Welcome Bonus!'}
  ]

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Mail/> Mailbox</DialogTitle>
        </DialogHeader>
        <Tabs defaultValue="gifts" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="requests">Requests</TabsTrigger>
                <TabsTrigger value="messages">Messages</TabsTrigger>
                <TabsTrigger value="gifts">Gifts</TabsTrigger>
            </TabsList>
            <TabsContent value="requests">
                <div className="text-center py-8 text-muted-foreground flex flex-col items-center gap-2">
                  <ServerCrash className="w-8 h-8"/>
                  <p>No new friend requests.</p>
                </div>
            </TabsContent>
            <TabsContent value="messages">
                <div className="text-center py-8 text-muted-foreground flex flex-col items-center gap-2">
                  <ServerCrash className="w-8 h-8"/>
                  <p>No new messages.</p>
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
    if (!currentUser) return null;
    
    const hasMembership = currentUser.membership && currentUser.membership.expiresAt > Date.now();
    const hasItem = (item: string) => !!currentUser.inventory?.includes(item);

    const ShopItem = ({ icon, name, description, cost, itemName, isEquipped }: { icon: React.ReactNode, name: string, description: string, cost: number, itemName: string, isEquipped?: boolean}) => (
        <div className="flex items-center justify-between p-3 rounded-lg bg-white/5">
            <div className="flex items-center gap-3">
                 {icon}
                 <div>
                    <p className="font-bold text-white">{name}</p>
                    <p className="text-xs text-muted-foreground">{description}</p>
                 </div>
            </div>
            {hasItem(itemName) ? (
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
                    onClick={() => onPurchase(itemName)}
                    disabled={(currentUser.score || 0) < cost}
                    className="font-bold"
                >
                    {cost} Coins
                </Button>
            )}
        </div>
    );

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
                            <ShopItem 
                                icon={<Sparkles className="w-8 h-8 text-orange-400" />}
                                name="Fire Effect"
                                description="Your tokens will burn with cosmic fire."
                                cost={1000}
                                itemName="fire_effect"
                                isEquipped={currentUser.activeSkin === 'fire'}
                            />
                             <ShopItem 
                                icon={<Car className="w-8 h-8 text-cyan-400" />}
                                name="Car Skin"
                                description="Your tokens become stylish cars."
                                cost={5000}
                                itemName="car_skin"
                                isEquipped={currentUser.activeSkin === 'car'}
                            />
                             <ShopItem 
                                icon={<Shield className="w-8 h-8 text-blue-400" />}
                                name="Protection Star"
                                description="Prevents star loss on defeat. (Consumable)"
                                cost={100}
                                itemName="protection_star"
                            />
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
