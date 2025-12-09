"use client";

import { useState, useEffect, useCallback } from 'react';
import type { User } from '@/lib/types';

const LS_USERS_KEY = 'omg_ludo_users_v3';
const LS_CURRENT_UID_KEY = 'omg_ludo_current_uid_v3';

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


const getInitialState = (): { users: Record<string, User>, currentUID: string | null } => {
  if (typeof window === 'undefined') return { users: {}, currentUID: null };
  try {
    const localUsers = JSON.parse(localStorage.getItem(LS_USERS_KEY) || '{}');
    const localUID = localStorage.getItem(LS_CURRENT_UID_KEY);
    const bots = createBotUsers();
    
    // We merge bots and local users, local users overwrite bots if UIDs clash.
    const allUsers = { ...bots, ...localUsers };

    return { users: allUsers, currentUID: localUID };

  } catch (e) {
    // If anything fails, start fresh
    return { users: createBotUsers(), currentUID: null };
  }
};


export function useUserStore() {
  const [users, setUsers] = useState<Record<string, User>>({});
  const [currentUID, setCurrentUID] = useState<string | null>(null);

  useEffect(() => {
    const { users: initialUsers, currentUID: initialUID } = getInitialState();
    setUsers(initialUsers);
    if (initialUID && initialUsers[initialUID]) {
        setCurrentUID(initialUID);
    } else {
        // If no current user or user data is inconsistent, set up a default user.
        const defaultUserUID = 'U12345678';
        if (!initialUsers[defaultUserUID]) {
             const defaultUser = {
                uid: defaultUserUID,
                name: "Player 1",
                avatar: `https://i.pravatar.cc/150?u=${defaultUserUID}`,
                games: 0,
                wins: 0,
                captures: 0,
                score: 1000,
                stars: 0,
                protectionStars: 0,
                friends: [],
                sentRequests: [],
                inventory: [],
            };
             setUsers(prev => ({...prev, [defaultUserUID]: defaultUser}));
        }
        setCurrentUID(defaultUserUID);
    }
  }, []);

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
      } else {
        localStorage.removeItem(LS_CURRENT_UID_KEY);
      }
    } catch (error) {
      console.error("Failed to save to localStorage", error);
    }
  }, [users, currentUID]);
  
  const updateUser = useCallback((uid: string, updatedData: Partial<User>) => {
    setUsers(prev => {
      if (!prev[uid]) return prev;
      // Prevent updating bot users through this function
      if (prev[uid].isBot) return prev;

       const newMembership = updatedData.membership;
       const existingMembership = prev[uid].membership;
       // Logic to prevent overwriting a better membership with a worse one (e.g. monthly with daily)
       if (newMembership && existingMembership && existingMembership.expiresAt > Date.now()) {
            const tiers = { 'daily': 1, 'weekly': 2, 'monthly': 3};
            if (tiers[newMembership.type] < tiers[existingMembership.type]) {
                delete updatedData.membership; // Don't downgrade membership
            }
       }

      return { ...prev, [uid]: { ...prev[uid], ...updatedData } };
    });
  }, []);

  const createUser = useCallback((name: string, uid: string, avatar: string) => {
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
    };
    setUsers(prev => ({...prev, [uid]: newUser }));
    setCurrentUID(uid);
    return newUser;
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

    const updatedUserFriends = [...currentUser.friends, friendUID];
    setUsers(prev => ({
        ...prev,
        [currentUID]: { ...currentUser, friends: updatedUserFriends },
    }));

    if (targetUser.isBot) {
        return { success: true, message: `${targetUser.name} is now your friend!` };
    }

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

  const logout = useCallback(() => {
    // This function is no longer needed as there's no login/logout flow
  }, []);

  const currentUser = currentUID ? users[currentUID] : null;

  return {
    users,
    currentUser,
    currentUID,
    updateUser,
    createUser,
    addFriend,
    addSentRequest,
    logout,
  };
}
