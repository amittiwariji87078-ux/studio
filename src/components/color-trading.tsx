'use client';
import { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useUserStore } from '@/hooks/use-user-store';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { ColorTradingStatus } from '@/lib/types';
import { Gem, BadgePercent } from 'lucide-react';

const COLORS = [
  { name: 'Red', multiplier: 2, className: 'bg-red-500' },
  { name: 'Green', multiplier: 2, className: 'bg-green-500' },
  { name: 'Purple', multiplier: 14, className: 'bg-purple-500' },
];

export default function ColorTrading() {
  const { currentUser, updateUser } = useUserStore();
  const [bets, setBets] = useState<Record<string, number>>({ Red: 0, Green: 0, Purple: 0 });
  const [status, setStatus] = useState<ColorTradingStatus>('betting');
  const [countdown, setCountdown] = useState(30);
  const [winningColor, setWinningColor] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const startCountdown = () => {
    setStatus('betting');
    setWinningColor(null);
    let count = 30;
    setCountdown(count);
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      count--;
      setCountdown(count);
      if (count <= 0) {
        clearInterval(intervalRef.current!);
        spinWheel();
      }
    }, 1000);
  };

  useEffect(() => {
    startCountdown();
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const spinWheel = () => {
    setStatus('spinning');
    const rand = Math.random() * 100;
    const winner = rand < 2 ? 'Purple' : rand < 51 ? 'Red' : 'Green';
    
    setTimeout(() => {
      setWinningColor(winner);
      setStatus('finished');
      
      let totalWinnings = 0;
      const winningBet = bets[winner];
      if (winningBet > 0) {
        const colorInfo = COLORS.find(c => c.name === winner)!;
        totalWinnings = winningBet * colorInfo.multiplier;
        if(currentUser) {
            updateUser(currentUser.uid, { score: currentUser.score + totalWinnings });
        }
        toast({ title: "You Won!", description: `You won ${totalWinnings} coins on ${winner}!` });
      } else if (Object.values(bets).some(b => b > 0)) {
        toast({ title: "You Lost", description: "Better luck next time!", variant: 'destructive' });
      }
      
      setBets({ Red: 0, Green: 0, Purple: 0 });
      setTimeout(startCountdown, 5000);
    }, 3000);
  };

  const handleBet = (color: string, amount: number) => {
    if (!currentUser || status !== 'betting') return;
    if (currentUser.score < amount) {
      toast({ title: 'Not enough coins!', variant: 'destructive' });
      return;
    }
    updateUser(currentUser.uid, { score: currentUser.score - amount });
    setBets(prev => ({ ...prev, [color]: prev[color] + amount }));
  };

  return (
    <div className="p-4 bg-black/20 rounded-lg">
       <div className="relative h-24 bg-gray-800/50 rounded-lg flex items-center justify-center overflow-hidden mb-4 border border-white/10">
            {status === 'betting' && <h2 className="text-2xl font-black text-white">Place your bets! Ends in {countdown}s</h2>}
            {status === 'spinning' && <div className="text-2xl font-black text-white animate-pulse">Spinning...</div>}
            {status === 'finished' && (
                <div className="text-center">
                    <h2 className="text-2xl font-black text-white">Winner is {winningColor}!</h2>
                    <p className="text-sm text-muted-foreground">Next round in 5s...</p>
                </div>
            )}
        </div>

      <div className="grid grid-cols-3 gap-4">
        {COLORS.map(color => (
          <div key={color.name} className={cn("p-4 rounded-lg flex flex-col items-center gap-2 border-2", status === 'finished' && winningColor === color.name ? 'border-yellow-400' : 'border-transparent', color.className)}>
            <div className="text-center text-white font-bold">
                 {color.name === 'Purple' ? <Gem/> : <BadgePercent />}
                <p>{color.name}</p>
                <p className="text-xs">x{color.multiplier}</p>
            </div>
            <p className="text-white font-bold text-sm">Bet: {bets[color.name]}</p>
            <div className="flex gap-1">
                {[10, 100, 1000].map(amount => (
                    <Button key={amount} size="sm" variant="secondary" className="h-6 px-2 text-xs" onClick={() => handleBet(color.name, amount)} disabled={status !== 'betting'}>
                        +{amount}
                    </Button>
                ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
