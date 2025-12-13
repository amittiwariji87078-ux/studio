'use client';
import { useState } from 'react';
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
        toast({ title: "Coins Added!", description: `${amount} coins moved to your mini-game wallet.`});
    };

    const handleWithdrawCoin = () => {
        if (!currentUser || (currentUser.miniGameWallet || 0) < amount) {
            toast({ title: "Not enough coins in mini-game wallet!", variant: 'destructive'});
            return;
        }
        updateUser(currentUser.uid, {
            score: currentUser.score + amount,
            miniGameWallet: (currentUser.miniGameWallet || 0) - amount
        });
        toast({ title: "Coins Withdrawn!", description: `${amount} coins moved to your main balance.`});
    };
    
    const handleMiniGameBet = (betAmount: number): boolean => {
      if (!currentUser || (currentUser.miniGameWallet || 0) < betAmount) {
        toast({ title: "Not enough coins in mini-game wallet!", variant: 'destructive'});
        return false;
      }
      updateUser(currentUser.uid, { miniGameWallet: (currentUser.miniGameWallet || 0) - betAmount });
      return true;
    }

    const handleColorTradeBet = (betAmount: number, color: string): boolean => {
      if (!currentUser) return false;
      const totalBetSoFar = 0; // The component handles its own bet state
      if ((currentUser.miniGameWallet || 0) < (totalBetSoFar + betAmount)) {
          toast({ title: "Not enough coins in mini-game wallet!", variant: 'destructive' });
          return false;
      }
      return true;
    }
    
    const handleMiniGameWin = (winAmount: number) => {
      if (!currentUser) return;
      updateUser(currentUser.uid, { miniGameWallet: (currentUser.miniGameWallet || 0) + winAmount });
    }
    
    const handleMiniGameLoss = (lossAmount: number) => {
        if (!currentUser) return;
        updateUser(currentUser.uid, { miniGameWallet: (currentUser.miniGameWallet || 0) - lossAmount });
    }

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-xl bg-card border-border">
                 <DialogClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
                    <X className="h-4 w-4" />
                    <span className="sr-only">Close</span>
                </DialogClose>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><TrendingUp /> Earn & Enjoy</DialogTitle>
                </DialogHeader>

                <div className="p-2 rounded-lg bg-black/20 flex justify-between items-center">
                    <div>
                        <p className="text-xs text-muted-foreground">{currentUser?.name}</p>
                        <p className="font-bold text-lg text-white flex items-center gap-2"><Coins className="text-yellow-400" /> {currentUser?.miniGameWallet || 0}</p>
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
                            balance={currentUser?.miniGameWallet || 0}
                            onBet={handleMiniGameBet}
                            onWin={handleMiniGameWin}
                            onLoss={() => { /* Loss is handled by the bet itself */ }}
                        />
                    </TabsContent>
                    <TabsContent value="colors">
                        <ColorTrading 
                            balance={currentUser?.miniGameWallet || 0}
                            onBet={(amount, color) => {
                                if(!currentUser || (currentUser.miniGameWallet || 0) < amount) {
                                    toast({ title: "Not enough coins!", variant: "destructive" });
                                    return false;
                                }
                                updateUser(currentUser.uid, { miniGameWallet: (currentUser.miniGameWallet || 0) - amount });
                                return true;
                            }}
                            onWin={handleMiniGameWin}
                            onLoss={(lostAmount) => {
                               // This is now just for showing toast, the deduction is done onBet
                            }}
                        />
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}
