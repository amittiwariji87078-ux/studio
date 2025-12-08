"use client";

import { Bot, Gamepad } from "lucide-react";
import { Button } from "./ui/button";
import { cn } from "@/lib/utils";

interface GameModesProps {
    onStartGame: (mode: 'computer' | 'pass-n-play') => void;
}

const GameModeButton = ({ children, className, ...props }: React.ComponentProps<typeof Button>) => (
    <Button
        className={cn("h-auto w-full text-center font-black text-lg text-accent-foreground bg-gradient-to-b from-accent to-yellow-600 shadow-lg shadow-black/40 hover:from-yellow-500 hover:to-yellow-700 transition-all duration-300 py-4", className)}
        {...props}
    >
        {children}
    </Button>
);

export default function GameModes({ onStartGame }: GameModesProps) {
    return (
        <div className="mt-8 grid grid-cols-2 gap-4">
            <GameModeButton onClick={() => onStartGame('computer')}>
                <Bot className="mr-2" />
                RANK LUDO MATCH
            </GameModeButton>
            <GameModeButton onClick={() => onStartGame('pass-n-play')}>
                <Gamepad className="mr-2" />
                PASS LUDO PLAY
            </GameModeButton>
        </div>
    );
}
