"use client";

import { useState, useEffect, useCallback } from 'react';
import type { User } from '@/lib/types';

const LS_USERS_KEY = 'omg_ludo_users_v1';
const LS_CURRENT_UID_KEY = 'omg_ludo_current_v1';

const getInitialUsers = (): Record<string, User> => {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(LS_USERS_KEY) || '{}');
  } catch (e) {
    return {};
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
      localStorage.setItem(LS_USERS_KEY, JSON.stringify(users));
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
    const guestUser = Object.values(users).find(u => u.name === 'Guest');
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

    return { success: true, message: `Added ${users[friendUID].name} as a friend.` };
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
