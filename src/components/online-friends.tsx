'use client';

import { Card } from "./ui/card";
import { Users } from "lucide-react";
import { useUserStore } from "@/hooks/use-user-store";

interface OnlineFriendsProps {
    onOnlineFriendsClick: () => void;
}

export default function OnlineFriends({ onOnlineFriendsClick }: OnlineFriendsProps) {
    const { currentUser } = useUserStore();

    return (
        <Card 
            className="bg-purple-600/20 border-purple-400/50 p-2 text-center cursor-pointer hover:bg-purple-600/30 transition-colors w-full h-16 flex flex-col justify-center items-center"
            onClick={onOnlineFriendsClick}
        >
            <Users className="w-6 h-6 text-purple-300"/>
            <div className="text-white text-xs font-bold mt-1">
                Online Friends
            </div>
        </Card>
    );
}
