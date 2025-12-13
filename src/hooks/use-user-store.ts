'use client';

import { useState, useEffect, useCallback } from 'react';
import type { User, Gift, Lifeline } from '@/lib/types';
import { getRank, getNextSeasonReset, SEASON_DURATION } from '@/lib/rank-constants';

const LS_USERS_KEY = 'omg_ludo_users_v3';
const LS_CURRENT_UID_KEY = 'omg_ludo_current_uid_v3';
const LS_LAST_SEASON_RESET_KEY = 'omg_ludo_last_season_reset_v3';

const createBotUsers = (): Record<string, User> => {
    const botNames = [
        "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan", "Krishna", "Ishaan", 
        "Shaurya", "Atharv", "Advik", "Pranav", "Ansh", "Rudra", "Parth", "Dhruv", "Kabir", "Ritvik",
        "Aarohi", "Aanya", "Aashi", "Aditi", "Advika", "Aisha", "Alia", "Amara", "Amrita", "Anika",
        "Anushka", "Avani", "Ayesha", "Bhavna", "Charu", "Devika", "Diya", "Esha", "Gauri", "Inaaya",
        "Ira", "Ishani", "Jhanvi", "Jiya", "Kavya", "Khushi", "Kiara", "Kritika", "Larisa", "Lavanya",
        "Mahika", "Maya", "Meera", "Myra", "Navya", "Neha", "Nidhi", "Nisha", "Palak", "Pooja",
        "Prisha", "Riya", "Saanvi", "Samaira", "Sara", "Shreya", "Siya", "Sonia", "Suhana", "Tara",
        "Vanya", "Adah", "Ananya", "Falak", "Heer", "Ishita", "Keya", "Mira", "Priya", "Sia",
        "Rohan", "Amit", "Sumit", "Vikas", "Deepak", "Manoj", "Sandeep", "Rahul", "Pankaj", "Gaurav",
        "Priya", "Pooja", "Anjali", "Sneha", "Richa", "Swati", "Shweta", "Rani", "Kiran", "Usha",
        "Reena", "Pina", "Hasina", "Meena", "Tina"
    ];

    const bots: Record<string, User> = {};
    botNames.forEach((name, index) => {
        const uid = `BOT${(index + 1).toString().padStart(3, '0')}`;
        const hasMembership = Math.random() < 0.15; // 15% chance of having a membership
        const stars = Math.floor(Math.random() * (hasMembership ? 300 : 150));

        bots[uid] = {
            uid,
            name,
            avatar: `https://i.pravatar.cc/150?u=${uid}`,
            games: Math.floor(Math.random() * 200) + 20,
            wins: Math.floor(Math.random() * (stars / 2)) + 10,
            captures: Math.floor(Math.random() * 150) + 30,
            score: Math.floor(Math.random() * 2500) + 1000,
            stars: stars,
            friends: [],
            isBot: true,
            protectionStars: Math.random() < 0.3 ? Math.floor(Math.random() * 5) : 0,
            membership: hasMembership ? {
                type: 'monthly',
                expiresAt: Date.now() + 1000 * 60 * 60 * 24 * (Math.floor(Math.random() * 28) + 1) // Expires in 1-28 days
            } : undefined,
            sentRequests: [],
            inventory: [],
            lifelines: {
                extraMoves: Math.floor(Math.random() * 3),
                shields: Math.floor(Math.random() * 2),
                extraRolls: Math.floor(Math.random() * 4),
            },
            activeSkin: Math.random() < 0.1 ? 'fire' : (Math.random() < 0.05 ? 'car' : undefined),
            mail: { gifts: [] },
            miniGameWallet: 0,
        };
    });
    return bots;
};

const guestUser: User = {
    uid: 'GUEST_USER',
    name: "Guest",
    avatar: `https://i.pravatar.cc/150?u=GUEST_USER`,
    games: 0,
    wins: 0,
    captures: 0,
    score: 1000,
    stars: 0,
    protectionStars: 0,
    friends: [],
    sentRequests: [],
    inventory: [],
    lifelines: { extraMoves: 3, shields: 1, extraRolls: 2 },
    mail: { gifts: [] },
    isNewUser: true,
    isGuest: true,
    miniGameWallet: 0,
};

