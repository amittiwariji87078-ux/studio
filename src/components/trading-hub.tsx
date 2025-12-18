'use client';
import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
  DialogFooter
} from "@/components/ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { TrendingUp, X, Coins } from "lucide-react";
import AviatorGame from "./aviator-game";
import ColorTrading from "./color-trading";
import { useUserStore } from "@/hooks/use-user-store";
import { useToast } from "@/hooks/use-toast";
import { cn } from '@/lib/utils';

interface EarnEnjoyHubProps {
    isOpen: boolean;
    onClose: () => void;
    playSound: (type: 'win' | 'error') => void;
}

export default function EarnEnjoyHub({ isOpen, onClose, playSound }: EarnEnjoyHubProps) {
    const { currentUser, updateUser } = useUserStore();
    const { toast } = useToast();
    const [amount, setAmount] = useState(100);
    const [miniGameWallet, setMiniGameWallet] = useState(currentUser?.miniGameWallet || 0);

    useEffect(() => {
        setMiniGameWallet(currentUser?.miniGameWallet || 0);
    }, [currentUser?.miniGameWallet, isOpen]);


    const handleAddCoin = () => {
        if (!currentUser) return;
        if (currentUser.score < amount) {
            toast({ title: "Not enough coins in main balance!", variant: 'destructive'});
            return;
        }
        updateUser(currentUser.uid, {
            score: currentUser.score - amount,
            miniGameWallet: (currentUser.miniGameWallet || 0) + amount
        });
        setMiniGameWallet(prev => prev + amount);
        toast({ title: "Coins Added!", description: `${amount} coins moved to your mini-game wallet.`});
    };

    const handleWithdrawCoin = () => {
        if (!currentUser || miniGameWallet < amount) {
            toast({ title: "Not enough coins in mini-game wallet!", variant: 'destructive'});
            return;
        }
        updateUser(currentUser.uid, {
            score: currentUser.score + amount,
            miniGameWallet: miniGameWallet - amount
        });
        setMiniGameWallet(prev => prev - amount);
        toast({ title: "Coins Withdrawn!", description: `${amount} coins moved to your main balance.`});
    };
    
    const handleMiniGameBet = (betAmount: number): boolean => {
      if (!currentUser || miniGameWallet < betAmount) {
        toast({ title: "Not enough coins in mini-game wallet!", variant: 'destructive'});
        return false;
      }
      setMiniGameWallet(prev => prev - betAmount);
      // No need to call updateUser here, it's optimistic. Actual update happens on win/loss.
      return true;
    }

    const handleColorTradeBet = (betAmount: number, color: string): boolean => {
      if (!currentUser) return false;
      const totalBetSoFar = 0; // The component handles its own bet state
      if (miniGameWallet < (totalBetSoFar + betAmount)) {
          toast({ title: "Not enough coins in mini-game wallet!", variant: 'destructive' });
          return false;
      }
       setMiniGameWallet(prev => prev - betAmount);
       return true;
    }
    
    const handleMiniGameWin = (winAmount: number) => {
      if (!currentUser) return;
      const newBalance = miniGameWallet + winAmount;
      setMiniGameWallet(newBalance);
      updateUser(currentUser.uid, { miniGameWallet: newBalance });
    }
    
    const handleMiniGameLoss = (lossAmount: number) => {
        if (!currentUser) return;
        // The bet amount was already deducted optimistically. Now, make it permanent.
        updateUser(currentUser.uid, { miniGameWallet: miniGameWallet });
    }

    if (!isOpen) {
        return null;
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-xl bg-card border-border">
                 <DialogClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
                    <X className="h-4 w-4" />
                    <span className="sr-only">Close</span>
                </DialogClose>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><TrendingUp /> Earn &amp; Enjoy</DialogTitle>
                </DialogHeader>

                <div className="p-2 rounded-lg bg-black/20 flex justify-between items-center">
                    <div>
                        <p className="text-xs text-muted-foreground">{currentUser?.name}</p>
                        <p className="font-bold text-lg text-white flex items-center gap-2"><Coins className="text-yellow-400" /> {miniGameWallet}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Input 
                            type="number" 
                            value={amount}
                            onChange={(e) => setAmount(parseInt(e.target.value) || 0)}
                            className="w-24 bg-black/30 text-white"
                        />
                        <div className="flex flex-col gap-1">
                          <Button size="sm" className="h-6 text-xs" onClick={handleAddCoin}>Add</Button>
                          <Button size="sm" variant="secondary" className="h-6 text-xs" onClick={handleWithdrawCoin}>Withdraw</Button>
                        </div>
                    </div>
                </div>

                <Tabs defaultValue="aviator" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="aviator">Aviator</TabsTrigger>
                        <TabsTrigger value="colors">Color Trading</TabsTrigger>
                    </TabsList>
                    <TabsContent value="aviator">
                        <AviatorGame 
                            playSound={playSound}
                            balance={miniGameWallet}
                            onBet={handleMiniGameBet}
                            onWin={handleMiniGameWin}
                            onLoss={() => { 
                                if (!currentUser) return;
                                updateUser(currentUser.uid, { miniGameWallet: miniGameWallet });
                            }}
                        />
                    </TabsContent>
                    <TabsContent value="colors">
                        <ColorTrading 
                            balance={miniGameWallet}
                            onBet={(amount, color) => {
                                if(miniGameWallet < amount) {
                                    toast({ title: "Not enough coins!", variant: "destructive" });
                                    return false;
                                }
                                setMiniGameWallet(prev => prev - amount);
                                return true;
                            }}
                            onWin={handleMiniGameWin}
                            onLoss={(lostAmount) => {
                                if (!currentUser) return;
                                // The bet amount was deducted optimistically when placing the bet.
                                // Now we finalize the state in the user store.
                                updateUser(currentUser.uid, { miniGameWallet: miniGameWallet });
                            }}
                        />
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}
