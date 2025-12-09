"use client";

import { useState, useEffect, useCallback } from 'react';
import type { User } from '@/lib/types';

const LS_USERS_KEY = 'omg_ludo_users_v3';
const LS_CURRENT_UID_KEY = 'omg_ludo_current_v3';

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
            activeSkin: Math.random() < 0.1 ? 'fire' : (Math.random() < 0.05 ? 'car' : undefined)
        };
    });
    return bots;
};


const getInitialUsers = (): Record<string, User> => {
  if (typeof window === 'undefined') return {};
  try {
    const localUsers = JSON.parse(localStorage.getItem(LS_USERS_KEY) || '{}');
    // Ensure bots are always present and up-to-date
    return { ...createBotUsers(), ...localUsers };
  } catch (e) {
    return createBotUsers();
  }
};

const getInitialUID = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(LS_CURRENT_UID_KEY);
};

export function useUserStore() {
  const [users, setUsers] = useState<Record<string, User>>(getInitialUsers);
  const [currentUID, setCurrentUID] = useState<string | null>(getInitialUID);

  useEffect(() => {
    try {
      const nonBotUsers = Object.fromEntries(
          Object.entries(users).filter(([, user]) => !user.isBot)
      );
      localStorage.setItem(LS_USERS_KEY, JSON.stringify(nonBotUsers));
    } catch (error) {
      console.error("Failed to save users to localStorage", error);
    }
  }, [users]);

  useEffect(() => {
    if (currentUID) {
      localStorage.setItem(LS_CURRENT_UID_KEY, currentUID);
    } else {
      localStorage.removeItem(LS_CURRENT_UID_KEY);
    }
  }, [currentUID]);
  
  const createUser = useCallback((details: { name: string; uid: string; avatar: string }): User => {
    const newUser: User = {
      ...details,
      games: 0,
      wins: 0,
      captures: 0,
      score: 0,
      stars: 0,
      protectionStars: 0,
      friends: [],
      sentRequests: [],
      inventory: [],
    };
    setUsers(prev => ({ ...prev, [details.uid]: newUser }));
    setCurrentUID(details.uid);
    return newUser;
  }, []);

  const ensureGuestUser = useCallback(() => {
    if (currentUID && users[currentUID]) {
      return;
    }
    // This function is now deprecated in favor of the new create account flow,
    // but kept for potential fallback. The new flow is handled in ludo-game.tsx
  }, [currentUID, users]);

  const updateUser = useCallback((uid: string, updatedData: Partial<User>) => {
    setUsers(prev => {
      if (!prev[uid]) return prev;
      // Prevent updating bot users through this function
      if (prev[uid].isBot) return prev;
      return { ...prev, [uid]: { ...prev[uid], ...updatedData } };
    });
  }, []);

  const addFriend = useCallback((friendUID: string): { success: boolean; message: string; requestSentTo?: string } => {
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

    // Auto-accept the friendship for bots
    if (targetUser.isBot) {
        const updatedUserFriends = [...currentUser.friends, friendUID];
        setUsers(prev => ({
            ...prev,
            [currentUID]: { ...currentUser, friends: updatedUserFriends },
        }));
        return { success: true, message: `${targetUser.name} is now your friend!` };
    }

    // For human players, this would be a request
    return { success: true, message: `Friend request sent to ${targetUser.name}.`, requestSentTo: targetUser.uid };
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

  const checkUIDExists = useCallback((uid: string) => {
      return !!users[uid];
  }, [users]);
  
  const currentUser = currentUID ? users[currentUID] : null;

  return {
    users,
    currentUser,
    createUser,
    ensureGuestUser,
    updateUser,
    addFriend,
    addSentRequest,
    checkUIDExists,
  };
}
