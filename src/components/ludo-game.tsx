"use client";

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
import { AddFriendModal, CreateAccountModal, FriendsListModal, MailboxModal, RankModal, ShopModal, RedeemCodeModal } from '@/components/modals';
import { useToast } from "@/hooks/use-toast";
import GameOverScreen from './game-over-screen';
import { cn } from '@/lib/utils';
import GameModes from './game-modes';
import FriendLobby from './friend-lobby';

const useAudio = () => {
    const [audioCtx, setAudioCtx] = useState<AudioContext | null>(null);

    useEffect(() => {
        if (typeof window !== 'undefined' && !audioCtx) {
            try {
                const context = new (window.AudioContext || (window as any).webkitAudioContext)();
                setAudioCtx(context);
            } catch (e) {
                console.error("AudioContext not supported");
            }
        }
        return () => {
            audioCtx?.close();
        };
    }, [audioCtx]);

    const playSound = useCallback((type: 'roll' | 'move' | 'kill' | 'win' | 'click' | 'error') => {
        if (!audioCtx) return;
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        g.gain.setValueAtTime(0.1, audioCtx.currentTime);
        o.connect(g);
g.connect(audioCtx.destination);
        
        switch(type) {
            case 'roll': o.frequency.value = 660; break;
            case 'move': o.frequency.value = 440; break;
            case 'kill': o.frequency.value = 220; o.type = 'sawtooth'; break;
            case 'win': o.frequency.value = 880; break;
            case 'click': o.frequency.value = 523.25; break; // C5
            case 'error': o.frequency.value = 110; o.type = 'square'; break;
        }

        o.start();
        o.stop(audioCtx.currentTime + 0.1);
    }, [audioCtx]);

    return playSound;
};

