"use client";

import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Users, Bot, Gamepad, Crown, UserPlus } from 'lucide-react';

interface LobbyProps {
  onStartGame: (mode: 'computer' | 'pass-n-play') => void;
  onShowProfile: () => void;
  onShowLeaderboard: () => void;
  onShowCreateAccount: () => void;
}

const LobbyButton = ({ children, ...props }: React.ComponentProps<typeof Button>) => (
    <Button 
        variant="default"
        className="h-auto w-full text-center font-black text-sm text-accent-foreground bg-gradient-to-b from-accent to-yellow-600 shadow-lg shadow-black/40 hover:from-yellow-500 hover:to-yellow-700 transition-all duration-300"
        {...props}
    >
        {children}
    </Button>
);

export default function Lobby({ onStartGame, onShowProfile, onShowLeaderboard, onShowCreateAccount }: LobbyProps) {
    const bannerImg = PlaceHolderImages.find(p => p.id === 'banner');

    return (
        <Card className="bg-gradient-to-b from-white/5 to-transparent border-white/10">
            <CardContent className="p-4">
                <div className="flex gap-4 items-center">
                    {bannerImg && (
                        <Image
                            src={bannerImg.imageUrl}
                            width={64}
                            height={64}
                            alt="banner"
                            className="rounded-lg"
                            data-ai-hint={bannerImg.imageHint}
                        />
                    )}
                    <div className="flex-1">
                        <h2 className="font-black text-lg text-white">LUDO ARENA</h2>
                        <p className="text-xs text-muted-foreground">Play with friends or vs Computer</p>
                    </div>
                    <div>
                        <Button variant="secondary" onClick={onShowProfile}>Profile</Button>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4">
                    <LobbyButton disabled>
                        PLAY ONLINE
                        <small className="block font-normal text-black/60 text-[10px]">Coming Soon</small>
                    </LobbyButton>
                    <LobbyButton disabled>
                        PLAY WITH FRIENDS
                        <small className="block font-normal text-black/60 text-[10px]">Coming Soon</small>
                    </LobbyButton>
                    <LobbyButton onClick={() => onStartGame('computer')}>
                        <Bot className="mr-2" />
                        COMPUTER (CPU)
                    </LobbyButton>
                    <LobbyButton onClick={() => onStartGame('pass-n-play')}>
                        <Gamepad className="mr-2"/>
                        PASS N PLAY
                    </LobbyButton>
                </div>

                <div className="flex gap-3 mt-3">
                    <LobbyButton onClick={onShowLeaderboard} className="flex-1">
                        <Crown className="mr-2" />
                        LEADERBOARD
                    </LobbyButton>
                    <LobbyButton onClick={onShowCreateAccount} className="flex-1">
                        <UserPlus className="mr-2" />
                        CREATE ACCOUNT
                    </LobbyButton>
                </div>

                <p className="text-xs text-muted-foreground mt-4 text-center">
                    Tip: Create an account to save stats and appear on the leaderboard.
                </p>
            </CardContent>
        </Card>
    );
}
