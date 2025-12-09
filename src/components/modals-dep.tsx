'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import type { User, SpinWheelItem } from '@/lib/types';
import { Coins, Sparkles, Star, Dices, Zap, ShieldCheck } from 'lucide-react';
import { useUserStore } from '@/hooks/use-user-store';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

const getIconForItem = (item: SpinWheelItem) => {
    switch (item.type) {
        case 'coins':
            return <Coins className={cn("w-8 h-8", item.isGrand ? 'text-yellow-300' : 'text-yellow-500')} />;
        case 'lifeline':
            if (item.value === 'extra_move') return <Zap className="w-8 h-8 text-yellow-400" />;
            if (item.value === 'shield') return <ShieldCheck className="w-8 h-8 text-green-400" />;
            if (item.value === 'extra_roll') return <Dices className="w-8 h-8 text-purple-400" />;
            return <Star className="w-8 h-8 text-gray-400" />;
        case 'token-skin':
            if (item.value === 'king') return <Image src="https://i.ibb.co/JqDgv7w/rank-4-master.png" alt="King Token" width={32} height={32} />;
            if (item.value === 'diamond') return <Image src="https://i.ibb.co/fX7Hrtk/rank-5-supermaster.png" alt="Diamond Token" width={32} height={32} />;
            return <Star className="w-8 h-8 text-gray-400" />;
        case 'effect':
            return <Sparkles className="w-8 h-8 text-orange-400" />;
        default:
            return <Star className="w-8 h-8 text-gray-400" />;
    }
};

const spinItems: SpinWheelItem[] = [
    { type: 'coins', value: 100, label: '100 Coins' },
    { type: 'lifeline', value: 'extra_move', label: 'Extra Move' },
    { type: 'token-skin', value: 'king', label: 'King Token', isGrand: true },
    { type: 'coins', value: 500, label: '500 Coins' },
    { type: 'lifeline', value: 'shield', label: 'Shield' },
    { type: 'effect', value: 'fire_effect', label: 'Fire Effect', isGrand: true },
    { type: 'coins', value: 200, label: '200 Coins' },
    { type: 'lifeline', value: 'extra_roll', label: 'Extra Roll' },
    { type: 'token-skin', value: 'diamond', label: 'Diamond Token', isGrand: true },
     { type: 'coins', value: 1000, label: '1000 Coins', isGrand: true },
];

interface SpinWheelModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSpin: (cost: number) => boolean;
    currentUser: User | null;
}

export function SpinWheelModal({ isOpen, onClose, onSpin, currentUser }: SpinWheelModalProps) {
    const [isSpinning, setIsSpinning] = useState(false);
    const [resultIndex, setResultIndex] = useState<number | null>(null);
    const [rotation, setRotation] = useState(0);
    const { updateUser } = useUserStore();
    const { toast } = useToast();

    const handleSpin = (cost: number, spins: number) => {
        if (!currentUser || isSpinning) return;
        if (!onSpin(cost)) return;

        setIsSpinning(true);
        const spinsCount = 360 * (spins > 1 ? 5 : 3); // More spins for 10x
        const finalIndex = Math.floor(Math.random() * spinItems.length);
        const segmentAngle = 360 / spinItems.length;
        const finalRotation = spinsCount + (360 - (finalIndex * segmentAngle)) - (segmentAngle / 2);
        
        setRotation(prev => prev + finalRotation);
        setResultIndex(finalIndex);

        setTimeout(() => {
            const reward = spinItems[finalIndex];
            let updatedData: Partial<User> = {};
            
            if (reward.type === 'coins') {
                updatedData.score = (currentUser.score || 0) + reward.value;
            } else if (reward.type === 'lifeline') {
                const newLifelines = { ...currentUser.lifelines };
                if (reward.value === 'extra_move') newLifelines.extraMoves++;
                if (reward.value === 'shield') newLifelines.shields++;
                if (reward.value === 'extra_roll') newLifelines.extraRolls++;
                updatedData.lifelines = newLifelines;
            } else if (reward.type === 'token-skin' || reward.type === 'effect') {
                const inventory = currentUser.inventory || [];
                if (!inventory.includes(reward.value as any)) {
                    updatedData.inventory = [...inventory, reward.value as any];
                }
            }
            
            updateUser(currentUser.uid, updatedData);

            toast({
                title: "You Won!",
                description: `You received: ${reward.label}`,
            });
            
            setIsSpinning(false);
        }, 4000); // Wait for animation to finish
    };
    
    const wheelAngle = 360 / spinItems.length;

    return (
         <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md bg-card border-border">
                <DialogHeader>
                    <DialogTitle>Spin the Wheel!</DialogTitle>
                </DialogHeader>
                <div className="relative my-8 flex items-center justify-center">
                    <div className="absolute w-0 h-0 border-l-8 border-l-transparent border-r-8 border-r-transparent border-t-[16px] border-t-red-500 -top-4 z-10" />
                    <div 
                        className="w-72 h-72 rounded-full border-8 border-yellow-400 bg-blue-900/50 shadow-inner overflow-hidden transition-transform duration-[4000ms] ease-out" 
                        style={{ transform: `rotate(${rotation}deg)` }}
                    >
                        {spinItems.map((item, index) => (
                            <div 
                                key={index} 
                                className="absolute w-1/2 h-1/2 origin-bottom-right" 
                                style={{ transform: `rotate(${index * wheelAngle}deg)` }}
                            >
                                <div 
                                    className={cn(
                                        "w-full h-full text-center text-xs flex flex-col items-center justify-center font-bold", 
                                        index % 2 === 0 ? 'bg-blue-800/50' : 'bg-purple-800/50'
                                    )} 
                                    style={{ clipPath: `polygon(0 0, 100% 0, 100% 100%, 0 100%)`}}
                                >
                                    <div className="transform-gpu" style={{ transform: `rotate(${-90 + wheelAngle/2}deg) translate(25%, -100%)`}}>
                                       {getIconForItem(item)}
                                        <span className={cn("mt-1 text-white", item.isGrand && "text-yellow-300 font-black")}>{item.label}</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
                 <DialogFooter>
                    <Button onClick={() => handleSpin(100, 1)} disabled={isSpinning}>Spin x1 (100 Coins)</Button>
                    <Button onClick={() => handleSpin(1000, 10)} disabled={isSpinning}>Spin x10 (1000 Coins)</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
