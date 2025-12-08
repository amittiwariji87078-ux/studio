"use client";

import React, { useState, useEffect } from 'react';
import type { GameState, User } from '@/lib/types';
import LudoBoard from './ludo-board';
import { Button } from './ui/button';
import { Dices } from 'lucide-react';
import { getAiMove } from '@/ai/flows/ai-opponent';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { cn } from '@/lib/utils';
import { playerColorCSS } from '@/lib/game-constants';

interface GameScreenProps {
  gameState: GameState;
  dispatch: React.Dispatch<any>;
  getPossibleMoves: (playerId: number, dice: number) => any[];
  onLeave: () => void;
  updateUser: (uid: string, data: Partial<User>) => void;
  playSound: (type: 'roll' | 'move' | 'kill' | 'win' | 'click' | 'error') => void;
}

export default function GameScreen({ gameState, dispatch, getPossibleMoves, onLeave, updateUser, playSound }: GameScreenProps) {
  const { turn, players, diceVal, isRolling, winner, tokens, aiDifficulty } = gameState;
  const currentPlayer = players[turn];
  const [possibleMoves, setPossibleMoves] = useState<any[]>([]);
  const [highlightedSuggestion, setHighlightedSuggestion] = useState<number | null>(null);

  const handleRollDice = () => {
    if (diceVal !== null || isRolling || !currentPlayer.isHuman) return;
    playSound('roll');
    dispatch({ type: 'START_ROLL' });
    setTimeout(() => {
      const roll = Math.floor(Math.random() * 6) + 1;
      dispatch({ type: 'SET_DICE_VAL', value: roll });
    }, 100); // Reduced delay for faster response
  };
  
  useEffect(() => {
    if (diceVal !== null) {
      const moves = getPossibleMoves(turn, diceVal);
      setPossibleMoves(moves);

      if (moves.length === 0) {
        setTimeout(() => dispatch({ type: 'NEXT_TURN' }), 1000);
      } else if (moves.length === 1) {
        // Automatically move if there's only one possible move
        setTimeout(() => handleTokenMove(moves[0].tokenIndex), 500);
      } else if (currentPlayer.isAI) {
        const getAndPlayAiMove = async () => {
          const aiMoveData = {
            boardState: JSON.stringify(tokens),
            diceRoll: diceVal,
            playerId: turn,
            possibleMoves: moves.map(m => ({tokenIndex: m.tokenIndex, targetPosition: m.newPosition, killsOpponent: false, reachesHome: false})),
            difficulty: aiDifficulty,
          };
          try {
            const result = await getAiMove(aiMoveData);
            setTimeout(() => handleTokenMove(result.tokenIndex), 500);
          } catch(e) {
            console.error("AI move failed, picking random", e);
            const randomMove = moves[Math.floor(Math.random() * moves.length)];
            setTimeout(() => handleTokenMove(randomMove.tokenIndex), 500);
          }
        };
        getAndPlayAiMove();
      }
    } else {
      setPossibleMoves([]);
    }
  }, [diceVal, turn]);

  const handleTokenMove = (tokenIndex: number) => {
    if (diceVal === null) return;
    const move = possibleMoves.find(m => m.tokenIndex === tokenIndex);
    if (!move) {
      playSound('error');
      return;
    }

    playSound('move');
    dispatch({ type: 'MOVE_TOKEN', playerId: turn, tokenIndex });

    if (diceVal !== 6 && !winner) {
      setTimeout(() => dispatch({ type: 'NEXT_TURN' }), 500);
    } else {
      setTimeout(() => dispatch({ type: 'SET_DICE_VAL', value: null }), 500);
    }
    setHighlightedSuggestion(null);
  };

  const diceColor = playerColorCSS[currentPlayer.color];

  return (
    <div className="flex flex-col h-full items-center justify-between p-4">
        
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30">
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm" className="bg-yellow-400 text-black hover:bg-yellow-500 font-bold">Exit</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure you want to exit?</AlertDialogTitle>
                        <AlertDialogDescription>Your current game progress will be lost.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogAction onClick={onLeave}>Confirm Exit</AlertDialogAction>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                </AlertDialogContent>
            </AlertDialog>
        </div>

        <div className="w-full flex justify-between items-center absolute top-16 px-4">
             <h2 className="font-black text-lg text-white bg-black/30 px-3 py-1 rounded-md">{players[0].name}</h2>
             <h2 className="font-black text-lg text-white bg-black/30 px-3 py-1 rounded-md">{players[1].name}</h2>
        </div>

        <div className="relative w-full max-w-md aspect-square mt-24">
            <LudoBoard
                tokens={tokens}
                players={players}
                onTokenClick={handleTokenMove}
                highlightedTokens={possibleMoves.map(m => m.tokenIndex)}
                highlightedSuggestion={highlightedSuggestion}
                isHumanTurn={currentPlayer.isHuman && diceVal !== null}
                turnPlayerId={turn}
            />
        </div>
        
        <div className="w-full flex justify-between items-center absolute bottom-16 px-4">
             <h2 className="font-black text-lg text-white bg-black/30 px-3 py-1 rounded-md">{players[3].name}</h2>
             <h2 className="font-black text-lg text-white bg-black/30 px-3 py-1 rounded-md">{players[2].name}</h2>
        </div>

        <div className="absolute bottom-4">
            <Button
              className="w-24 h-24 rounded-full text-5xl font-black shadow-lg border-4 border-white/50"
              style={{ backgroundColor: diceColor }}
              onClick={handleRollDice}
              disabled={diceVal !== null || isRolling || winner !== null || !currentPlayer.isHuman}
            >
              {isRolling ? <Dices className="animate-spin w-10 h-10" /> : diceVal || '🎲'}
            </Button>
        </div>
        
        {winner && (
            <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center text-center p-4 rounded-lg z-20">
                <p className="text-4xl font-black text-green-300">Congratulations {winner.name}!</p>
                <Button onClick={onLeave} className="mt-4 text-xl px-6 py-4">Back to Lobby</Button>
            </div>
        )}
    </div>
  );
}
