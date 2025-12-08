"use client";

import Image from 'next/image';
import { PlaceHolderImages } from '@/lib/placeholder-images';

export default function SplashScreen() {
    const logo = PlaceHolderImages.find(p => p.id === 'logo');

    return (
        <div className="fixed inset-0 bg-gradient-to-b from-background to-[#021421] flex flex-col items-center justify-center z-[9999]">
            {logo && (
                <Image
                    src={logo.imageUrl}
                    alt="logo"
                    width={110}
                    height={110}
                    className="rounded-2xl object-cover border-4 border-white/5"
                    data-ai-hint={logo.imageHint}
                    unoptimized
                />
            )}
            <h1 className="text-accent mt-3 text-2xl font-black tracking-wider">OMG LUDO</h1>
            <div 
                className="w-14 h-14 rounded-full border-8 border-white/5 border-t-accent animate-spin mt-4" 
                aria-hidden="true"
            ></div>
        </div>
    );
}
