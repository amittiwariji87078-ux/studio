'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import type { Screen, User, Gift, Lifeline } from '@/lib/types';
import { useUserStore } from '@/hooks/use-user-store';
import { useGameEngine } from '@/hooks/use-game-engine';
import SplashScreen from '@/components/splash-screen';
import TopBar from '@/components/top-bar';
import Lobby from '@/components/lobby';
import GameScreen from '@/components/game-screen';
import ProfileScreen from '@/components/profile-screen';
import LeaderboardScreen from '@/components/leaderboard-screen';
import { AddFriendModal, FriendsListModal, MailboxModal, ShopModal, RedeemCodeModal, EditProfileModal, RankModal, AdminGiftModal, ClaimRewardModal, CollectionModal, MysteryBoxModal, MembershipModal, AdminCoinModal, CreateAccountModal, LoginModal } from '@/components/modals';
import EarnEnjoyHub from '@/components/trading-hub';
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

    const playSound = useCallback((type: 'roll' | 'move' | 'kill' | 'win' | 'click' | 'error' | 'gift' | 'shield' | 'spin') => {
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
             case 'spin': {
                const o = audioCtx.createOscillator();
                const g = audioCtx.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(200, now);
                o.frequency.linearRampToValueAtTime(1200, now + 0.5);
                g.gain.setValueAtTime(0.1, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
                o.connect(g);
                g.connect(audioCtx.destination);
                o.start(now);
                o.stop(now + 0.5);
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
             case 'gift': {
                const freqs = [587.33, 698.46, 880.00];
                freqs.forEach((f, i) => {
                    const o = audioCtx.createOscillator();
                    const g = audioCtx.createGain();
                    o.type = 'sine';
                    o.frequency.value = f;
                    g.gain.setValueAtTime(0.12, now + i * 0.1);
                    g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.1 + 0.2);
                    o.connect(g);
                    g.connect(audioCtx.destination);
                    o.start(now + i * 0.1);
                    o.stop(now + i * 0.1 + 0.2);
                });
                break;
            }
             case 'shield': {
                const o = audioCtx.createOscillator();
                const g = audioCtx.createGain();
                o.type = 'triangle';
                o.frequency.setValueAtTime(1000, now);
                o.frequency.exponentialRampToValueAtTime(2000, now + 0.2);
                g.gain.setValueAtTime(0.1, now);
                g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
                o.connect(g);
                g.connect(audioCtx.destination);
                o.start();
                o.stop(now + 0.2);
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
  const { users, currentUser, updateUser, addFriend, grantAdminGift, addSentRequest, logout, login, createUser, currentUID, sendGift, claimGift } = useUserStore();
  const { state: gameState, dispatch: dispatchGameAction, getPossibleMoves } = useGameEngine();
  const [isEditProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [isAddFriendModalOpen, setAddFriendModalOpen] = useState(false);
  const [isFriendsListModalOpen, setFriendsListModalOpen] = useState(false);
  const [isMailboxModalOpen, setMailboxModalOpen] = useState(false);
  const [isShopModalOpen, setShopModalOpen] = useState(false);
  const [isRedeemCodeModalOpen, setRedeemCodeModalOpen] = useState(false);
  const [isRankModalOpen, setRankModalOpen] = useState(false);
  const [isAdminGiftModalOpen, setAdminGiftModalOpen] = useState(false);
  const [isAdminCoinModalOpen, setAdminCoinModalOpen] = useState(false);
  const [isCollectionModalOpen, setCollectionModalOpen] = useState(false);
  const [isMysteryBoxModalOpen, setMysteryBoxModalOpen] = useState(false);
  const [isEarnEnjoyHubOpen, setEarnEnjoyHubOpen] = useState(false);
  const [isMembershipModalOpen, setMembershipModalOpen] = useState(false);
  const [isCreateAccountModalOpen, setCreateAccountModalOpen] = useState(false);
  const [isLoginModalOpen, setLoginModalOpen] = useState(false);
  const [claimedGift, setClaimedGift] = useState<Gift | null>(null);
  const [friendLobbyPlayers, setFriendLobbyPlayers] = useState<(User | null)[]>([null, null, null, null]);
  const { toast } = useToast();
  const playSound = useAudio();
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  
  const allUsers = useMemo(() => Object.values(users), [users]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsInitialLoad(false);
      setScreen('lobby');
    }, 2500);
    return () => clearTimeout(timer);
  }, []);


  useEffect(() => {
    if (currentUser && friendLobbyPlayers[0] === null) {
      const newLobby = [...friendLobbyPlayers];
      newLobby[0] = currentUser;
      setFriendLobbyPlayers(newLobby);
    } else if (!currentUser && friendLobbyPlayers[0] !== null) {
      // User logged out, clear them from lobby
      setFriendLobbyPlayers([null, null, null, null]);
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

  const handleStartGame = useCallback((gameMode: 'computer' | 'pass-n-play', numPlayers?: 2 | 3 | 4, teamConfig?: '1v1' | '1v3' | '2v2') => {
    if (!currentUser) return;
    const freshCurrentUser = users[currentUser.uid];
    if (!freshCurrentUser) return;

    playSound('click');
    let playersForGame: User[] = [];

    if (gameMode === 'pass-n-play' && numPlayers) {
        playersForGame = [freshCurrentUser];
        for (let i = 1; i < numPlayers; i++) {
            playersForGame.push({
                ...freshCurrentUser,
                uid: `P${i + 1}`,
                name: `Player ${i + 1}`,
                isBot: false,
                isHuman: true,
            } as User);
        }
    } else if (screen === 'friend-lobby') {
        playersForGame = friendLobbyPlayers.filter((p): p is User => p !== null)
    } else {
        playersForGame = [freshCurrentUser];
    }
    dispatchGameAction({ type: 'START_GAME', gameMode, players: playersForGame, allUsers: Object.values(users), teamConfig });
    setScreen('game');
  }, [currentUser, users, screen, friendLobbyPlayers, dispatchGameAction, playSound]);

  const handleLeaveGame = useCallback(() => {
    playSound('click');
    
    // Add 100 coins for finishing a game
    if (currentUser && (!currentUser.lastGameRewardClaimed || Date.now() - currentUser.lastGameRewardClaimed > 1000 * 60)) {
        let coinGain = 100;
        if(currentUser.activeBoosters?.['50_percent_coin_boost']) coinGain *= 1.5;
        if(currentUser.activeBoosters?.['100_percent_coin_boost']) coinGain *= 2;

        updateUser(currentUser.uid, { 
            score: (currentUser.score || 0) + Math.round(coinGain),
            lastGameRewardClaimed: Date.now(),
        });
        toast({
            title: "Game Finished!",
            description: `+${Math.round(coinGain)} coins for completing the game.`,
        });
    }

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
  }, [gameState, currentUser, updateUser, playSound, dispatchGameAction, toast]);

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
    if (!currentUser || currentUser.isGuest) {
      toast({
        title: "Account Required",
        description: "Please create an account to add friends.",
        variant: "destructive"
      });
      setCreateAccountModalOpen(true);
      return;
    }
    const result = addFriend(friendUID);
    if (result.success && result.requestSentTo) {
      addSentRequest(result.requestSentTo);
    }
    toast({
      title: result.success ? "Success" : "Error",
      description: result.message,
      variant: result.success ? 'default' : 'destructive',
    });
    if (result.success) {
      if (result.accepted) {
        const friend = users[friendUID];
        if (friend && currentUser) {
          setFriendLobbyPlayers([currentUser, friend, null, null]);
          setFriendsListModalOpen(false);
          setScreen('friend-lobby');
        }
      }
      setAddFriendModalOpen(false);
    }
  }, [addFriend, addSentRequest, toast, users, currentUser]);
  
  const handleFriendInviteToLobby = (user: User) => {
    const emptyIndex = friendLobbyPlayers.findIndex(p => p === null);
    if (emptyIndex === -1) {
        toast({ title: "Lobby is full!", variant: 'destructive'});
        return;
    }

    // Auto-accept for both bot and human for simplicity in this version
    const newLobby = [...friendLobbyPlayers];
    newLobby[emptyIndex] = user;
    setFriendLobbyPlayers(newLobby);
    toast({
        title: "Player Joined!",
        description: `${user.name} has joined the lobby.`,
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
        setAdminGiftModalOpen(true);
        setRedeemCodeModalOpen(false);
        return;
    }

    if (code === 'aditya6393724217') {
        setAdminCoinModalOpen(true);
        setRedeemCodeModalOpen(false);
        return;
    }
    
    toast({
        variant: "destructive",
        title: "Invalid Code",
        description: "The code you entered is not valid.",
    });
    setRedeemCodeModalOpen(false);
  }, [currentUser, toast]);

  const handleAdminCoinGrant = (amount: number) => {
    if (!currentUser) return;
    updateUser(currentUser.uid, {
        score: (currentUser.score || 0) + amount
    });
    toast({
        title: "Coins Added!",
        description: `You've received ${amount} coins!`,
    });
    setAdminCoinModalOpen(false);
  };

  const handlePurchase = (item: string, price: number | null = null) => {
    if (!currentUser) return;
    
     if (item === 'ad_for_coins') {
      const now = Date.now();
      const lastClaim = currentUser.lastAdCoinClaim || 0;
      if (now - lastClaim < 5 * 60 * 1000) { // 5 minute cooldown
        toast({ title: "Please wait!", description: "You can claim again in a few minutes.", variant: "destructive" });
        return;
      }
      updateUser(currentUser.uid, { 
          score: (currentUser.score || 0) + 100,
          lastAdCoinClaim: now
      });
      toast({ title: "Success!", description: "You received 100 coins." });
      return;
    }

    const skinItems = ['fire_effect', 'car_skin'];
    const isSkin = skinItems.includes(item);
    const isOwned = isSkin && currentUser.inventory?.includes(item);

    if (isSkin && isOwned) {
        updateUser(currentUser.uid, { activeSkin: item });
        toast({ title: 'Item Equipped!', description: `You equipped the ${item.replace(/_/g, ' ')}.` });
        return;
    }
    
    const costMap: Record<string, number> = {
        'protection_star': 100,
        'extra_move': 50,
        'shield': 50,
        'extra_roll': 50,
        '50_percent_coin_boost': 100,
        '100_percent_coin_boost': 200,
    };
    const cost = costMap[item as keyof typeof costMap];

    if (cost !== undefined && (currentUser.score || 0) < cost) {
        toast({ variant: 'destructive', title: 'Not enough coins!', description: `You need at least ${cost} coins to buy this item.` });
        return;
    }
    
    let newScore = currentUser.score || 0;
    if (cost !== undefined) {
        newScore -= cost;
    }
    
    let description = '';
    let updatedData: Partial<User> = { score: newScore };

    if (item === 'protection_star') {
        updatedData.protectionStars = (currentUser.protectionStars || 0) + 1;
        description = 'You bought 1 Protection Star!';
    } else if (item === 'extra_move' || item === 'shield' || item === 'extra_roll') {
        const newLifelines: User['lifelines'] = { ...currentUser.lifelines };
        if(item === 'extra_move') newLifelines.extraMoves += 1;
        if(item === 'shield') newLifelines.shields += 1;
        if(item === 'extra_roll') newLifelines.extraRolls += 1;
        updatedData.lifelines = newLifelines;
        description = `You bought 1 ${item.replace(/_/g, ' ')}!`;
    } else if (item.includes('membership')) {
        toast({
            title: "Coming Soon!",
            description: "Membership purchasing is not yet available.",
        });
        return;
    } else if (item === '50_percent_coin_boost' || item === '100_percent_coin_boost') {
        const newBoosters = { ...(currentUser.activeBoosters || {}) };
        newBoosters[item] = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
        updatedData.activeBoosters = newBoosters;
        description = `You activated a ${item.split('_')[0]}% coin boost for 24 hours!`;
    }

    updateUser(currentUser.uid, updatedData);
    if(description) toast({ title: 'Purchase Successful!', description });
  };

  const handleClaimReward = (type: 'coins' | 'stars') => {
      if (!currentUser) return;
      if (type === 'coins') {
        updateUser(currentUser.uid, {
            score: currentUser.score + 1000,
            lastCoinClaim: Date.now(),
        });
        toast({ title: "You claimed 1000 coins!"});
      } else {
        updateUser(currentUser.uid, {
            protectionStars: (currentUser.protectionStars || 0) + 5,
            lastStarClaim: Date.now(),
        });
        toast({ title: "You claimed 5 protection stars!"});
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
    setViewingProfile(null);
    toast({ title: "You have been logged out." });
    setScreen('lobby');
  }

  const handleLogin = (uid: string, pass: string) => {
    const success = login(uid, pass);
    if (success) {
      toast({ title: 'Login Successful!' });
      setLoginModalOpen(false);
      setScreen('lobby');
    } else {
      toast({ title: 'Login Failed', description: 'Invalid UID or password.', variant: 'destructive' });
    }
  }

  const handleCreateAccount = (name: string, uid: string, pass: string) => {
    try {
      const newUser = createUser(name, uid, pass, `https://i.pravatar.cc/150?u=${uid}`);
      toast({ title: 'Account Created!', description: 'Welcome to OMG Ludo!' });
      setCreateAccountModalOpen(false);
      setScreen('lobby');
    } catch(e: any) {
      toast({ title: 'Account Creation Failed', description: e.message, variant: 'destructive' });
    }
  }

  const handleClaimGift = (giftId: string) => {
    if (!currentUser) return;
    const gift = claimGift(currentUser.uid, giftId);
    if (gift) {
        playSound('gift');
        setClaimedGift(gift);
    }
  };
  
  const handleOpenMysteryBox = (cost: number) => {
     if (!currentUser) return false;
     if (currentUser.score < cost) {
         toast({ title: "Not enough coins!", variant: "destructive" });
         return false;
     }
     updateUser(currentUser.uid, { score: currentUser.score - cost });
     playSound('spin');
     return true;
  }

  if (isInitialLoad) {
    return <SplashScreen />;
  }

  const unreadGifts = currentUser?.mail.gifts.filter(g => !g.claimed).length || 0;
  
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
                  onMembershipClick={() => { setMembershipModalOpen(true); playSound('click'); }}
                  onFriendLobbyClick={() => { setScreen('friend-lobby'); playSound('click'); }}
                  onRankClick={() => { setRankModalOpen(true); playSound('click'); }}
                  onSpinClick={() => { setMysteryBoxModalOpen(true); playSound('click'); }}
                  onEarnEnjoyClick={() => { setEarnEnjoyHubOpen(true); playSound('click'); }}
                  unreadMailCount={unreadGifts}
                />
                <GameModes onStartGame={handleStartGame} onInviteFriendClick={() => { setFriendsListModalOpen(true); playSound('click'); }} />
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
                        onCreateAccount={() => setCreateAccountModalOpen(true)}
                        onLogin={() => setLoginModalOpen(true)}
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
                  onMembershipClick={() => { setMembershipModalOpen(true); playSound('click'); }}
                  onFriendLobbyClick={() => { setScreen('friend-lobby'); playSound('click'); }}
                  onRankClick={() => { setRankModalOpen(true); playSound('click'); }}
                  onSpinClick={() => { setMysteryBoxModalOpen(true); playSound('click'); }}
                  onEarnEnjoyClick={() => { setEarnEnjoyHubOpen(true); playSound('click'); }}
                  unreadMailCount={unreadGifts}
                />
                <GameModes onStartGame={handleStartGame} onInviteFriendClick={() => { setFriendsListModalOpen(true); playSound('click'); }} />
              </>
            );
    }
  }

  return (
    <div className={cn('app max-w-xs mx-auto min-h-dvh', !['game', 'splash'].includes(screen) && 'p-3')}>
      {currentUser && !['game', 'splash', 'friend-lobby'].includes(screen) && <TopBar user={currentUser} onProfileClick={() => handleViewProfile(currentUser)} />}
      
      {renderScreen()}

      <CreateAccountModal 
        isOpen={isCreateAccountModalOpen}
        onClose={() => setCreateAccountModalOpen(false)}
        onCreate={handleCreateAccount}
      />
      <LoginModal 
        isOpen={isLoginModalOpen}
        onClose={() => setLoginModalOpen(false)}
        onLogin={handleLogin}
      />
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
        onAddFriend={handleAddFriend}
      />
      <MailboxModal
        isOpen={isMailboxModalOpen}
        onClose={() => setMailboxModalOpen(false)}
        currentUser={currentUser}
        onClaim={handleClaimReward}
        onClaimGift={handleClaimGift}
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
       <AdminGiftModal
        isOpen={isAdminGiftModalOpen}
        onClose={() => setAdminGiftModalOpen(false)}
        onSend={(recipientUid, items) => { 
          sendGift(recipientUid, items as any);
        }}
        currentUser={currentUser}
      />
      <AdminCoinModal
        isOpen={isAdminCoinModalOpen}
        onClose={() => setAdminCoinModalOpen(false)}
        onGrant={handleAdminCoinGrant}
      />
      <ClaimRewardModal
        isOpen={!!claimedGift}
        onClose={() => setClaimedGift(null)}
        gift={claimedGift}
      />
       <RankModal
        isOpen={isRankModalOpen}
        onClose={() => setRankModalOpen(false)}
        currentUser={currentUser}
      />
      <CollectionModal
        isOpen={isCollectionModalOpen}
        onClose={() => setCollectionModalOpen(false)}
        currentUser={currentUser}
      />
      <MysteryBoxModal
        isOpen={isMysteryBoxModalOpen}
        onClose={() => setMysteryBoxModalOpen(false)}
        onOpen={handleOpenMysteryBox}
        currentUser={currentUser}
      />
       <MembershipModal
        isOpen={isMembershipModalOpen}
        onClose={() => setMembershipModalOpen(false)}
        onPurchase={handlePurchase}
      />
      {isEarnEnjoyHubOpen && (
        <EarnEnjoyHub
            isOpen={isEarnEnjoyHubOpen}
            onClose={() => setEarnEnjoyHubOpen(false)}
            playSound={(type) => playSound(type as 'win' | 'error')}
        />
      )}
    </div>
  );
}
