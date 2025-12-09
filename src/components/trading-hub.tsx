'use client';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "./ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { TrendingUp } from "lucide-react";
import AviatorGame from "./aviator-game";
import ColorTrading from "./color-trading";

interface TradingHubProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function TradingHub({ isOpen, onClose }: TradingHubProps) {
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-xl bg-card border-border">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2"><TrendingUp /> Trading Hub</DialogTitle>
                </DialogHeader>
                <Tabs defaultValue="aviator" className="w-full">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="aviator">Aviator</TabsTrigger>
                        <TabsTrigger value="colors">Color Trading</TabsTrigger>
                    </TabsList>
                    <TabsContent value="aviator">
                        <AviatorGame />
                    </TabsContent>
                    <TabsContent value="colors">
                        <ColorTrading />
                    </TabsContent>
                </Tabs>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