export default function LudoGame() {
  const [screen, setScreen] = useState<Screen>('splash');
  const { users, currentUser, createUser, ensureGuestUser, updateUser, addFriend } = useUserStore();
  const { state: gameState, dispatch: dispatchGameAction, getPossibleMoves } = useGameEngine();
  const [isCreateAccountModalOpen, setCreateAccountModalOpen] = useState(false);
  const [isAddFriendModalOpen, setAddFriendModalOpen] = useState(false);
  const [isFriendsListModalOpen, setFriendsListModalOpen] = useState(false);
  const [isMailboxModalOpen, setMailboxModalOpen] = useState(false);
  const [isRankModalOpen, setRankModalOpen] = useState(false);
  const [isShopModalOpen, setShopModalOpen] = useState(false);
  const [isRedeemCodeModalOpen, setRedeemCodeModalOpen] = useState(false);
  const { toast } = useToast();
  const playSound = useAudio();
  
  const allUsers = useMemo(() => Object.values(users).sort((a,b) => (b.stars || 0) - (a.stars || 0)), [users]);

  useEffect(() => {
    const timer = setTimeout(() => {
      ensureGuestUser();
      setScreen('lobby');
    }, 2500);
    return () => clearTimeout(timer);
  }, [ensureGuestUser]);
  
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
    dispatchGameAction({ type: 'START_GAME', gameMode, humanPlayer: currentUser, allUsers: Object.values(users), teamConfig });
    setScreen('game');
  }, [currentUser, dispatchGameAction, playSound, users]);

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

  const handleCreateAccount = useCallback((name: string) => {
    const newUser = createUser(name);
    toast({
        title: "Account Created!",
        description: `Welcome, ${name}! Your UID is ${newUser.uid}.`,
    });
    setCreateAccountModalOpen(false);
  }, [createUser, toast]);

  const handleAddFriend = useCallback((friendUID: string) => {
    const result = addFriend(friendUID);
    toast({
        title: result.success ? "Friend Added" : "Error",
        description: result.message,
        variant: result.success ? 'default' : 'destructive'
    });
    if (result.success) {
      setAddFriendModalOpen(false);
    }
  }, [addFriend, toast]);
  
  const handleFriendInvite = () => {
    // This is a mock implementation. In a real app, this would involve WebSockets.
    toast({
      title: "Friend Invite Sent!",
      description: "Your friend has been invited to the lobby.",
    });
    setScreen('friend-lobby');
  }

  const handleRedeemCode = useCallback((code: string) => {
    if (code === '6393724217aditya' && currentUser) {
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

  if (screen === 'splash') {
    return <SplashScreen />;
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
                  onRankClick={() => { setRankModalOpen(true); playSound('click'); }}
                  onShopClick={() => { setShopModalOpen(true); playSound('click'); }}
                  onOnlineFriendsClick={() => { setFriendsListModalOpen(true); playSound('click'); }}
                />
                <GameModes onStartGame={handleStartGame} />
              </>
            );
        case 'friend-lobby':
            return currentUser && <FriendLobby 
                        currentUser={currentUser} 
                        onStartGame={handleStartGame}
                        onLeave={() => setScreen('lobby')}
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
             return currentUser && <ProfileScreen
                        user={currentUser}
                        allUsers={users}
                        onBack={() => { setScreen('lobby'); playSound('click'); }}
                        onRedeemClick={() => { setRedeemCodeModalOpen(true); playSound('click'); }}
                    />
        case 'leaderboard':
            return <LeaderboardScreen
                        users={allUsers}
                        onClose={() => { setScreen('lobby'); playSound('click'); }}
                    />
        default:
             return (
              <>
                <Lobby
                  onShowLeaderboard={() => { setScreen('leaderboard'); playSound('click'); }}
                  onAddFriendClick={() => { setAddFriendModalOpen(true); playSound('click'); }}
                  onMailClick={() => { setMailboxModalOpen(true); playSound('click'); }}
                  onRankClick={() => { setRankModalOpen(true); playSound('click'); }}
                  onShopClick={() => { setShopModalOpen(true); playSound('click'); }}
                  onOnlineFriendsClick={() => { setFriendsListModalOpen(true); playSound('click'); }}
                />
                <GameModes onStartGame={handleStartGame} />
              </>
            );
    }
  }

  return (
    <div className={cn('app max-w-md mx-auto min-h-dvh', screen !== 'game' && 'p-3')}>
      {currentUser && !['game', 'splash', 'friend-lobby'].includes(screen) && <TopBar user={currentUser} onProfileClick={() => { setScreen('profile'); playSound('click'); }} />}
      
      {renderScreen()}

      <CreateAccountModal
        isOpen={isCreateAccountModalOpen}
        onClose={() => setCreateAccountModalOpen(false)}
        onCreate={handleCreateAccount}
      />
      <AddFriendModal
        isOpen={isAddFriendModalOpen}
        onClose={() => setAddFriendModalOpen(false)}
        onAdd={handleAddFriend}
      />
      <FriendsListModal
        isOpen={isFriendsListModalOpen}
        onClose={() => setFriendsListModalOpen(false)}
        onInvite={handleFriendInvite}
      />
      <MailboxModal
        isOpen={isMailboxModalOpen}
        onClose={() => setMailboxModalOpen(false)}
      />
      <RankModal
        isOpen={isRankModalOpen}
        onClose={() => setRankModalOpen(false)}
      />
      <ShopModal
        isOpen={isShopModalOpen}
        onClose={() => setShopModalOpen(false)}
        onPurchase={(item) => {
            if (item === 'protection_star' && currentUser) {
                if (currentUser.score < 100) {
                     toast({
                        variant: 'destructive',
                        title: 'Not enough coins!',
                        description: 'You need at least 100 coins to buy a Protection Star.',
                    });
                    return;
                }
                updateUser(currentUser.uid, {
                    score: currentUser.score - 100,
                    protectionStars: (currentUser.protectionStars || 0) + 1
                });
                toast({
                    title: 'Purchase Successful',
                    description: 'You bought 1 Protection Star!',
                });
            }
        }}
        currentUser={currentUser}
      />
       <RedeemCodeModal
        isOpen={isRedeemCodeModalOpen}
        onClose={() => setRedeemCodeModalOpen(false)}
        onRedeem={handleRedeemCode}
      />
    </div>
  );
}
