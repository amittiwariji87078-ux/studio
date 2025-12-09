'use client';

import { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { MessageCircle, Paperclip, Send, Crown, UserPlus } from 'lucide-react';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import type { User } from '@/lib/types';
import { playerColorCSS } from '@/lib/game-constants';
import { cn } from '@/lib/utils';

interface FriendLobbyProps {
    currentUser: User;
    onStartGame: (mode: 'computer' | 'pass-n-play') => void;
    onLeave: () => void;
}

// Mock data for lobby players
const lobbyPlayers: (User | null)[] = [
    { uid: '1', name: 'Aditya', avatar: 'https://i.pravatar.cc/150?u=1', score: 1200, games: 10, wins: 5, captures: 15, friends: [], stars: 5, protectionStars: 0, membership: { type: 'monthly', expiresAt: Date.now() + 1000000000 } },
    { uid: '2', name: 'Rohan', avatar: 'https://i.pravatar.cc/150?u=2', score: 1100, games: 8, wins: 4, captures: 10, friends: [], stars: 3, protectionStars: 0 },
    null,
    null
];
const lobbyLeaderId = '1';

// Mock chat messages
interface ChatMessage {
    user: string;
    message: string;
    color: string;
}

export default function FriendLobby({ currentUser, onStartGame, onLeave }: FriendLobbyProps) {
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
        { user: 'Aditya', message: 'Hey everyone! Ready to play?', color: 'golden-name' },
        { user: 'Rohan', message: 'Yep, let\'s do this!', color: 'text-blue-400' },
    ]);
    const [chatInput, setChatInput] = useState('');

    const handleSendMessage = () => {
        if (chatInput.trim()) {
            const newMessage: ChatMessage = {
                user: currentUser.name,
                message: chatInput,
                color: 'text-green-400', // Assuming current user is green for mock
            };
            setChatMessages([...chatMessages, newMessage]);
            setChatInput('');
        }
    };

    return (
        <div className="flex flex-col h-full p-2 space-y-3">
            {/* Header Buttons */}
            <div className="flex justify-between items-center">
                <Button variant="destructive" size="sm" onClick={onLeave}>Exit</Button>
                <h1 className="text-xl font-black text-accent">Friend Lobby</h1>
                <Button variant="secondary" size="sm">Online Players</Button>
            </div>

            {/* Player Slots */}
            <div className="grid grid-cols-2 gap-3">
                {lobbyPlayers.map((player, index) => {
                     const hasMembership = player?.membership && player.membership.expiresAt > Date.now();
                     return (
                        <Card key={index} className="p-3 bg-white/5 border-white/10 flex flex-col items-center justify-center text-center h-28">
                            {player ? (
                                <>
                                    <div className="relative">
                                        <Avatar className="w-12 h-12 rounded-lg border-2" style={{ borderColor: playerColorCSS[Object.keys(playerColorCSS)[index]] }}>
                                            <AvatarImage src={player.avatar} />
                                            <AvatarFallback>{player.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                        {player.uid === lobbyLeaderId && (
                                            <Crown className="absolute -top-2 -right-2 w-5 h-5 text-yellow-400" />
                                        )}
                                    </div>
                                    <p className={cn("font-bold mt-2 truncate", hasMembership ? 'golden-name' : 'text-white')}>{player.name}</p>
                                    <p className="text-xs text-muted-foreground">Score: {player.score}</p>
                                </>
                            ) : (
                                <div className="flex flex-col items-center justify-center">
                                    <Button variant="ghost" size="icon" className="w-12 h-12 rounded-full bg-white/5 hover:bg-white/10">
                                        <UserPlus className="w-6 h-6 text-muted-foreground" />
                                    </Button>
                                    <p className="text-sm text-muted-foreground mt-2">Invite Player</p>
                                </div>
                            )}
                        </Card>
                     )
                })}
            </div>

            {/* Game Mode Buttons */}
            <div className="grid grid-cols-1 gap-3">
                <Button className="font-bold w-full" onClick={() => onStartGame('computer')}>Rank Ludo Match</Button>
            </div>

            {/* Chat Box */}
            <Card className="flex-grow flex flex-col bg-black/20 border-white/10">
                <div className="p-2 border-b border-white/10">
                    <h3 className="font-bold text-white flex items-center gap-2"><MessageCircle className="w-4 h-4"/> Chat</h3>
                </div>
                <div className="flex-grow p-2 space-y-2 overflow-y-auto text-sm">
                    {chatMessages.map((msg, index) => (
                        <p key={index}><strong className={msg.color}>{msg.user}:</strong> {msg.message}</p>
                    ))}
                </div>
                <div className="p-2 flex gap-2 border-t border-white/10">
                    <Button variant="ghost" size="icon"><Paperclip /></Button>
                    <Input 
                        placeholder="Type a message..." 
                        className="bg-black/30"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    />
                    <Button onClick={handleSendMessage}><Send /></Button>
                </div>
            </Card>
        </div>
    );
}
