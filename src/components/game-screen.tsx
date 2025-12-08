"use client";

import React, { useState, useEffect } from 'react';
import type { GameState } from '@/lib/types';
import LudoBoard from './ludo-board';
import { Button } from './ui/button';
import { Dices } from 'lucide-react';
import { getAiMove } from '@/ai/flows/ai-opponent';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { playerColorCSS } from '@/lib/game-constants';

interface GameScreenProps {
  gameState: GameState;
  dispatch: React.Dispatch<any>;
  getPossibleMoves: (playerId: number, dice: number) => any[];
  onLeave: () => void;
  playSound: (type: 'roll' | 'move' | 'kill' | 'win' | 'click' | 'error') => void;
}

const PlayerInfo = ({ player, score, isTurn }: { player: GameState['players'][0], score: number, isTurn: boolean }) => (
    <div className="font-black text-lg text-white bg-black/50 px-3 py-1 rounded-md text-center" style={{ borderColor: isTurn ? playerColorCSS[player.color] : 'transparent', borderWidth: 2}}>
        <div>{player.name}</div>
        <div className="text-sm text-yellow-400">{score} pts</div>
    </div>
);

export default function GameScreen({ gameState, dispatch, getPossibleMoves, onLeave, playSound }: GameScreenProps) {
  const { turn, players, diceVal, isRolling, winner, tokens, aiDifficulty, scores } = gameState;
  const currentPlayer = players[turn];
  const [possibleMoves, setPossibleMoves] = useState<any[]>([]);

  const handleRollDice = () => {
    if (diceVal !== null || isRolling || !currentPlayer.isHuman) return;
    playSound('roll');
    dispatch({ type: 'START_ROLL' });
    setTimeout(() => {
      const roll = Math.floor(Math.random() * 6) + 1;
      dispatch({ type: 'SET_DICE_VAL', value: roll });
    }, 300); // Animation duration for dice roll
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
            possibleMoves: moves.map(m => ({tokenIndex: m.tokenIndex, targetPosition: m.newPosition, killsOpponent: m.isKill, reachesHome: m.newPosition === 100})),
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
  }, [diceVal, turn, currentPlayer.isAI, getPossibleMoves, dispatch, tokens, turn, aiDifficulty]);

  const handleTokenMove = (tokenIndex: number) => {
    if (diceVal === null) return;
    const move = possibleMoves.find(m => m.tokenIndex === tokenIndex);
    if (!move) {
      playSound('error');
      return;
    }

    if (move.isKill) {
        playSound('kill');
    } else {
        playSound('move');
    }
    
    dispatch({ type: 'MOVE_TOKEN', playerId: turn, tokenIndex });

    if (diceVal !== 6 && !winner) {
      setTimeout(() => dispatch({ type: 'NEXT_TURN' }), 500);
    } else if (winner) {
        playSound('win');
    } else {
      setTimeout(() => dispatch({ type: 'SET_DICE_VAL', value: null }), 500);
    }
  };

  const diceColor = playerColorCSS[currentPlayer.color];

  return (
    <div className="relative flex flex-col h-full items-center justify-center p-1">
        
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30">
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

        <div className="w-full max-w-md absolute top-12 flex justify-between items-start px-2">
             <PlayerInfo player={players[0]} score={scores[0]} isTurn={turn === 0}/>
             <PlayerInfo player={players[1]} score={scores[1]} isTurn={turn === 1}/>
        </div>

        <div className="relative w-full max-w-md aspect-square">
            <LudoBoard
                tokens={tokens}
                players={players}
                onTokenClick={handleTokenMove}
                highlightedTokens={possibleMoves.map(m => m.tokenIndex)}
                isHumanTurn={currentPlayer.isHuman && diceVal !== null}
                turnPlayerId={turn}
            />
        </div>
        
        <div className="w-full max-w-md absolute bottom-12 flex justify-between items-end px-2">
             <PlayerInfo player={players[3]} score={scores[3]} isTurn={turn === 3}/>
             <PlayerInfo player={players[2]} score={scores[2]} isTurn={turn === 2}/>
        </div>

        <div className="absolute bottom-[-2rem] w-full flex justify-center items-center h-24">
            <Button
              className="w-24 h-24 rounded-full text-5xl font-black shadow-lg border-4 border-white/50 flex items-center justify-center"
              style={{ backgroundColor: diceColor }}
              onClick={handleRollDice}
              disabled={diceVal !== null || isRolling || winner !== null || !currentPlayer.isHuman}
            >
              {isRolling ? <Dices className="animate-spin w-12 h-12" /> : diceVal || '🎲'}
            </Button>
        </div>
    </div>
  );
}
