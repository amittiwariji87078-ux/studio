'use client';
import { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useUserStore } from '@/hooks/use-user-store';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { AviatorStatus } from '@/lib/types';
import { History } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

interface AviatorGameProps {
    playSound: (type: 'win' | 'error') => void;
}

const HelicopterIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" {...props}>
        <g className="rotor">
            <path d="M100 80 L100 20" stroke="gray" strokeWidth="4" />
            <path d="M40 15 H 160" stroke="darkgray" strokeWidth="8" />
        </g>
        <path d="M175 100 L110 100 Q 90 100 80 120 L 70 140 H 50 L 60 120 Q 70 100 90 100 L 30 100 Q 10 100 10 80 V 70 Q 10 50 30 50 L 90 50 Q 70 50 60 70 L 50 90 H 70 L 80 70 Q 90 50 110 50 L 175 50" fill="#f39c12"/>
        <path d="M175 100 L 190 95 V 55 L 175 50 Z" fill="#e67e22"/>
        <path d="M30 140 H 70" stroke="#7f8c8d" strokeWidth="6" />
        <path d="M35 140 V 150 M65 140 V 150" stroke="#7f8c8d" strokeWidth="6" />
    </svg>
);


export default function AviatorGame({ playSound }: AviatorGameProps) {
  const { currentUser, updateUser } = useUserStore();
  const { toast } = useToast();
  const [betAmount, setBetAmount] = useState(10);
  const [status, setStatus] = useState<AviatorStatus>('waiting');
  const [multiplier, setMultiplier] = useState(1.0);
  const [hasBet, setHasBet] = useState(false);
  const [countdown, setCountdown] = useState(10);
  const [history, setHistory] = useState<number[]>([]);
  const gameIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const startCountdown = () => {
    setStatus('betting');
    setMultiplier(1.0);
    setHasBet(false);
    let count = 10;
    setCountdown(count);
    if(countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    countdownIntervalRef.current = setInterval(() => {
      count--;
      setCountdown(count);
      if (count <= 0) {
        clearInterval(countdownIntervalRef.current!);
        startGame();
      }
    }, 1000);
  };
  
  useEffect(() => {
    startCountdown();
    return () => {
        if(gameIntervalRef.current) clearInterval(gameIntervalRef.current);
        if(countdownIntervalRef.current) clearInterval(countdownIntervalRef.current);
    }
  }, []);

  const startGame = () => {
    setStatus('playing');
    const crashMultiplier = 1 + Math.pow(Math.random(), 4) * 10;
    
    gameIntervalRef.current = setInterval(() => {
      setMultiplier(m => {
        const newMultiplier = m * 1.005; // Slower multiplier
        if (newMultiplier >= crashMultiplier) {
          clearInterval(gameIntervalRef.current!);
          setStatus('crashed');
          setHistory(prev => [crashMultiplier, ...prev].slice(0, 10));
          if (hasBet) {
            playSound('error');
            toast({ title: "You Lost!", description: `The plane crashed at ${crashMultiplier.toFixed(2)}x. You lost ${betAmount} coins.`, variant: 'destructive' });
          }
          setTimeout(startCountdown, 3000);
          return crashMultiplier;
        }
        return newMultiplier;
      });
    }, 50);
  };

  const handleBet = () => {
    if (!currentUser || currentUser.score < betAmount) {
      toast({ title: "Not enough coins!", variant: 'destructive' });
      return;
    }
    updateUser(currentUser.uid, { score: currentUser.score - betAmount });
    setHasBet(true);
    toast({ title: "Bet Placed!", description: `You bet ${betAmount} coins.` });
  };

  const handleCashOut = () => {
    if (!currentUser || !hasBet) return;
    const winnings = Math.floor(betAmount * multiplier);
    updateUser(currentUser.uid, { score: currentUser.score + winnings });
    playSound('win');
    toast({ title: "Congratulations!", description: `You won ${winnings} coins at ${multiplier.toFixed(2)}x!` });
    setHasBet(false);
  };

  const planePosition = {
    left: `${Math.min(90, (multiplier - 1) * 5)}%`,
    bottom: `${Math.min(80, (multiplier - 1) * 15)}%`
  };

  return (
    <div className="p-4 bg-black/20 rounded-lg">
       <div className="flex justify-end mb-2">
         <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="text-xs text-muted-foreground"><History className="mr-1 h-4 w-4"/> View History</Button>
          </PopoverTrigger>
          <PopoverContent className="w-48 p-2">
            <div className="text-center text-xs font-bold mb-2">Last 10 Crashes</div>
            <div className="flex flex-wrap gap-2 justify-center">
              {history.map((h, i) => (
                <span key={i} className={cn("font-bold text-xs p-1 rounded-sm", h < 2 ? 'text-red-400' : h < 5 ? 'text-yellow-400' : 'text-green-400')}>{h.toFixed(2)}x</span>
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </div>

      <div className="relative h-60 bg-gradient-to-t from-green-900/50 via-sky-800/60 to-blue-900/70 rounded-lg flex items-center justify-center overflow-hidden mb-4 border border-white/10">
        {/* Ground */}
        <div className="absolute bottom-0 left-0 w-full h-1/4 bg-green-700/40" />

        {status === 'betting' && (
             <div className="text-center z-10">
                <h2 className="text-6xl font-black text-white drop-shadow-lg">{countdown}</h2>
                <HelicopterIcon className="absolute w-20 h-20 bottom-1 left-2 transform-gpu -rotate-12" />
            </div>
        )}
        {status === 'crashed' && (
            <div className="text-center z-10">
                 <h2 className="text-4xl font-black text-white">Crashed @ {multiplier.toFixed(2)}x</h2>
            </div>
        )}
        {status === 'waiting' && (
             <div className="text-center z-10">
                <h2 className="text-4xl font-black text-white">Waiting...</h2>
            </div>
        )}

        {status === 'playing' && (
            <>
                 <HelicopterIcon 
                    className="absolute w-20 h-20 transition-all duration-100" 
                    style={{ 
                        ...planePosition,
                        transform: 'rotate(-15deg)'
                    }} 
                />
                <p className="text-6xl font-black text-white z-10 drop-shadow-lg">{multiplier.toFixed(2)}x</p>
            </>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex flex-col gap-2">
           <Input 
                type="number"
                value={betAmount}
                onChange={e => setBetAmount(Math.max(10, parseInt(e.target.value) || 10))}
                className="bg-black/30 text-center font-bold text-lg"
                disabled={status !== 'betting'}
            />
             <Button
                onClick={handleBet}
                disabled={status !== 'betting' || hasBet}
                className="font-bold text-base"
            >
                {hasBet ? 'Bet Placed' : 'Place Bet'}
            </Button>
        </div>
        <Button
            onClick={handleCashOut}
            disabled={status !== 'playing' || !hasBet}
            className="font-bold text-base h-full bg-green-600 hover:bg-green-700"
        >
            Cash Out ({ (betAmount * multiplier).toFixed(0) } coins)
        </Button>
      </div>
    </div>
  );
}
