'use client';

import React, { useState, useEffect } from 'react';
import type { GameState, Player } from '@/lib/types';
import LudoBoard from './ludo-board';
import { Button } from './ui/button';
import { Dices } from 'lucide-react';
import { getAiMove } from '@/ai/flows/ai-opponent';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './ui/alert-dialog';
import { playerColorCSS } from '@/lib/game-constants';

interface GameScreenProps {
  gameState: GameState;
  dispatch: React.Dispatch<any>;
  getPossibleMoves: (playerId: number, dice: number) => any[];
  onLeave: () => void;
  playSound: (
    type: 'roll' | 'move' | 'kill' | 'win' | 'click' | 'error'
  ) => void;
}

const PlayerInfo = ({
  player,
  score,
  isTurn,
}: {
  player?: Player;
  score?: number;
  isTurn: boolean;
}) => {
    if (!player || score === undefined) return <div className="w-28 h-10" />; // Placeholder for alignment
    return (
        <div
            className="font-black text-sm text-white bg-black/50 px-3 py-1 rounded-md text-center"
            style={{
                borderColor: isTurn ? playerColorCSS[player.color] : 'transparent',
                borderWidth: 2,
                minWidth: '110px'
            }}
        >
            <div style={{ color: playerColorCSS[player.color] }} className="truncate">{player.name}</div>
            <div className="text-xs text-yellow-400">{score} pts</div>
        </div>
    );
}

export default function GameScreen({
  gameState,
  dispatch,
  getPossibleMoves,
  onLeave,
  playSound,
}: GameScreenProps) {
  const { turn, players, diceVal, isRolling, winner, tokens, aiDifficulty, scores, gameMode } =
    gameState;
  const currentPlayer = players[turn];
  const [possibleMoves, setPossibleMoves] = useState<any[]>([]);
  const [animatedDice, setAnimatedDice] = useState<number | null>(null);

  const handleRollDice = () => {
    // In pass-n-play, any human can roll. In computer mode, only the primary human.
    const isMyTurn = (gameMode === 'pass-n-play' && currentPlayer.isHuman) || (gameMode === 'computer' && turn === 0)
    if (isRolling || !isMyTurn || winner) return;
    
    playSound('roll');
    dispatch({ type: 'START_ROLL' });

    let rollCount = 0;
    const rollInterval = setInterval(() => {
      setAnimatedDice(Math.floor(Math.random() * 6) + 1);
      rollCount++;
      if (rollCount > 10) {
        // animate for a short duration
        clearInterval(rollInterval);
        const roll = Math.floor(Math.random() * 6) + 1;
        dispatch({ type: 'SET_DICE_VAL', value: roll });
        setAnimatedDice(roll);
      }
    }, 50);
  };

  useEffect(() => {
    if (diceVal !== null && !winner) {
      const moves = getPossibleMoves(turn, diceVal);
      setPossibleMoves(moves);

      if (moves.length === 0) {
        setTimeout(() => dispatch({ type: 'NEXT_TURN' }), 500);
      } else if (moves.length === 1) {
        // Automatically move if there's only one possible move
        setTimeout(() => handleTokenMove(moves[0].tokenIndex), 500);
      } else if (currentPlayer?.isAI) {
        const getAndPlayAiMove = async () => {
          const aiMoveData = {
            boardState: JSON.stringify(tokens),
            diceRoll: diceVal,
            playerId: turn,
            possibleMoves: moves.map((m) => ({
              tokenIndex: m.tokenIndex,
              targetPosition: m.newPosition,
              killsOpponent: m.isKill,
              reachesHome: m.newPosition === 100,
            })),
            difficulty: aiDifficulty,
          };
          try {
            const result = await getAiMove(aiMoveData);
            setTimeout(() => handleTokenMove(result.tokenIndex), 500);
          } catch (e) {
            console.error('AI move failed, picking random', e);
            const randomMove = moves[Math.floor(Math.random() * moves.length)];
            setTimeout(() => handleTokenMove(randomMove.tokenIndex), 500);
          }
        };
        setTimeout(getAndPlayAiMove, 500);
      }
    } else {
      setPossibleMoves([]);
      if (!isRolling) {
        setAnimatedDice(null);
      }
    }
  }, [diceVal, turn, currentPlayer?.isAI, winner]); // Ensure dependencies are correct

  const handleTokenMove = (tokenIndex: number) => {
    if (diceVal === null) return;
    const move = possibleMoves.find((m) => m.tokenIndex === tokenIndex);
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

    // The reducer now handles getsAnotherTurn, so we don't need explicit logic here
    if (!winner) {
      if (gameState.getsAnotherTurn) {
         setTimeout(() => dispatch({ type: 'SET_DICE_VAL', value: null }), 500);
      } else {
         setTimeout(() => dispatch({ type: 'NEXT_TURN' }), 500);
      }
    } else {
        playSound('win');
    }
  };

  const diceColor = currentPlayer ? playerColorCSS[currentPlayer.color] : 'hsl(var(--primary))';

  const isPlayerTurn = (gameMode === 'pass-n-play' && currentPlayer?.isHuman) || (gameMode === 'computer' && turn === 0)

  return (
    <div className="relative flex flex-col h-full items-center justify-between py-4">
      {/* Top Bar with Exit Button */}
      <div className="w-full flex justify-center items-center absolute top-4 z-20">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="destructive"
              size="sm"
              className="bg-yellow-400 text-black hover:bg-yellow-500 font-bold"
            >
              Exit
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure you want to exit?</AlertDialogTitle>
              <AlertDialogDescription>
                Your current game progress will be lost.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogAction onClick={onLeave}>Confirm Exit</AlertDialogAction>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* Top Player Info */}
      <div className="w-full max-w-md flex justify-between items-start px-2 absolute top-16">
        <PlayerInfo player={players[0]} score={scores[0]} isTurn={turn === 0} />
        <PlayerInfo player={players[1]} score={scores[1]} isTurn={turn === 1} />
      </div>
      
      {/* Ludo Board */}
      <div className="relative w-full max-w-md aspect-square my-auto">
        <LudoBoard
          tokens={tokens}
          players={players}
          onTokenClick={handleTokenMove}
          highlightedTokens={possibleMoves.map((m) => m.tokenIndex)}
          isHumanTurn={isPlayerTurn && diceVal !== null}
          turnPlayerId={turn}
        />
      </div>

       {/* Bottom Player Info */}
      <div className="w-full max-w-md flex justify-between items-end px-2 absolute bottom-28">
        <PlayerInfo player={players[3]} score={scores[3]} isTurn={turn === 3} />
        <PlayerInfo player={players[2]} score={scores[2]} isTurn={turn === 2} />
      </div>

      {/* Dice Area */}
      <div className="w-full flex justify-center items-center h-24 absolute bottom-4">
        <Button
          className="w-24 h-24 rounded-full text-5xl font-black shadow-lg border-4 border-white/50 flex items-center justify-center"
          style={{ backgroundColor: diceColor }}
          onClick={handleRollDice}
          disabled={isRolling || winner !== null || !isPlayerTurn || diceVal !== null}
        >
          {isRolling ? (
            <Dices className="animate-spin w-12 h-12" />
          ) : (
            animatedDice || '🎲'
          )}
        </Button>
      </div>
    </div>
  );
}
