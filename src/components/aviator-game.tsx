'use client';
import { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useUserStore } from '@/hooks/use-user-store';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { AviatorStatus } from '@/lib/types';
import { Plane } from 'lucide-react';

export default function AviatorGame() {
  const { currentUser, updateUser } = useUserStore();
  const [betAmount, setBetAmount] = useState(10);
  const [status, setStatus] = useState<AviatorStatus>('waiting');
  const [multiplier, setMultiplier] = useState(1.0);
  const [hasBet, setHasBet] = useState(false);
  const [countdown, setCountdown] = useState(5);
  const gameIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const countdownIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const startCountdown = () => {
    setStatus('betting');
    setMultiplier(1.0);
    setHasBet(false);
    let count = 5;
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
        const newMultiplier = m * 1.01;
        if (newMultiplier >= crashMultiplier) {
          clearInterval(gameIntervalRef.current!);
          setStatus('crashed');
          if (hasBet) {
            toast({ title: "Crashed!", description: "You lost your bet.", variant: 'destructive' });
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
    toast({ title: "Cashed Out!", description: `You won ${winnings} coins!` });
    setHasBet(false);
  };

  const planePosition = {
    left: `${Math.min(90, (multiplier - 1) * 10)}%`,
    bottom: `${Math.min(80, (multiplier - 1) * 10)}%`
  };

  return (
    <div className="p-4 bg-black/20 rounded-lg">
      <div className="relative h-60 bg-gray-800/50 rounded-lg flex items-center justify-center overflow-hidden mb-4 border border-white/10">
        {status !== 'playing' && (
            <div className="text-center z-10">
                <h2 className="text-4xl font-black text-white">
                    {status === 'betting' && `Starts in ${countdown}s`}
                    {status === 'crashed' && `Crashed @ ${multiplier.toFixed(2)}x`}
                    {status === 'waiting' && 'Waiting...'}
                </h2>
            </div>
        )}
        {status === 'playing' && (
            <>
                 <Plane 
                    className="absolute text-white transition-all duration-100" 
                    style={{ 
                        ...planePosition,
                        transform: 'rotate(-45deg) scale(2)'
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
