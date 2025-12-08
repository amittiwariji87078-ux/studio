"use client";

import { useState } from 'react';
import type { User } from '@/lib/types';
import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Input } from './ui/input';
import { User as UserIcon, Check, Swords } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';

interface ProfileScreenProps {
  user: User;
  allUsers: Record<string, User>;
  onBack: () => void;
  onAddFriend: (uid: string) => void;
}

const StatCard = ({ icon, label, value }: { icon: React.ReactNode, label: string, value: string | number }) => (
    <div className="flex-1 bg-white/5 p-3 rounded-lg text-center">
        <div className="font-black text-2xl text-white">{value}</div>
        <div className="text-xs text-muted-foreground flex items-center justify-center gap-1 mt-1">
            {icon} {label}
        </div>
    </div>
);

export default function ProfileScreen({ user, allUsers, onBack, onAddFriend }: ProfileScreenProps) {
  const avatarImg = PlaceHolderImages.find(p => p.id === 'avatar');
  const [friendUID, setFriendUID] = useState('');

  const handleAddFriend = () => {
    if(friendUID.trim()) {
        onAddFriend(friendUID.trim());
        setFriendUID('');
    }
  };

  return (
    <Card className="bg-gradient-to-b from-white/5 to-transparent border-white/10 mt-3">
        <CardContent className="p-4">
            <div className="flex justify-between items-center">
                <div className="flex gap-4 items-center">
                    <Avatar className="h-16 w-16 rounded-xl border-2 border-white/5">
                        {avatarImg && <AvatarImage src={avatarImg.imageUrl} alt="profile avatar" />}
                        <AvatarFallback className="rounded-xl bg-primary/20">{user.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                        <h2 className="font-black text-xl text-white">{user.name}</h2>
                        <p className="text-xs text-muted-foreground font-mono">UID: {user.uid}</p>
                    </div>
                </div>
                <div>
                    <Button variant="secondary" onClick={onBack}>Back</Button>
                </div>
            </div>

            <div className="flex gap-3 mt-4">
                <StatCard icon={<UserIcon className="w-3 h-3"/>} label="Games" value={user.games} />
                <StatCard icon={<Check className="w-3 h-3"/>} label="Wins" value={user.wins} />
                <StatCard icon={<Swords className="w-3 h-3"/>} label="Captures" value={user.captures} />
            </div>

            <div className="mt-4">
                <h3 className="font-bold text-white mb-2">Friends (add by UID)</h3>
                <div className="flex gap-2">
                    <Input
                        id="friendUID"
                        placeholder="Friend UID"
                        value={friendUID}
                        onChange={(e) => setFriendUID(e.target.value)}
                        className="bg-black/20 border-white/10"
                    />
                    <Button onClick={handleAddFriend} className="bg-accent text-accent-foreground font-bold">Add</Button>
                </div>
                <div id="friendsList" className="mt-3 space-y-1">
                    {user.friends.length > 0 ? user.friends.map(fid => {
                        const friend = allUsers[fid];
                        return (
                            <div key={fid} className="p-2 bg-white/5 rounded-md text-sm text-muted-foreground flex justify-between items-center">
                                <span>{friend ? `${friend.name} (Score: ${friend.score})` : 'Unknown User'}</span>
                                <span className="text-xs font-mono">{fid}</span>
                            </div>
                        );
                    }) : (
                        <p className="text-sm text-muted-foreground text-center p-4">No friends yet. Add one above!</p>
                    )}
                </div>
            </div>
        </CardContent>
    </Card>
  );
}