const getInitialState = (): { users: Record<string, User>, currentUID: string | null } => {
  if (typeof window === 'undefined') return { users: {}, currentUID: null };
  try {
    const localUsersJSON = localStorage.getItem(LS_USERS_KEY);
    const localUsers = localUsersJSON ? JSON.parse(localUsersJSON) : {};
    const localUID = localStorage.getItem(LS_CURRENT_UID_KEY);
    const bots = createBotUsers();
    
    // We merge bots and local users, local users overwrite bots if UIDs clash.
    const allUsers = { ...bots, ...localUsers };

    if (!localUID || !allUsers[localUID]) {
        allUsers[guestUser.uid] = guestUser;
    }
    
    // Ensure all users have the mail property and lifelines
    for (const uid in allUsers) {
        if (!allUsers[uid].mail) {
            allUsers[uid].mail = { gifts: [] };
        }
        if (!allUsers[uid].lifelines) {
            allUsers[uid].lifelines = { extraMoves: 0, shields: 0, extraRolls: 0 };
        }
         if (allUsers[uid].miniGameWallet === undefined) {
            allUsers[uid].miniGameWallet = 0;
        }
    }

    return { users: allUsers, currentUID: localUID || guestUser.uid };

  } catch (e) {
    // If anything fails, start fresh
    const bots = createBotUsers();
    bots[guestUser.uid] = guestUser;
    return { users: bots, currentUID: guestUser.uid };
  }
};


