"use client";

import { useState } from 'react';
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
import { Check, Mail, ServerCrash, UserPlus } from 'lucide-react';
import { useUserStore } from '@/hooks/use-user-store';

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
                            placeholder="UXXXXXXXX"
                            value={friendUID}
                            onChange={(e) => setFriendUID(e.target.value)}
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
}

export function FriendsListModal({ isOpen, onClose }: FriendsListModalProps) {
    const { users, currentUser } = useUserStore();
    const avatarImg = PlaceHolderImages.find(p => p.id === 'avatar');

    const friends = currentUser?.friends.map(fid => users[fid]).filter(Boolean) || [];
    
    // Mock online status
    const getOnlineStatus = (uid: string) => parseInt(uid.replace('U',''), 36) % 2 === 0;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md bg-card border-border">
                <DialogHeader>
                    <DialogTitle>Online Friends</DialogTitle>
                </DialogHeader>
                <div className="mt-4 max-h-[60vh] overflow-y-auto pr-2 space-y-2">
                    {friends.length > 0 ? friends.map(friend => (
                        <div key={friend.uid} className="flex items-center justify-between p-2 rounded-lg bg-white/5">
                            <div className="flex items-center gap-3">
                                <Avatar className="h-10 w-10 rounded-lg">
                                    {avatarImg && <AvatarImage src={avatarImg.imageUrl} alt={friend.name} />}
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
                            <Button size="sm" disabled={!getOnlineStatus(friend.uid)}>Invite</Button>
                        </div>
                    )) : (
                        <p className="text-muted-foreground text-center py-8">You haven't added any friends yet.</p>
                    )}
                </div>
                <DialogFooter>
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
  // In a real app, these would come from a backend or state management
  const mockRequests = [
    { uid: 'UX12345', name: 'GamerGirl92' },
    { uid: 'UY67890', name: 'LudoKing' },
  ];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Mail/> Mailbox</DialogTitle>
          <DialogDescription>
            Here are your pending friend requests.
          </DialogDescription>
        </DialogHeader>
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
              <p>No new mail.</p>
            </div>
          )}
        </div>
         <DialogFooter>
            <Button variant="outline" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface RankModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function RankModal({ isOpen, onClose }: RankModalProps) {
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md bg-card border-border">
                <DialogHeader>
                    <DialogTitle>Rank System</DialogTitle>
                    <DialogDescription>
                        This feature is coming soon! Climb the ranks and become a Ludo legend.
                    </DialogDescription>
                </DialogHeader>
                <div className="text-center py-8 text-muted-foreground">
                    <p>🏆</p>
                    <p>Feature Under Construction</p>
                </div>
                <DialogFooter>
                    <Button onClick={onClose}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}