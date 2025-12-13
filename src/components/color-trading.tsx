'use client';
import { useState, useEffect, useRef } from 'react';
import { Button } from './ui/button';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { ColorTradingStatus } from '@/lib/types';
import { Gem, BadgePercent, History } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

const COLORS = [
  { name: 'Red', multiplier: 2, className: 'bg-red-500 hover:bg-red-600', icon: <BadgePercent /> },
  { name: 'Green', multiplier: 2, className: 'bg-green-500 hover:bg-green-600', icon: <BadgePercent /> },
  { name: 'Purple', multiplier: 14, className: 'bg-purple-500 hover:bg-purple-600', icon: <Gem /> },
];

const colorClasses: Record<string, string> = {
    Red: 'bg-red-500',
    Green: 'bg-green-500',
    Purple: 'bg-purple-500',
}

interface ColorTradingProps {
    balance: number;
    onBet: (amount: number, color: string) => boolean;
    onWin: (amount: number) => void;
    onLoss: (amount: number) => void;
}

export default function ColorTrading({ balance, onBet, onWin, onLoss }: ColorTradingProps) {
  const [bets, setBets] = useState<Record<string, number>>({ Red: 0, Green: 0, Purple: 0 });
  const [status, setStatus] = useState<ColorTradingStatus>('betting');
  const [countdown, setCountdown] = useState(15);
  const [winningColor, setWinningColor] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const startCountdown = () => {
    setStatus('betting');
    setWinningColor(null);
    let count = 15;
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
    const winner = rand < 4 ? 'Purple' : rand < 52 ? 'Red' : 'Green'; // ~4% purple, ~48% red, ~48% green
    
    setTimeout(() => {
      setWinningColor(winner);
      setHistory(prev => [winner, ...prev].slice(0, 10));
      setStatus('finished');
      
      const totalBetAmount = Object.values(bets).reduce((sum, b) => sum + b, 0);
      const winningBet = bets[winner];
      
      if (winningBet > 0) {
        const colorInfo = COLORS.find(c => c.name === winner)!;
        const totalWinnings = winningBet * colorInfo.multiplier;
        const netWin = totalWinnings - totalBetAmount;
        onWin(netWin); // We send the net win/loss to the parent
        toast({ title: "You Won!", description: `You won ${totalWinnings} coins on ${winner}!` });
      } else if (totalBetAmount > 0) {
        onLoss(totalBetAmount);
        toast({ title: "You Lost", description: "Better luck next time!", variant: 'destructive' });
      }
      
      setBets({ Red: 0, Green: 0, Purple: 0 });
      setTimeout(startCountdown, 5000);
    }, 3000);
  };

  const handleBet = (color: string, amount: number) => {
    if (status !== 'betting') return;
    if (onBet(amount, color)) {
        setBets(prev => ({ ...prev, [color]: (prev[color] || 0) + amount }));
    }
  };

  return (
    <div className="p-4 bg-black/20 rounded-lg">
      <div className="flex justify-end mb-2">
         <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="sm" className="text-xs text-muted-foreground"><History className="mr-1 h-4 w-4"/> View History</Button>
          </PopoverTrigger>
          <PopoverContent className="w-48 p-2">
             <div className="text-center text-xs font-bold mb-2">Last 10 Wins</div>
            <div className="flex flex-wrap gap-1 justify-center">
              {history.map((color, i) => (
                <div key={i} className={cn("w-4 h-4 rounded-full", colorClasses[color])} />
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </div>

       <div className="relative h-20 bg-gray-800/50 rounded-lg flex items-center justify-center overflow-hidden mb-4 border border-white/10">
            {status === 'betting' && <h2 className="text-2xl font-black text-white">Place your bets! {countdown}s</h2>}
            {status === 'spinning' && <div className="text-2xl font-black text-white animate-pulse">Spinning...</div>}
            {status === 'finished' && (
                <div className="text-center">
                    <h2 className="text-2xl font-black text-white">Winner is {winningColor}!</h2>
                    <p className="text-sm text-muted-foreground">Next round in 5s...</p>
                </div>
            )}
        </div>

        <div className='flex justify-center items-start gap-3'>
            {COLORS.map(color => (
                <div key={color.name} className="flex-1 max-w-[120px]">
                    <button
                        className={cn(
                            "w-full h-20 rounded-lg flex flex-col items-center justify-center text-white font-bold transition-all duration-300",
                            color.className,
                            status === 'finished' && winningColor === color.name ? 'ring-4 ring-yellow-400' : 'ring-0',
                            status !== 'betting' && 'opacity-70'
                        )}
                        onClick={() => handleBet(color.name, 10)} // Default bet of 10
                        disabled={status !== 'betting'}
                    >
                        <div className="scale-110">{color.icon}</div>
                        <p className="text-sm">x{color.multiplier}</p>
                    </button>
                    <p className="text-center text-white font-bold text-sm mt-1">Bet: {bets[color.name]}</p>
                </div>
            ))}
        </div>

        <div className="flex justify-center gap-2 mt-3">
            {[10, 50, 100, 1000].map(amount => (
                <Button key={amount} size="sm" variant="secondary" className="h-8 px-3 text-xs" onClick={() => {
                    const lastBetColor = Object.keys(bets).find(k => bets[k] > 0) || 'Red'; 
                    handleBet(lastBetColor, amount);
                }} disabled={status !== 'betting'}>
                    +{amount}
                </Button>
            ))}
             <Button size="sm" variant="destructive" className="h-8 px-3 text-xs" onClick={() => {
                 // Clearing bets should refund the money to the mini-game wallet
                 const totalBet = Object.values(bets).reduce((a,b) => a + b, 0);
                 if (totalBet > 0) {
                    onWin(totalBet); // 'Winning' the bet amount back to refund it
                 }
                 setBets({ Red: 0, Green: 0, Purple: 0 });
             }} disabled={status !== 'betting'}>
                Clear
            </Button>
        </div>
    </div>
  );
}
