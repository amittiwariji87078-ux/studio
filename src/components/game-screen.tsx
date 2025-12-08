"use client";

import React, { useState, useEffect } from 'react';
import type { GameState, User } from '@/lib/types';
import LudoBoard from './ludo-board';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader } from './ui/card';
import { Dices, RotateCcw, Save, FolderOpen, Trash2, Wand2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getAiMove } from '@/ai/flows/ai-opponent';
import { aiMoveSuggestion } from '@/ai/flows/ai-move-suggestion';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';

interface GameScreenProps {
  gameState: GameState;
  dispatch: React.Dispatch<any>;
  getPossibleMoves: (playerId: number, dice: number) => any[];
  onLeave: () => void;
  updateUser: (uid: string, data: Partial<User>) => void;
  playSound: (type: 'roll' | 'move' | 'kill' | 'win' | 'click' | 'error') => void;
}

export default function GameScreen({ gameState, dispatch, getPossibleMoves, onLeave, updateUser, playSound }: GameScreenProps) {
  const { turn, players, diceVal, isRolling, winner, tokens, aiDifficulty, history } = gameState;
  const currentPlayer = players[turn];
  const [possibleMoves, setPossibleMoves] = useState<any[]>([]);
  const [highlightedSuggestion, setHighlightedSuggestion] = useState<number | null>(null);
  const { toast } = useToast();

  const handleRollDice = () => {
    if (diceVal !== null || isRolling) return;
    playSound('roll');
    dispatch({ type: 'START_ROLL' });
    setTimeout(() => {
      const roll = Math.floor(Math.random() * 6) + 1;
      dispatch({ type: 'SET_DICE_VAL', value: roll });
    }, 500);
  };
  
  useEffect(() => {
    if (diceVal !== null) {
      const moves = getPossibleMoves(turn, diceVal);
      setPossibleMoves(moves);

      // No moves possible or rolled 6, auto next turn logic
      if (moves.length === 0) {
        setTimeout(() => dispatch({ type: 'NEXT_TURN' }), 1000);
      } else if (moves.length === 1) {
        // Auto-move if only one option, except for human
        if (!currentPlayer.isHuman) {
          setTimeout(() => handleTokenMove(moves[0].tokenIndex), 1000);
        }
      } else if (currentPlayer.isAI) {
        // AI logic for multiple moves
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

    // Next turn logic
    if (diceVal !== 6 && !winner) {
      setTimeout(() => dispatch({ type: 'NEXT_TURN' }), 500);
    } else {
      // Allow another roll on 6
      setTimeout(() => dispatch({ type: 'SET_DICE_VAL', value: null }), 500);
    }
    setHighlightedSuggestion(null);
  };

  const handleGetSuggestion = async () => {
    if (diceVal === null || !currentPlayer.isHuman || possibleMoves.length <= 1) return;
    try {
        const suggestion = await aiMoveSuggestion({
            boardState: JSON.stringify(tokens),
            playerTurn: turn,
            diceRoll: diceVal,
            possibleMoves: possibleMoves,
            gameRules: "Standard Ludo rules apply. Killing an opponent's piece sends it back to their base. Landing on a safe spot protects the token. Rolling a 6 gives another turn. A token must land exactly in the home triangle to finish.",
        });
        toast({ title: "AI Suggestion", description: suggestion.suggestedMove.reason });
        setHighlightedSuggestion(suggestion.suggestedMove.tokenIndex);
    } catch(e) {
        console.error("AI suggestion failed", e);
        toast({ title: "Error", description: "Could not get AI suggestion.", variant: 'destructive'});
    }
  };

  const turnInfoText = winner
    ? `${winner.name} wins!`
    : isRolling
    ? 'Rolling...'
    : `Turn: ${currentPlayer.name}`;

  return (
    <Card className="bg-gradient-to-b from-white/5 to-transparent border-white/10 mt-3 shadow-lg shadow-black/30">
      <CardHeader className="p-4">
        <div className="flex justify-between items-center">
          <h2 className="font-black text-lg text-white">Ludo Game</h2>
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="destructive">Exit</Button>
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
      </CardHeader>
      <CardContent className="p-4 pt-0">
        <LudoBoard
            tokens={tokens}
            players={players}
            onTokenClick={handleTokenMove}
            highlightedTokens={possibleMoves.map(m => m.tokenIndex)}
            highlightedSuggestion={highlightedSuggestion}
            isHumanTurn={currentPlayer.isHuman && diceVal !== null}
            turnPlayerId={turn}
        />
        <div className="flex items-center gap-3 mt-4">
          <div className="w-16 h-16 rounded-xl bg-gradient-to-b from-[#06142a] to-[#07294b] flex items-center justify-center text-3xl font-black border-2 border-white/5 text-muted-foreground">
            {isRolling ? <Dices className="animate-spin" /> : diceVal || '-'}
          </div>
          <Button
            className="text-base font-black px-4 py-6 bg-accent text-accent-foreground hover:bg-accent/90"
            onClick={handleRollDice}
            disabled={diceVal !== null || isRolling || winner !== null || !currentPlayer.isHuman}
          >
            ROLL
          </Button>
          <div className="ml-auto text-muted-foreground font-bold text-lg">{turnInfoText}</div>
        </div>
        
        <div className="grid grid-cols-3 gap-2 mt-3">
          <Select defaultValue={aiDifficulty} onValueChange={(v: 'easy'|'normal'|'hard') => dispatch({ type: 'SET_AI_DIFFICULTY', difficulty: v })} disabled={gameState.gameMode !== 'computer'}>
              <SelectTrigger>
                  <SelectValue placeholder="AI Difficulty" />
              </SelectTrigger>
              <SelectContent>
                  <SelectItem value="easy">AI: Easy</SelectItem>
                  <SelectItem value="normal">AI: Normal</SelectItem>
                  <SelectItem value="hard">AI: Hard</SelectItem>
              </SelectContent>
          </Select>
          <Button variant="secondary" onClick={() => dispatch({type: 'UNDO_MOVE'})} disabled={history.length === 0}><RotateCcw className="w-4 h-4 mr-2" /> Undo</Button>
          <Button variant="secondary" onClick={handleGetSuggestion} disabled={!currentPlayer.isHuman || possibleMoves.length <= 1}><Wand2 className="w-4 h-4 mr-2" /> Suggest</Button>
        </div>

        {winner && (
            <div className="text-center mt-4 p-4 bg-green-500/20 rounded-lg">
                <p className="text-2xl font-black text-green-300">Congratulations {winner.name}!</p>
                <Button onClick={onLeave} className="mt-2">Back to Lobby</Button>
            </div>
        )}
      </CardContent>
    </Card>
  );
}
