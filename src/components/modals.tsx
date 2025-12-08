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
                    <DialogTitle>Add a Friend</DialogTitle>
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
