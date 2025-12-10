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

// Season reset logic
export const SEASON_DURATION = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds

export const getNextSeasonReset = (): number => {
    const now = Date.now();
    // Use a fixed start date for consistent season calculations for all users.
    // Let's say seasons started on Jan 1, 2024 UTC.
    const seasonStartDate = new Date('2024-01-01T00:00:00Z').getTime();
    const seasonsPassed = Math.floor((now - seasonStartDate) / SEASON_DURATION);
    const nextResetTime = seasonStartDate + (seasonsPassed + 1) * SEASON_DURATION;
    return nextResetTime;
};
