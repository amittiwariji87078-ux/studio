'use client';

import { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Input } from './ui/input';
import { MessageCircle, Paperclip, Send, Crown, UserPlus } from 'lucide-react';
import type { User } from '@/lib/types';
import { playerColorCSS } from '@/lib/game-constants';
import { cn } from '@/lib/utils';
import { useUserStore } from '@/hooks/use-user-store';

interface FriendLobbyProps {
    currentUser: User;
    lobbyPlayers: (User | null)[];
    onStartGame: (mode: 'computer' | 'pass-n-play') => void;
    onLeave: () => void;
    onInvite: (user: User) => void;
    onRemovePlayer: (playerIndex: number) => void;
}

// Mock chat messages
interface ChatMessage {
    user: string;
    message: string;
    color: string;
}

export default function FriendLobby({ currentUser, lobbyPlayers, onStartGame, onLeave, onInvite, onRemovePlayer }: FriendLobbyProps) {
    const { users } = useUserStore();
    const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
        { user: 'Aditya', message: 'Hey everyone! Ready to play?', color: 'golden-name' },
        { user: 'Rohan', message: 'Yep, let\'s do this!', color: 'text-blue-400' },
    ]);
    const [chatInput, setChatInput] = useState('');
    const [isInviteModalOpen, setInviteModalOpen] = useState(false);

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

    const lobbyLeaderId = lobbyPlayers.find(p => p !== null)?.uid;
    const friends = currentUser?.friends.map(fid => users[fid]).filter(Boolean) || [];
    const getOnlineStatus = (uid: string) => parseInt(uid.replace(/\D/g,''), 10) % 2 === 0;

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
                        <Card key={index} className="p-3 bg-white/5 border-white/10 flex flex-col items-center justify-center text-center h-28 relative">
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
                                    <p className={cn("font-bold mt-2 truncate w-20", hasMembership ? 'golden-name' : 'text-white')}>{player.name}</p>
                                    <p className="text-xs text-muted-foreground">Score: {player.score}</p>
                                    {currentUser.uid === lobbyLeaderId && player.uid !== currentUser.uid && (
                                        <Button variant="destructive" size="sm" className="absolute top-1 right-1 h-6 px-2 text-xs" onClick={() => onRemovePlayer(index)}>X</Button>
                                    )}
                                </>
                            ) : (
                                <div className="flex flex-col items-center justify-center">
                                    <Button variant="ghost" size="icon" className="w-12 h-12 rounded-full bg-white/5 hover:bg-white/10" onClick={() => setInviteModalOpen(true)}>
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
            
            {/* Invite Friend Modal */}
            {isInviteModalOpen && (
                <div className="absolute inset-0 bg-black/80 z-30 flex items-center justify-center">
                    <Card className="w-full max-w-sm bg-card border-border">
                        <div className="p-4">
                            <h3 className="font-bold text-white mb-3">Invite a Friend</h3>
                            <div className="max-h-60 overflow-y-auto space-y-2">
                                {friends.map(friend => (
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
                                        <Button size="sm" disabled={!getOnlineStatus(friend.uid) || lobbyPlayers.some(p => p?.uid === friend.uid)} onClick={() => { onInvite(friend); setInviteModalOpen(false); }}>Invite</Button>
                                    </div>
                                ))}
                            </div>
                            <Button variant="outline" className="w-full mt-4" onClick={() => setInviteModalOpen(false)}>Close</Button>
                        </div>
                    </Card>
                </div>
            )}
        </div>
    );
}
