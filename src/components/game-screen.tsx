'use client';

import React, { useState, useEffect } from 'react';
import type { GameState, Player } from '@/lib/types';
import LudoBoard from './ludo-board';
import { Button } from './ui/button';
import { Dices, Lightbulb } from 'lucide-react';
import { getAiMove } from '@/ai/flows/ai-opponent';
import { aiMoveSuggestion } from '@/ai/flows/ai-move-suggestion';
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
import { useToast } from '@/hooks/use-toast';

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
    if (!player || score === undefined || player.deactivated) return null;
    return (
        <div
            className="font-black text-xs text-white bg-black/50 px-2 py-1 rounded-md text-center flex-1"
            style={{
                borderColor: isTurn ? playerColorCSS[player.color] : 'transparent',
                borderWidth: 2,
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
  const { toast } = useToast();
  const [isSuggesting, setIsSuggesting] = useState(false);

  const handleRollDice = () => {
    const isMyTurn = (gameMode === 'pass-n-play' && currentPlayer.isHuman) || (gameMode === 'computer' && turn === 0)
    if (isRolling || !isMyTurn || winner) return;
    
    playSound('roll');
    dispatch({ type: 'START_ROLL' });

    let rollCount = 0;
    const rollInterval = setInterval(() => {
      setAnimatedDice(Math.floor(Math.random() * 6) + 1);
      rollCount++;
      if (rollCount > 10) {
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
  }, [diceVal, turn, currentPlayer?.isAI, winner]); 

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

  const handleSuggestion = async () => {
    if (!diceVal || possibleMoves.length <= 1 || isSuggesting) return;
    setIsSuggesting(true);
    try {
        const suggestionInput = {
            boardState: JSON.stringify(tokens),
            playerTurn: turn,
            diceRoll: diceVal,
            possibleMoves: possibleMoves.map(m => ({ tokenIndex: m.tokenIndex, newPosition: m.newPosition })),
            gameRules: "A player gets an extra turn for rolling a 6, capturing a token, or getting home. Capture is a high priority.",
        };
        const result = await aiMoveSuggestion(suggestionInput);
        toast({
            title: `💡 AI Suggests: Move Token ${result.suggestedMove.tokenIndex + 1}`,
            description: result.suggestedMove.reason,
        });
    } catch(e) {
        console.error("Suggestion failed", e);
        toast({ variant: 'destructive', title: "Suggestion Failed", description: "Couldn't get a suggestion from the AI."});
    } finally {
        setIsSuggesting(false);
    }
  };

  const diceColor = currentPlayer ? playerColorCSS[currentPlayer.color] : 'hsl(var(--primary))';
  const isPlayerTurn = (gameMode === 'pass-n-play' && currentPlayer?.isHuman) || (gameMode === 'computer' && turn === 0);

  return (
    <div className="relative flex flex-col h-full items-center justify-between py-2">
      
      <div className="w-full flex justify-center items-center absolute top-2 z-20 px-2 gap-2">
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
        
        <Button 
            size="sm" 
            variant="secondary" 
            onClick={handleSuggestion} 
            disabled={!isPlayerTurn || diceVal === null || possibleMoves.length <= 1 || isSuggesting}
            className="font-bold"
        >
            <Lightbulb className="w-4 h-4 mr-2" />
            Hint
        </Button>
      </div>

      <div className="relative w-full max-w-md aspect-square mt-16">
        <LudoBoard
          tokens={tokens}
          players={players}
          onTokenClick={handleTokenMove}
          highlightedTokens={possibleMoves.map((m) => m.tokenIndex)}
          isHumanTurn={isPlayerTurn && diceVal !== null}
          turnPlayerId={turn}
        />
      </div>

      <div className="w-full max-w-md flex justify-between items-end px-2 gap-2 mt-3">
        {players.map(p => <PlayerInfo key={p.id} player={p} score={scores[p.id]} isTurn={turn === p.id} />)}
      </div>

      <div className="w-full flex justify-center items-center h-24 mt-2">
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
