'use client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose
} from "@/components/ui/dialog";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { TrendingUp, X } from "lucide-react";
import AviatorGame from "./aviator-game";
import ColorTrading from "./color-trading";

interface TradingHubProps {
    isOpen: boolean;
    onClose: () => void;
    playSound: (type: 'win' | 'error') => void;
}

export default function TradingHub({ isOpen, onClose, playSound }: TradingHubProps) {
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-xl bg-card border-border">
                 <DialogClose className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
                    <X className="h-4 w-4" />
                    <span className="sr-only">Close</span>
                </DialogClose>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><TrendingUp /> Trading Hub</DialogTitle>
                </DialogHeader>
                <Tabs defaultValue="aviator" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="aviator">Aviator</TabsTrigger>
                        <TabsTrigger value="colors">Color Trading</TabsTrigger>
                    </TabsList>
                    <TabsContent value="aviator">
                        <AviatorGame playSound={playSound} />
                    </TabsContent>
                    <TabsContent value="colors">
                        <ColorTrading />
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}