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
import { CreateAccountModal } from '@/components/modals';
import { useToast } from "@/hooks/use-toast";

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
  const { toast } = useToast();
  const playSound = useAudio();
  
  const allUsers = useMemo(() => Object.values(users).sort((a,b) => b.score - a.score), [users]);

  useEffect(() => {
    const timer = setTimeout(() => {
      ensureGuestUser();
      setScreen('lobby');
    }, 2500);
    return () => clearTimeout(timer);
  }, [ensureGuestUser]);

  const handleStartGame = useCallback((gameMode: 'computer' | 'pass-n-play') => {
    if (!currentUser) return;
    playSound('click');
    dispatchGameAction({ type: 'START_GAME', gameMode, humanPlayer: currentUser });
    setScreen('game');
  }, [currentUser, dispatchGameAction, playSound]);

  const handleLeaveGame = useCallback(() => {
    playSound('click');
    if (gameState.winner) {
        const playerWon = gameState.winner.id === 0;
        updateUser(currentUser!.uid, {
            games: currentUser!.games + 1,
            wins: currentUser!.wins + (playerWon ? 1 : 0),
            score: currentUser!.score + (playerWon ? 50 : -10),
        });
    }
    setScreen('lobby');
  }, [gameState.winner, currentUser, updateUser, playSound]);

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
  }, [addFriend, toast]);
  
  if (screen === 'splash') {
    return <SplashScreen />;
  }

  return (
    <>
      {currentUser && <TopBar user={currentUser} />}
      
      {screen === 'lobby' && (
        <Lobby
          onStartGame={handleStartGame}
          onShowProfile={() => { setScreen('profile'); playSound('click'); }}
          onShowLeaderboard={() => { setScreen('leaderboard'); playSound('click'); }}
          onShowCreateAccount={() => setCreateAccountModalOpen(true)}
        />
      )}

      {screen === 'game' && gameState.gameMode && (
        <GameScreen
          gameState={gameState}
          dispatch={dispatchGameAction}
          getPossibleMoves={getPossibleMoves}
          onLeave={handleLeaveGame}
          updateUser={updateUser}
          playSound={playSound}
        />
      )}

      {screen === 'profile' && currentUser && (
        <ProfileScreen
          user={currentUser}
          allUsers={users}
          onBack={() => { setScreen('lobby'); playSound('click'); }}
          onAddFriend={handleAddFriend}
        />
      )}

      {screen === 'leaderboard' && (
        <LeaderboardScreen
          users={allUsers}
          onClose={() => { setScreen('lobby'); playSound('click'); }}
        />
      )}

      <CreateAccountModal
        isOpen={isCreateAccountModalOpen}
        onClose={() => setCreateAccountModalOpen(false)}
        onCreate={handleCreateAccount}
      />
    </>
  );
}
