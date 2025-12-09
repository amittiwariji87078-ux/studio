"use client";

import { useState, useEffect, useCallback } from 'react';
import type { User } from '@/lib/types';

const LS_USERS_KEY = 'omg_ludo_users_v2';
const LS_CURRENT_UID_KEY = 'omg_ludo_current_v2';

const createBotUsers = (): Record<string, User> => {
    const botNames = [
        "Aarohi", "Aanya", "Aashi", "Aditi", "Advika", "Aisha", "Alia", "Amara", "Amrita", "Anika",
        "Anushka", "Avani", "Ayesha", "Bhavna", "Charu", "Devika", "Diya", "Esha", "Gauri", "Inaaya",
        "Ira", "Ishani", "Jhanvi", "Jiya", "Kavya", "Khushi", "Kiara", "Kritika", "Larisa", "Lavanya",
        "Mahika", "Maya", "Meera", "Myra", "Navya", "Neha", "Nidhi", "Nisha", "Palak", "Pooja",
        "Prisha", "Riya", "Saanvi", "Samaira", "Sara", "Shreya", "Siya", "Sonia", "Suhana", "Tara", 
        "Vanya", "Adah", "Ananya", "Falak", "Heer", "Ishita", "Keya", "Mira", "Priya", "Sia"
    ];

    const bots: Record<string, User> = {};
    botNames.forEach((name, index) => {
        const uid = `BOT${(index + 1).toString().padStart(2, '0')}`;
        bots[uid] = {
            uid,
            name,
            avatar: `https://i.pravatar.cc/150?u=${uid}`,
            games: Math.floor(Math.random() * 50) + 10,
            wins: Math.floor(Math.random() * 25) + 5,
            captures: Math.floor(Math.random() * 100) + 20,
            score: Math.floor(Math.random() * 1500) + 1000,
            stars: Math.floor(Math.random() * 15),
            friends: [],
            isBot: true,
            protectionStars: 0,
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
  
  const createUser = useCallback((name: string): User => {
    const uid = 'U' + Math.random().toString(36).substring(2, 9).toUpperCase();
    const newUser: User = {
      uid,
      name,
      avatar: `https://i.pravatar.cc/150?u=${uid}`,
      games: 0,
      wins: 0,
      captures: 0,
      score: 0,
      stars: 0,
      protectionStars: 0,
      friends: [],
    };
    setUsers(prev => ({ ...prev, [uid]: newUser }));
    setCurrentUID(uid);
    return newUser;
  }, []);

  const ensureGuestUser = useCallback(() => {
    if (currentUID && users[currentUID]) {
      return;
    }
    const guestUser = Object.values(users).find(u => u.name === 'Guest' && !u.isBot);
    if (guestUser) {
      setCurrentUID(guestUser.uid);
    } else {
      const newGuest = createUser('Guest');
      setCurrentUID(newGuest.uid);
    }
  }, [currentUID, users, createUser]);

  const updateUser = useCallback((uid: string, updatedData: Partial<User>) => {
    setUsers(prev => {
      if (!prev[uid]) return prev;
      // Prevent updating bot users through this function
      if (prev[uid].isBot) return prev;
      return { ...prev, [uid]: { ...prev[uid], ...updatedData } };
    });
  }, []);

  const addFriend = useCallback((friendUID: string): { success: boolean; message: string } => {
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
    
    // If the target is a bot, auto-accept the friendship
    if (targetUser.isBot) {
        const currentUser = users[currentUID];
        const updatedUserFriends = [...currentUser.friends, friendUID];
        
        // Bots don't need a friend list in this implementation, but if they did, you'd update it here.
        
        setUsers(prev => ({
            ...prev,
            [currentUID]: { ...currentUser, friends: updatedUserFriends },
        }));
        
        return { success: true, message: `${targetUser.name} is now your friend!` };
    }

    // For human players, this would be a request
    // For now, we'll just add it and simulate a request sent
    const currentUser = users[currentUID];
    const updatedFriends = [...currentUser.friends, friendUID];
     setUsers(prev => ({
        ...prev,
        [currentUID]: {
            ...prev[currentUID],
            friends: updatedFriends
        }
    }));


    return { success: true, message: `Friend request sent to ${targetUser.name}.` };
  }, [currentUID, users]);
  
  const currentUser = currentUID ? users[currentUID] : null;

  return {
    users,
    currentUser,
    createUser,
    ensureGuestUser,
    updateUser,
    addFriend,
  };
}