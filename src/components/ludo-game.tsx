'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { Screen, User } from '@/lib/types';
import { useUserStore } from '@/hooks/use-user-store';
import { useGameEngine } from '@/hooks/use-game-engine';
import SplashScreen from '@/components/splash-screen';
import TopBar from '@/components/top-bar';
import Lobby from '@/components/lobby';
import GameScreen from '@/components/game-screen';
import ProfileScreen from '@/components/profile-screen';
import LeaderboardScreen from '@/components/leaderboard-screen';
import { AddFriendModal, CreateAccountModal, FriendsListModal, MailboxModal, ShopModal, RedeemCodeModal, EditProfileModal, RankModal } from '@/components/modals';
import { useToast } from "@/hooks/use-toast";
import GameOverScreen from './game-over-screen';
import { cn } from '@/lib/utils';
import GameModes from './game-modes';
import FriendLobby from './friend-lobby';

const useAudio = () => {
    const [audioCtx, setAudioCtx] = useState<AudioContext | null>(null);

    useEffect(() => {
        const initAudio = () => {
             if (typeof window !== 'undefined' && !audioCtx) {
                try {
                    const context = new (window.AudioContext || (window as any).webkitAudioContext)();
                    setAudioCtx(context);
                } catch (e) {
                    console.error("AudioContext not supported");
                }
            }
        };

        // AudioContext requires a user gesture to start on many browsers.
        document.addEventListener('click', initAudio, { once: true });

        return () => {
            document.removeEventListener('click', initAudio);
            audioCtx?.close();
        };
    }, [audioCtx]);

    const playSound = useCallback((type: 'roll' | 'move' | 'kill' | 'win' | 'click' | 'error') => {
        if (!audioCtx) return;
        const now = audioCtx.currentTime;
        
        switch(type) {
            case 'roll': {
                for (let i = 0; i < 5; i++) {
                    const o = audioCtx.createOscillator();
                    const g = audioCtx.createGain();
                    o.type = 'square';
                    o.frequency.setValueAtTime(Math.random() * 400 + 200, now + i * 0.04);
                    g.gain.setValueAtTime(0.05, now + i * 0.04);
                    g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.04 + 0.05);
                    o.connect(g);
                    g.connect(audioCtx.destination);
                    o.start(now + i * 0.04);
                    o.stop(now + i * 0.04 + 0.05);
                }
                break;
            }
            case 'move': {
                const o = audioCtx.createOscillator();
                const g = audioCtx.createGain();
                o.type = 'sine';
                o.frequency.setValueAtTime(440, now);
                o.frequency.exponentialRampToValueAtTime(880, now + 0.1);
                g.gain.setValueAtTime(0.08, now);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
                o.connect(g);
                g.connect(audioCtx.destination);
                o.start();
                o.stop(now + 0.1);
                break;
            }
            case 'kill': {
                const o = audioCtx.createOscillator();
                const g = audioCtx.createGain();
                o.type = 'sawtooth';
                o.frequency.setValueAtTime(300, now);
                o.frequency.exponentialRampToValueAtTime(150, now + 0.2);
                g.gain.setValueAtTime(0.1, now);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
                o.connect(g);
                g.connect(audioCtx.destination);
                o.start();
                o.stop(now + 0.2);
                break;
            }
            case 'win': {
                const freqs = [523, 659, 783, 1046];
                freqs.forEach((f, i) => {
                    const o = audioCtx.createOscillator();
                    const g = audioCtx.createGain();
                    o.type = 'triangle';
                    o.frequency.value = f;
                    g.gain.setValueAtTime(0.1, now + i * 0.1);
                    g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.1 + 0.15);
                    o.connect(g);
                    g.connect(audioCtx.destination);
                    o.start(now + i * 0.1);
                    o.stop(now + i * 0.1 + 0.15);
                });
                break;
            }
            case 'click': {
                const o = audioCtx.createOscillator();
                const g = audioCtx.createGain();
                o.type = 'sine';
                o.frequency.value = 800;
                g.gain.setValueAtTime(0.05, now);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
                o.connect(g);
                g.connect(audioCtx.destination);
                o.start();
                o.stop(now + 0.05);
                break;
            }
            case 'error': {
                const o = audioCtx.createOscillator();
                const g = audioCtx.createGain();
                o.type = 'square';
                o.frequency.setValueAtTime(120, now);
                o.frequency.exponentialRampToValueAtTime(100, now + 0.15);
                g.gain.setValueAtTime(0.1, now);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
                o.connect(g);
                g.connect(audioCtx.destination);
                o.start();
                o.stop(now + 0.15);
                break;
            }
        }
    }, [audioCtx]);

    return playSound;
};

