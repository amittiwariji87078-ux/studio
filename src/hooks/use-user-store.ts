"use client";

import { useState, useEffect, useCallback } from 'react';
import type { User } from '@/lib/types';

const LS_USERS_KEY = 'omg_ludo_users_v1';
const LS_CURRENT_UID_KEY = 'omg_ludo_current_v1';

const initialBotUsers: Record<string, User> = {
  "BOT01": { uid: "BOT01", name: "Priya", games: 15, wins: 8, captures: 20, score: 1500, stars: 5, friends: [], isBot: true },
  "BOT02": { uid: "BOT02", name: "Anjali", games: 22, wins: 10, captures: 25, score: 1800, stars: 7, friends: [], isBot: true },
  "BOT03": { uid: "BOT03", name: "Sneha", games: 10, wins: 3, captures: 12, score: 1100, stars: 2, friends: [], isBot: true },
  "BOT04": { uid: "BOT04(Payal)", name: "Payal", games: 30, wins: 20, captures: 50, score: 2500, stars: 12, friends: [], isBot: true },
};


const getInitialUsers = (): Record<string, User> => {
  if (typeof window === 'undefined') return initialBotUsers;
  try {
    const localUsers = JSON.parse(localStorage.getItem(LS_USERS_KEY) || '{}');
    // Ensure bots are always present and up-to-date
    return { ...initialBotUsers, ...localUsers };
  } catch (e) {
    return initialBotUsers;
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
      games: 0,
      wins: 0,
      captures: 0,
      score: 1000,
      stars: 0,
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
    if (!users[friendUID]) {
      return { success: false, message: "User with that UID not found." };
    }
    if (users[currentUID].friends.includes(friendUID)) {
      return { success: false, message: "Already friends with this user." };
    }
    if (currentUID === friendUID) {
      return { success: false, message: "You cannot add yourself as a friend." };
    }
    
    const currentUser = users[currentUID];
    updateUser(currentUID, { friends: [...currentUser.friends, friendUID] });

    // If the friend is a bot, it automatically 'accepts'
    if (users[friendUID].isBot) {
        return { success: true, message: `${users[friendUID].name} is now your friend!` };
    }

    return { success: true, message: `Friend request sent to ${users[friendUID].name}.` };
  }, [currentUID, users, updateUser]);
  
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
