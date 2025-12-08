'use client';

import { Card } from "./ui/card";
import { Users } from "lucide-react";
import { useUserStore } from "@/hooks/use-user-store";

// This is a placeholder component. In a real app, you would fetch this data.
const friends = [
    { name: "Alice", online: true },
    { name: "Bob", online: false },
    { name: "Charlie", online: true },
];

interface OnlineFriendsProps {
    onOnlineFriendsClick: () => void;
}

export default function OnlineFriends({ onOnlineFriendsClick }: OnlineFriendsProps) {
    const { currentUser } = useUserStore();
    const onlineCount = friends.filter(f => f.online).length;

    return (
        <Card 
            className="bg-white/5 border-white/10 p-2 text-center cursor-pointer hover:bg-white/15 transition-colors"
            onClick={onOnlineFriendsClick}
        >
            <div className="text-white text-sm font-bold flex items-center justify-center gap-1">
                <Users className="w-4 h-4"/> Friends
            </div>
            <div className="text-accent text-3xl font-black">{currentUser?.friends.length || 0}</div>
        </Card>
    );
}
