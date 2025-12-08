'use client';

import { Card } from "./ui/card";
import { Users } from "lucide-react";

// This is a placeholder component. In a real app, you would fetch this data.
const friends = [
    { name: "Alice", online: true },
    { name: "Bob", online: false },
    { name: "Charlie", online: true },
];

export default function OnlineFriends() {
    const onlineCount = friends.filter(f => f.online).length;

    return (
        <Card className="bg-white/5 border-white/10 p-2 text-center">
            <div className="text-white text-sm font-bold flex items-center justify-center gap-1">
                <Users className="w-4 h-4"/> Friends Online
            </div>
            <div className="text-accent text-3xl font-black">{onlineCount}</div>
        </Card>
    );
}