export default function LudoGame() {
  const [screen, setScreen] = useState<Screen>('splash');
  const [viewingProfile, setViewingProfile] = useState<User | null>(null);
  const { users, currentUser, createUser, updateUser, addFriend, addSentRequest, checkUIDExists, logout } = useUserStore();
  const { state: gameState, dispatch: dispatchGameAction, getPossibleMoves } = useGameEngine();
  const [isCreateAccountModalOpen, setCreateAccountModalOpen] = useState(false);
  const [isEditProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [isAddFriendModalOpen, setAddFriendModalOpen] = useState(false);
  const [isFriendsListModalOpen, setFriendsListModalOpen] = useState(false);
  const [isMailboxModalOpen, setMailboxModalOpen] = useState(false);
  const [isShopModalOpen, setShopModalOpen] = useState(false);
  const [isRedeemCodeModalOpen, setRedeemCodeModalOpen] = useState(false);
  const [isRankModalOpen, setRankModalOpen] = useState(false);
  const [friendLobbyPlayers, setFriendLobbyPlayers] = useState<(User | null)[]>([null, null, null, null]);
  const { toast } = useToast();
  const playSound = useAudio();
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  
  const allUsers = useMemo(() => Object.values(users).filter(u => !u.isBot).sort((a,b) => (b.stars || 0) - (a.stars || 0)), [users]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialLoad(false);
      if (currentUser) {
        setScreen('lobby');
      } else {
        setCreateAccountModalOpen(true);
      }
    }, 2500);
    return () => clearTimeout(timer);
  }, [currentUser]);


  useEffect(() => {
    if (currentUser && friendLobbyPlayers[0] === null) {
      const newLobby = [...friendLobbyPlayers];
      newLobby[0] = currentUser;
      setFriendLobbyPlayers(newLobby);
    }
  }, [currentUser, friendLobbyPlayers]);
  
  useEffect(() => {
    const body = document.body;
    if (screen === 'lobby' || screen === 'friend-lobby') {
        body.classList.remove('game-bg');
        body.classList.add('lobby-bg');
    } else {
        body.classList.remove('lobby-bg');
        body.classList.add('game-bg');
    }
  }, [screen]);

  const handleStartGame = useCallback((gameMode: 'computer' | 'pass-n-play', teamConfig?: '1v1' | '1v3' | '2v2') => {
    if (!currentUser) return;
    playSound('click');
    const playersForGame = screen === 'friend-lobby' ? friendLobbyPlayers.filter((p): p is User => p !== null) : [currentUser];
    dispatchGameAction({ type: 'START_GAME', gameMode, players: playersForGame, allUsers: Object.values(users), teamConfig });
    setScreen('game');
  }, [currentUser, dispatchGameAction, playSound, users, screen, friendLobbyPlayers]);

  const handleLeaveGame = useCallback(() => {
    playSound('click');
    if (gameState.winner && currentUser) {
        const finalScores = gameState.scores;
        Object.keys(finalScores).forEach(playerIdStr => {
            const playerId = parseInt(playerIdStr, 10);
            const player = gameState.players.find(p => p.id === playerId);
            if (player?.isHuman && player.id === currentUser.id) {
                 const isWinner = gameState.winner?.id === player.id;
                 const currentStars = currentUser.stars || 0;
                 let newStars = currentStars;

                 if (isWinner) {
                     newStars += 1;
                 } else if (currentUser.protectionStars > 0) {
                    updateUser(currentUser.uid, { protectionStars: currentUser.protectionStars - 1 });
                 } else if (currentStars >= 2) {
                     newStars -= 1;
                 }

                 updateUser(currentUser.uid, {
                    games: currentUser.games + 1,
                    wins: currentUser.wins + (isWinner ? 1 : 0),
                    score: currentUser.score + (finalScores[playerId] || 0),
                    stars: newStars,
                });
            }
        });
    }
    dispatchGameAction({ type: 'RESET_GAME' });
    setScreen('lobby');
  }, [gameState, currentUser, updateUser, playSound, dispatchGameAction]);

  const handleCreateAccount = useCallback((details: { name: string; uid: string; avatar: string; }) => {
    const newUser = createUser(details);
    toast({
        title: "Account Created!",
        description: `Welcome, ${details.name}! Your UID is ${details.uid}.`,
    });
    setCreateAccountModalOpen(false);
    setScreen('lobby');
  }, [createUser, toast]);

  const handleSaveProfile = useCallback((name: string, avatar: string) => {
    if (currentUser) {
        updateUser(currentUser.uid, { name, avatar });
        toast({
            title: "Profile Updated!",
            description: "Your changes have been saved.",
        });
        setEditProfileModalOpen(false);
    }
  }, [currentUser, updateUser, toast]);

  const handleAddFriend = useCallback((friendUID: string) => {
    const result = addFriend(friendUID);
    if(result.success && result.requestSentTo) {
        addSentRequest(result.requestSentTo);
    }
    toast({
        title: result.success ? "Friend Added" : "Error",
        description: result.message,
        variant: result.success ? 'default' : 'destructive'
    });
    if (result.success) {
      setAddFriendModalOpen(false);
    }
  }, [addFriend, addSentRequest, toast]);
  
  const handleFriendInviteToLobby = (user: User) => {
    if (user.isBot) {
        // Find the first empty slot and add the bot
        const emptyIndex = friendLobbyPlayers.findIndex(p => p === null);
        if (emptyIndex !== -1) {
            const newLobby = [...friendLobbyPlayers];
            newLobby[emptyIndex] = user;
            setFriendLobbyPlayers(newLobby);
        } else {
            toast({ title: "Lobby is full!", variant: 'destructive'});
        }
        return;
    }
    
    // This is a mock implementation for human players. In a real app, this would involve WebSockets.
    toast({
      title: "Friend Invite Sent!",
      description: `${user.name} has been invited to the lobby.`,
    });
  }

  const handleLobbyLeave = () => {
    if (currentUser) {
       setFriendLobbyPlayers([currentUser, null, null, null]);
    }
    setScreen('lobby');
  }

  const handleRemovePlayerFromLobby = (playerIndex: number) => {
    const newLobby = [...friendLobbyPlayers];
    newLobby[playerIndex] = null;
    setFriendLobbyPlayers(newLobby);
  }

  const handleRedeemCode = useCallback((code: string) => {
    if (!currentUser) return;

    if (code.toLowerCase() === 'amit87078') {
        updateUser(currentUser.uid, {
            membership: {
                type: 'monthly',
                expiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000 // 30 days from now
            }
        });
        toast({
            title: "Code Redeemed!",
            description: "You have unlocked Monthly Membership benefits. Check your mail for details.",
        });
    } else if (code === '6393724217aditya') {
        updateUser(currentUser.uid, {
            score: (currentUser.score || 0) + 1000
        });
        toast({
            title: "Code Redeemed!",
            description: "You've received 1000 coins!",
        });
    } else {
        toast({
            variant: "destructive",
            title: "Invalid Code",
            description: "The code you entered is not valid.",
        });
    }
    setRedeemCodeModalOpen(false);
  }, [currentUser, updateUser, toast]);

  const handlePurchase = (item: string) => {
    if (!currentUser) return;
    
    const costMap: Record<string, number> = {
        'protection_star': 100,
        'fire_effect': 1000,
        'car_skin': 5000,
    };
    const cost = costMap[item as keyof typeof costMap];

    if (item === 'fire_effect' || item === 'car_skin') {
         if (!currentUser.inventory?.includes(item)) {
            // This is a purchase
            if ((currentUser.score || 0) < cost) {
                toast({ variant: 'destructive', title: 'Not enough coins!', description: `You need at least ${cost} coins to buy this item.` });
                return;
            }
            const newScore = (currentUser.score || 0) - cost;
            const newInventory = [...(currentUser.inventory || []), item];
            updateUser(currentUser.uid, { score: newScore, inventory: newInventory, activeSkin: item as 'fire' | 'car' });
            toast({ title: 'Purchase Successful!', description: `You unlocked and equipped the ${item === 'fire_effect' ? 'Fire Effect' : 'Car Skin'}!` });
        } else {
            // This is just equipping
            updateUser(currentUser.uid, { activeSkin: item as 'fire' | 'car' });
            toast({ title: 'Equipped!', description: `You equipped the ${item === 'fire_effect' ? 'Fire Effect' : 'Car Skin'}.` });
        }
        return;
    }

    if (item === 'protection_star') {
        if ((currentUser.score || 0) < cost) {
            toast({ variant: 'destructive', title: 'Not enough coins!', description: `You need at least ${cost} coins to buy this item.` });
            return;
        }
        const newScore = (currentUser.score || 0) - cost;
        updateUser(currentUser.uid, {
            score: newScore,
            protectionStars: (currentUser.protectionStars || 0) + 1,
        });
        toast({ title: 'Purchase Successful!', description: 'You bought 1 Protection Star!' });
        return;
    }


    if (item === 'daily_trial_ad') {
        // This is a placeholder for watching an ad
        updateUser(currentUser.uid, {
            membership: {
                type: 'daily',
                expiresAt: Date.now() + 24 * 60 * 60 * 1000 // 24 hours
            }
        });
        toast({
            title: 'Daily Trial Activated!',
            description: 'You have membership benefits for 24 hours.',
        });
    }
  };

  const handleViewProfile = (user: User) => {
      setViewingProfile(user);
      setScreen('profile');
      playSound('click');
  }

  const handleBackToLobby = () => {
      setViewingProfile(null);
      setScreen('lobby');
      playSound('click');
  }

  const handleLogout = () => {
    logout();
    setScreen('splash');
    setIsInitialLoad(true); // Re-trigger the initial load sequence
  }

  if (isInitialLoad) {
    return <SplashScreen />;
  }
  
  if (!currentUser) {
      return (
        <div className="flex flex-col h-full p-3 game-bg">
            <CreateAccountModal
                isOpen={isCreateAccountModalOpen}
                onClose={() => {}} /* Prevent closing */
                onCreate={handleCreateAccount}
                checkUIDExists={checkUIDExists}
            />
        </div>
    );
  }

  const renderScreen = () => {
    switch(screen) {
        case 'lobby':
            return (
              <>
                <Lobby
                  onShowLeaderboard={() => { setScreen('leaderboard'); playSound('click'); }}
                  onAddFriendClick={() => { setAddFriendModalOpen(true); playSound('click'); }}
                  onMailClick={() => { setMailboxModalOpen(true); playSound('click'); }}
                  onShopClick={() => { setShopModalOpen(true); playSound('click'); }}
                  onOnlineFriendsClick={() => { setFriendsListModalOpen(true); playSound('click'); }}
                  onRankClick={() => { setRankModalOpen(true); playSound('click'); }}
                />
                <GameModes onStartGame={handleStartGame} onFriendMatchClick={() => setScreen('friend-lobby')} />
              </>
            );
        case 'friend-lobby':
            return currentUser && <FriendLobby 
                        currentUser={currentUser} 
                        lobbyPlayers={friendLobbyPlayers}
                        onStartGame={handleStartGame}
                        onLeave={handleLobbyLeave}
                        onInvite={handleFriendInviteToLobby}
                        onRemovePlayer={handleRemovePlayerFromLobby}
                    />;
        case 'game':
            if (gameState.winner) {
                 return <GameOverScreen gameState={gameState} onLeave={handleLeaveGame} />;
            }
            return <GameScreen
                        gameState={gameState}
                        dispatch={dispatchGameAction}
                        getPossibleMoves={getPossibleMoves}
                        onLeave={handleLeaveGame}
                        playSound={playSound}
                    />
        case 'profile':
             return viewingProfile && <ProfileScreen
                        user={viewingProfile}
                        onBack={handleBackToLobby}
                        onEditProfile={() => setEditProfileModalOpen(true)}
                        onRedeemCode={() => setRedeemCodeModalOpen(true)}
                        onLogout={handleLogout}
                    />
        case 'leaderboard':
            return <LeaderboardScreen
                        users={allUsers}
                        onClose={handleBackToLobby}
                        onViewProfile={handleViewProfile}
                    />
        default:
             return (
              <>
                <Lobby
                  onShowLeaderboard={() => { setScreen('leaderboard'); playSound('click'); }}
                  onAddFriendClick={() => { setAddFriendModalOpen(true); playSound('click'); }}
                  onMailClick={() => { setMailboxModalOpen(true); playSound('click'); }}
                  onShopClick={() => { setShopModalOpen(true); playSound('click'); }}
                  onOnlineFriendsClick={() => { setFriendsListModalOpen(true); playSound('click'); }}
                  onRankClick={() => { setRankModalOpen(true); playSound('click'); }}
                />
                <GameModes onStartGame={handleStartGame} onFriendMatchClick={() => setScreen('friend-lobby')} />
              </>
            );
    }
  }

  return (
    <div className={cn('app max-w-md mx-auto min-h-dvh', !['game', 'splash'].includes(screen) && 'p-3')}>
      {currentUser && !['game', 'splash', 'friend-lobby'].includes(screen) && <TopBar user={currentUser} onProfileClick={() => handleViewProfile(currentUser)} />}
      
      {renderScreen()}

      <EditProfileModal
        isOpen={isEditProfileModalOpen}
        onClose={() => setEditProfileModalOpen(false)}
        onSave={handleSaveProfile}
        currentUser={currentUser}
      />
      <AddFriendModal
        isOpen={isAddFriendModalOpen}
        onClose={() => setAddFriendModalOpen(false)}
        onAdd={handleAddFriend}
      />
      <FriendsListModal
        isOpen={isFriendsListModalOpen}
        onClose={() => setFriendsListModalOpen(false)}
        onInvite={handleFriendInviteToLobby}
        onViewProfile={(uid) => {
            const user = users[uid];
            if (user) {
                setFriendsListModalOpen(false);
                handleViewProfile(user);
            }
        }}
      />
      <MailboxModal
        isOpen={isMailboxModalOpen}
        onClose={() => setMailboxModalOpen(false)}
      />
      <ShopModal
        isOpen={isShopModalOpen}
        onClose={() => setShopModalOpen(false)}
        onPurchase={handlePurchase}
        currentUser={currentUser}
      />
       <RedeemCodeModal
        isOpen={isRedeemCodeModalOpen}
        onClose={() => setRedeemCodeModalOpen(false)}
        onRedeem={handleRedeemCode}
      />
       <RankModal
        isOpen={isRankModalOpen}
        onClose={() => setRankModalOpen(false)}
        currentUser={currentUser}
      />
    </div>
  );
}
