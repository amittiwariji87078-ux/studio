import type { Rank } from './types';

export const RANKS: Rank[] = [
    { name: 'Local', minStars: 0, logoUrl: 'https://i.ibb.co/VMy42dD/rank-1-local.png' },
    { name: 'Hero', minStars: 10, logoUrl: 'https://i.ibb.co/F8Rsm0Z/rank-2-hero.png' },
    { name: 'Super Hero', minStars: 25, logoUrl: 'https://i.ibb.co/gDFsC22/rank-3-superhero.png' },
    { name: 'Master', minStars: 50, logoUrl: 'https://i.ibb.co/JqDgv7w/rank-4-master.png' },
    { name: 'Super Master', minStars: 100, logoUrl: 'https://i.ibb.co/fX7Hrtk/rank-5-supermaster.png' },
    { name: 'Empire', minStars: 150, logoUrl: 'https://i.ibb.co/GQLH0v5/rank-6-empire.png' },
    { name: 'Grand Empire', minStars: 200, logoUrl: 'https://i.ibb.co/Jj7M7n0/rank-7-grandempire.png' },
    { name: 'God Empire', minStars: 250, logoUrl: 'https://i.ibb.co/L9d2mJb/rank-8-godempire.png' },
];

export const getRank = (stars: number): Rank => {
    let currentRank: Rank = RANKS[0];
    for (const rank of RANKS) {
        if (stars >= rank.minStars) {
            currentRank = rank;
        } else {
            break;
        }
    }
    return currentRank;
};
