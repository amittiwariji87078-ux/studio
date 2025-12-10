"use client";

import { Bot, Gamepad, User, Users, Swords } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "./ui/dialog";

interface GameModesProps {
    onStartGame: (mode: 'computer' | 'pass-n-play', numPlayers?: 2 | 3 | 4, teamConfig?: '1v1' | '1v3' | '2v2') => void;
    onFriendLobbyClick: () => void;
}

const GameModeButton = ({ children, className, ...props }: React.ComponentProps<typeof Button>) => (
    <Button
        className={cn("h-auto w-full text-center font-black text-sm flex-col gap-1 text-accent-foreground bg-gradient-to-b from-accent to-yellow-600 shadow-lg shadow-black/40 hover:from-yellow-500 hover:to-yellow-700 transition-all duration-300 py-3", className)}
        {...props}
    >
        {children}
    </Button>
);

export default function GameModes({ onStartGame, onFriendLobbyClick }: GameModesProps) {
    return (
        <div className="mt-8 grid grid-cols-2 gap-4">
            <Dialog>
                <DialogTrigger asChild>
                    <GameModeButton className="bg-gradient-to-b from-purple-500 to-purple-700 hover:from-purple-600 hover:to-purple-800">
                        <Bot className="h-5 w-5" />
                        Rank Match
                    </GameModeButton>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md bg-card border-border">
                    <DialogHeader>
                        <DialogTitle>Select Rank Match Mode</DialogTitle>
                        <DialogDescription>Choose how you want to play.</DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-3 py-4">
                        <Button size="lg" className="font-bold text-base" onClick={() => onStartGame('computer', undefined, '1v1')}>
                            <User className="mr-2"/> 1 vs 1
                        </Button>
                         <Button size="lg" className="font-bold text-base" onClick={() => onStartGame('computer', undefined, '1v3')}>
                            <Users className="mr-2"/> 1 vs 3
                        </Button>
                         <Button size="lg" className="font-bold text-base" onClick={() => onStartGame('computer', undefined, '2v2')}>
                            <Users className="mr-2"/> 2 vs 2
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
            <Dialog>
                <DialogTrigger asChild>
                    <GameModeButton>
                        <Gamepad className="h-5 w-5" />
                        Pass Play
                    </GameModeButton>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md bg-card border-border">
                    <DialogHeader>
                        <DialogTitle>Select Players</DialogTitle>
                        <DialogDescription>How many players will be playing?</DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col gap-3 py-4">
                        <Button size="lg" className="font-bold text-base" onClick={() => onStartGame('pass-n-play', 2)}>
                            <Users className="mr-2"/> 2 Players
                        </Button>
                         <Button size="lg" className="font-bold text-base" onClick={() => onStartGame('pass-n-play', 3)}>
                            <Users className="mr-2"/> 3 Players
                        </Button>
                         <Button size="lg" className="font-bold text-base" onClick={() => onStartGame('pass-n-play', 4)}>
                            <Users className="mr-2"/> 4 Players
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
             <div className="col-span-2">
                <Button className="font-bold w-full text-base" onClick={onFriendLobbyClick} variant="secondary">
                    <Users className="mr-2"/> Play with Friends
                </Button>
            </div>
        </div>
    );
}