export function useUserStore() {
  const [users, setUsers] = useState<Record<string, User>>({});
  const [currentUID, setCurrentUID] = useState<string | null>(null);

  const grantMembership = useCallback((user: User, duration: 'daily' | 'weekly' | 'monthly'): Partial<User> => {
      const now = Date.now();
      const durations = { daily: 1, weekly: 7, monthly: 30 };
      const extension = durations[duration] * 24 * 60 * 60 * 1000;
      
      const currentExpiry = (user.membership && user.membership.expiresAt > now) 
          ? user.membership.expiresAt 
          : now;
      
      return {
          membership: {
              type: duration,
              expiresAt: currentExpiry + extension
          }
      };
  }, []);

  useEffect(() => {
    const { users: initialUsers, currentUID: initialUID } = getInitialState();
    setUsers(initialUsers);
    setCurrentUID(initialUID);

    // Initial login reward
    if (initialUID && initialUsers[initialUID]?.isNewUser && !initialUsers[initialUID].isGuest) {
        setUsers(prev => {
            const user = prev[initialUID];
            const membershipReward = grantMembership(user, 'daily');
            return {
                ...prev,
                [initialUID]: { ...user, ...membershipReward, isNewUser: false }
            };
        });
    }

     // Season Reset Logic
    const lastResetString = localStorage.getItem(LS_LAST_SEASON_RESET_KEY);
    const lastReset = lastResetString ? new Date(lastResetString).getTime() : 0;
    const nextReset = getNextSeasonReset();

    if (Date.now() > nextReset && lastReset < nextReset) {
      setUsers(prev => {
        const updatedUsers = { ...prev };
        for (const uid in updatedUsers) {
          if (!updatedUsers[uid].isBot) {
            updatedUsers[uid].stars = Math.floor(updatedUsers[uid].stars * 0.5);
          }
        }
        return updatedUsers;
      });
      localStorage.setItem(LS_LAST_SEASON_RESET_KEY, new Date(nextReset).toISOString());
    }

  }, [grantMembership]);

  useEffect(() => {
    try {
      const nonBotUsers = Object.fromEntries(
          Object.entries(users).filter(([, user]) => !user.isBot)
      );
      if (Object.keys(nonBotUsers).length > 0) {
        localStorage.setItem(LS_USERS_KEY, JSON.stringify(nonBotUsers));
      }
      if (currentUID) {
        localStorage.setItem(LS_CURRENT_UID_KEY, currentUID);
      }
    } catch (error) {
      console.error("Failed to save to localStorage", error);
    }
  }, [users, currentUID]);
  
  const updateUser = useCallback((uid: string, updatedData: Partial<User>) => {
    setUsers(prev => {
      const existingUser = prev[uid];
      if (!existingUser) return prev;

      // --- Rank Up Reward Logic ---
      if (updatedData.stars !== undefined && updatedData.stars > existingUser.stars) {
          const oldRank = getRank(existingUser.stars);
          const newRank = getRank(updatedData.stars);

          if (newRank.name !== oldRank.name) {
              let membershipReward: Partial<User> = {};
              if (newRank.name === 'God Empire') {
                  membershipReward = grantMembership(existingUser, 'monthly');
              } else if (newRank.name === 'Empire' || newRank.name === 'Grand Empire') {
                  membershipReward = grantMembership(existingUser, 'weekly');
              } else {
                  membershipReward = grantMembership(existingUser, 'daily');
              }
              updatedData = { ...updatedData, ...membershipReward };
          }
      }
      // --- End Rank Up Logic ---

       const newMembership = updatedData.membership;
       const existingMembership = existingUser.membership;
       
       if (newMembership && existingMembership && existingMembership.expiresAt > Date.now()) {
            const tiers = { 'daily': 1, 'weekly': 2, 'monthly': 3};
            if (tiers[newMembership.type] < tiers[existingMembership.type]) {
                delete updatedData.membership; 
            }
       }

      return { ...prev, [uid]: { ...existingUser, ...updatedData } };
    });
  }, [grantMembership]);

  const createUser = useCallback((name: string, uid: string, pass: string, avatar: string) => {
    if (users[uid]) {
      throw new Error("UID already exists.");
    }
    const newUser: User = {
        uid,
        name,
        avatar,
        games: 0,
        wins: 0,
        captures: 0,
        score: 1000,
        stars: 0,
        protectionStars: 0,
        friends: [],
        sentRequests: [],
        inventory: [],
        lifelines: { extraMoves: 3, shields: 1, extraRolls: 2 },
        mail: { gifts: [] },
        isNewUser: true,
        password: pass,
        miniGameWallet: 0,
    };
    setUsers(prev => ({...prev, [uid]: newUser }));
    setCurrentUID(uid);
    return newUser;
  }, [users]);
  
  const login = useCallback((uid: string, pass: string): boolean => {
      const user = users[uid];
      if (user && !user.isBot && user.password === pass) {
          setCurrentUID(uid);
          return true;
      }
      return false;
  }, [users]);

  const addFriend = useCallback((friendUID: string): { success: boolean; message: string; requestSentTo?: string; accepted?: boolean } => {
    if (!currentUID || !users[currentUID]) {
      return { success: false, message: "You are not logged in." };
    }
    const targetUser = users[friendUID];
    if (!targetUser) {
      return { success: false, message: "User with that UID not found." };
    }
    if (users[currentUID].friends.includes(friendUID)) {
      return { success: false, message: "Already friends with this user." };
    }
    if (currentUID === friendUID) {
      return { success: false, message: "You cannot add yourself as a friend." };
    }

    const currentUser = users[currentUID];

    // For this version, we auto-accept the friend request.
    const updatedUserFriends = [...currentUser.friends, friendUID];
    const updatedTargetFriends = targetUser.isBot ? targetUser.friends : [...targetUser.friends, currentUID];

    setUsers(prev => ({
      ...prev,
      [currentUID]: { ...currentUser, friends: updatedUserFriends },
      [friendUID]: { ...targetUser, friends: updatedTargetFriends },
    }));

    return { success: true, message: `${targetUser.name} is now your friend!`, accepted: true };
  }, [currentUID, users]);

  const addSentRequest = useCallback((targetUID: string) => {
    if(!currentUID) return;
     setUsers(prev => {
        const currentUser = prev[currentUID];
        if(!currentUser || currentUser.sentRequests?.includes(targetUID)) return prev;

        const updatedRequests = [...(currentUser.sentRequests || []), targetUID];
        return {
            ...prev,
            [currentUID]: {
                ...currentUser,
                sentRequests: updatedRequests
            }
        }
     });
  }, [currentUID]);

  const logout = useCallback(() => {
    if (!users[guestUser.uid]) {
        setUsers(prev => ({ ...prev, [guestUser.uid]: guestUser }));
    }
    setCurrentUID(guestUser.uid);
  }, [users]);
  
  const grantAdminGift = useCallback((recipientUid: string, items: Omit<Gift, 'id' | 'claimed' | 'from'>[]) => {
      setUsers(prev => {
          const recipient = prev[recipientUid];
          if (!recipient) return prev;
          
          let updatedUser = { ...recipient };

          items.forEach(item => {
              if (item.type === 'resource' && item.amount) {
                  if (item.id.includes('coin')) {
                      updatedUser.score = (updatedUser.score || 0) + item.amount;
                  } else if (item.id.includes('star')) {
                      updatedUser.protectionStars = (updatedUser.protectionStars || 0) + item.amount;
                  }
              } else if (item.type === 'membership' && item.duration) {
                  const now = Date.now();
                  const durations: { [key in 'daily' | 'weekly' | 'monthly']: number } = { 'daily': 1, 'weekly': 7, 'monthly': 30 };
                  const extension = durations[item.duration] * 24 * 60 * 60 * 1000;
                  const currentExpiry = (updatedUser.membership && updatedUser.membership.expiresAt > now) ? updatedUser.membership.expiresAt : now;
                  updatedUser.membership = { type: item.duration, expiresAt: currentExpiry + extension };
              } else if (item.type === 'skin' && item.skinId) {
                  if (!updatedUser.inventory?.includes(item.skinId)) {
                      updatedUser.inventory = [...(updatedUser.inventory || []), item.skinId];
                  }
              }
          });

          return { ...prev, [recipientUid]: updatedUser };
      });
  }, []);

  const sendGift = useCallback((recipientUid: string, items: Omit<Gift, 'id' | 'claimed' | 'from'>[]) => {
      setUsers(prev => {
          const recipient = prev[recipientUid];
          const sender = prev[currentUID!];
          if (!recipient || !sender) return prev;
          
          const newGifts: Gift[] = items.map(item => {
            let gift: Gift = {
                ...item,
                id: `${Date.now()}-${Math.random()}`,
                from: sender.name,
                claimed: false,
            } as Gift;

            if (item.id.startsWith('membership_')) gift.type = 'membership';
            else if (item.id.includes('coin') || item.id.includes('star')) gift.type = 'resource';
            else gift.type = 'skin';
            
            if (gift.type === 'membership') gift.duration = item.id.split('_')[1] as any;
            if (gift.type === 'skin') gift.skinId = item.id as any;


            return gift;
          });

          const updatedRecipient = {
              ...recipient,
              mail: {
                  ...recipient.mail,
                  gifts: [...recipient.mail.gifts, ...newGifts]
              }
          };

          return { ...prev, [recipientUid]: updatedRecipient };
      });
  }, [currentUID]);

  const claimGift = useCallback((uid: string, giftId: string): Gift | null => {
    let claimedGift: Gift | null = null;
    setUsers(prev => {
        const user = prev[uid];
        if (!user) return prev;

        let giftToClaim: Gift | undefined;
        const updatedGifts = user.mail.gifts.map(g => {
            if (g.id === giftId && !g.claimed) {
                giftToClaim = g;
                return { ...g, claimed: true };
            }
            return g;
        });

        if (!giftToClaim) return prev;
        claimedGift = giftToClaim;

        let updatedUser = {
            ...user,
            mail: { ...user.mail, gifts: updatedGifts },
        };

        if (giftToClaim.type === 'resource' && giftToClaim.amount) {
            if (giftToClaim.id.includes('coin')) {
                updatedUser.score = (updatedUser.score || 0) + giftToClaim.amount;
            } else if (giftToClaim.id.includes('star')) {
                updatedUser.protectionStars = (updatedUser.protectionStars || 0) + giftToClaim.amount;
            }
        } else if (giftToClaim.type === 'membership' && giftToClaim.duration) {
            const now = Date.now();
            const durations: { [key in 'daily' | 'weekly' | 'monthly']: number } = { 'daily': 1, 'weekly': 7, 'monthly': 30 };
            const extension = durations[giftToClaim.duration] * 24 * 60 * 60 * 1000;
            const currentExpiry = (updatedUser.membership && updatedUser.membership.expiresAt > now) ? updatedUser.membership.expiresAt : now;

            updatedUser.membership = {
                type: giftToClaim.duration,
                expiresAt: currentExpiry + extension
            };
        } else if (giftToClaim.type === 'skin' && giftToClaim.skinId) {
            if (!updatedUser.inventory?.includes(giftToClaim.skinId)) {
                updatedUser.inventory = [...(updatedUser.inventory || []), giftToClaim.skinId];
            }
            updatedUser.activeSkin = giftToClaim.skinId;
        }

        return { ...prev, [uid]: updatedUser };
    });
    return claimedGift;
  }, []);

  const useLifeline = useCallback((uid: string, lifeline: Lifeline) => {
    setUsers(prev => {
        const user = prev[uid];
        if (!user) return prev;

        const newLifelines = { ...user.lifelines };
        if (lifeline === 'extra_move' && newLifelines.extraMoves > 0) {
            newLifelines.extraMoves -= 1;
        } else if (lifeline === 'shield' && newLifelines.shields > 0) {
            newLifelines.shields -= 1;
        } else if (lifeline === 'extra_roll' && newLifelines.extraRolls > 0) {
            newLifelines.extraRolls -= 1;
        } else {
            return prev; // Not enough of the lifeline
        }

        return {
            ...prev,
            [uid]: { ...user, lifelines: newLifelines }
        };
    });
  }, []);


  const currentUser = currentUID ? users[currentUID] : null;

  return {
    users,
    currentUser,
    currentUID,
    updateUser,
    createUser,
    login,
    addFriend,
    grantAdminGift,
    addSentRequest,
    logout,
    sendGift,
    claimGift,
    useLifeline,
  };
}
