'use client';

import React, { useState, useEffect, useRef } from 'react';
import type { GameState, Player, PossibleMove, Lifeline } from '@/lib/types';
import LudoBoard from './ludo-board';
import { Button } from './ui/button';
import { Dices, Zap, ShieldCheck, HeartPulse, X, ChevronDown } from 'lucide-react';
import { getAiMove } from '@/ai/flows/ai-opponent';
import { aiMoveSuggestion } from '@/ai/flows/ai-move-suggestion';
import { useToast } from '@/hooks/use-toast';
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
import { Progress } from './ui/progress';
import { cn } from '@/lib/utils';
import { Crown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { useUserStore } from '@/hooks/use-user-store';


interface GameScreenProps {
  gameState: GameState;
  dispatch: React.Dispatch<any>;
  getPossibleMoves: (playerId: number, dice: number) => PossibleMove[];
  onLeave: () => void;
  playSound: (
    type: 'roll' | 'move' | 'kill' | 'win' | 'click' | 'error' | 'shield'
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
    const hasMembership = player.membership && player.membership.expiresAt > Date.now();
    
    return (
        <div
            className="font-black text-xs text-white bg-black/50 px-2 py-1 rounded-md text-center flex-1 relative"
            style={{
                borderColor: isTurn ? playerColorCSS[player.color] : 'transparent',
                borderWidth: 2,
            }}
        >
            {player.isShielded && (
                <ShieldCheck className="w-3 h-3 text-cyan-300 absolute -top-1 -right-1" />
            )}
            <div 
                className={cn("truncate", hasMembership ? "golden-name" : "")} 
                style={{ color: hasMembership ? undefined : playerColorCSS[player.color] }}
            >
                {player.name}
            </div>
            <div className="text-xs text-yellow-400">{score} pts</div>
        </div>
    );
}

const TURN_DURATION = 15000; // 15 seconds

const getBiasedDiceRoll = (): number => {
    const rand = Math.random() * 100;
    if (rand < 40) return 6; // 40% for 6
    if (rand < 60) return 4; // 20% for 4
    if (rand < 70) return 5; // 10% for 5
    if (rand < 80) return 3; // 10% for 3
    if (rand < 90) return 2; // 10% for 2
    return 1; // 10% for 1
}

export default function GameScreen({
  gameState,
  dispatch,
  getPossibleMoves,
  onLeave,
  playSound,
}: GameScreenProps) {
  const { turn, players, diceVal, isRolling, winner, tokens, aiDifficulty, scores, gameMode, turnStartTime, usedExtraRoll } =
    gameState;
  const currentPlayer = players[turn];
  const [possibleMoves, setPossibleMoves] = useState<PossibleMove[]>([]);
  const [animatedDice, setAnimatedDice] = useState<number | null>(null);
  const [timerProgress, setTimerProgress] = useState(100);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [isSuggestingMove, setIsSuggestingMove] = useState(false);
  const { toast } = useToast();
  const { useLifeline } = useUserStore();
  const [showLifelineMenu, setShowLifelineMenu] = useState(false);
  const [showExtraMoveSelector, setShowExtraMoveSelector] = useState(false);

  // Timer logic
  useEffect(() => {
    if (winner || !turnStartTime || turn < 0) {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      setTimerProgress(100);
      return;
    }

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }

    timerIntervalRef.current = setInterval(() => {
        const elapsed = Date.now() - turnStartTime;
        const progress = Math.max(0, 100 - (elapsed / TURN_DURATION) * 100);
        setTimerProgress(progress);
    }, 100);
    
    return () => {
        if (timerIntervalRef.current) {
            clearInterval(timerIntervalRef.current);
        }
    };
  }, [turn, winner, turnStartTime, gameState.gameId]);

  const handleRollDice = () => {
    const isMyTurn = (gameMode === 'pass-n-play' && currentPlayer.isHuman) || (gameMode === 'computer' && turn === 0)
    if (isRolling || !isMyTurn || winner || diceVal !== null) return;
    
    playSound('roll');
    dispatch({ type: 'START_ROLL' });

    let rollCount = 0;
    const rollInterval = setInterval(() => {
      setAnimatedDice(Math.floor(Math.random() * 6) + 1);
      rollCount++;
      if (rollCount > 10) {
        clearInterval(rollInterval);
        const roll = getBiasedDiceRoll();
        dispatch({ type: 'SET_DICE_VAL', value: roll });
        setAnimatedDice(roll);
      }
    }, 50);
  };

  useEffect(() => {
    if (winner || turn < 0) return;
    
    if (!currentPlayer) return;

    // AI's turn to roll
    if (currentPlayer.isAI && !isRolling && diceVal === null) {
      const aiRoll = () => {
        playSound('roll');
        dispatch({ type: 'START_ROLL' });

        let rollCount = 0;
        const rollInterval = setInterval(() => {
          setAnimatedDice(Math.floor(Math.random() * 6) + 1);
          rollCount++;
          if (rollCount > 10) {
            clearInterval(rollInterval);
            const roll = getBiasedDiceRoll();
            dispatch({ type: 'SET_DICE_VAL', value: roll });
            setAnimatedDice(roll);
          }
        }, 50);
      };
      setTimeout(aiRoll, 500); // Faster AI Roll
      return;
    }

    if (diceVal !== null) {
      const moves = getPossibleMoves(turn, diceVal);
      setPossibleMoves(moves);

      if (moves.length === 0) {
        setTimeout(() => dispatch({ type: 'NEXT_TURN' }), 500);
      } else if (moves.length === 1) {
         // Auto-move if only one option, for both human and AI
        setTimeout(() => handleTokenMove(moves[0].tokenIndex), 500);
      } else if (currentPlayer.isAI) {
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
            setTimeout(() => handleTokenMove(result.tokenIndex), 300); // Faster AI move
          } catch (e) {
            console.error('AI move failed, picking random', e);
            const randomMove = moves[Math.floor(Math.random() * moves.length)];
            setTimeout(() => handleTokenMove(randomMove.tokenIndex), 300);
          }
        };
        setTimeout(getAndPlayAiMove, 500); // Faster AI thinking
      }
    } else {
      setPossibleMoves([]);
      if (!isRolling) {
        setAnimatedDice(null);
      }
    }
  }, [diceVal, turn, currentPlayer, isRolling, winner, getPossibleMoves, dispatch, tokens, aiDifficulty, playSound, gameState.gameId]); 

  const handleTokenMove = (tokenIndex: number) => {
    if (diceVal === null) return;
    const move = getPossibleMoves(turn, diceVal).find((m) => m.tokenIndex === tokenIndex);
    
    const isHumanTurn = players[turn]?.isHuman;
    if (gameMode === 'computer' && players[turn]?.isAI) {
        // AI move is handled in useEffect, don't allow click
    } else if (isHumanTurn && !move) {
        playSound('error');
        return; // Invalid move for human
    } else if (!move) {
        return; // Invalid move for AI, should not happen
    }


    if (move.isKill) {
      playSound('kill');
    } else {
      playSound('move');
    }

    dispatch({ type: 'MOVE_TOKEN', playerId: turn, tokenIndex });
  };
  
  const handleSuggestion = async () => {
    if (isSuggestingMove || !currentPlayer.isHuman || diceVal === null || possibleMoves.length <= 1) return;
    setIsSuggestingMove(true);
    try {
        const suggestionInput = {
            boardState: JSON.stringify(tokens),
            playerTurn: turn,
            diceRoll: diceVal,
            possibleMoves: possibleMoves.map(m => ({ tokenIndex: m.tokenIndex, newPosition: m.newPosition })),
            gameRules: "Ludo rules: get an extra turn on 6, kill, or home. Must lap board to enter home stretch."
        };
        const result = await aiMoveSuggestion(suggestionInput);
        const { suggestedMove } = result;

        toast({
            title: "AI Suggestion",
            description: `Move token ${suggestedMove.tokenIndex + 1}. Reason: ${suggestedMove.reason}`,
        });

        // Highlight the suggested token
        setPossibleMoves(prev => {
            return prev.map(p => ({ ...p, isSuggestion: p.tokenIndex === suggestedMove.tokenIndex }));
        });

    } catch (error) {
        console.error("Failed to get AI suggestion:", error);
        toast({
            variant: 'destructive',
            title: "Suggestion Failed",
            description: "Could not get an AI suggestion at this time.",
        });
    } finally {
        setIsSuggestingMove(false);
    }
  };

  const handleUseLifeline = (lifeline: Lifeline) => {
    if (!currentPlayer.uid || !currentPlayer.lifelines) return;
    setShowLifelineMenu(false);

    switch (lifeline) {
        case 'extra_move':
            if (currentPlayer.lifelines.extraMoves > 0) {
                setShowExtraMoveSelector(true);
            } else {
                toast({ title: "No Extra Moves left!", variant: "destructive" });
            }
            break;
        case 'shield':
            if (currentPlayer.lifelines.shields > 0) {
                useLifeline(currentPlayer.uid, 'shield');
                dispatch({ type: 'ACTIVATE_SHIELD', playerId: currentPlayer.id });
                playSound('shield');
                toast({ title: "Shield Activated!", description: "You are safe for 20 seconds." });
            } else {
                toast({ title: "No Shields left!", variant: "destructive" });
            }
            break;
        case 'extra_roll':
             if (currentPlayer.lifelines.extraRolls > 0 && !usedExtraRoll) {
                useLifeline(currentPlayer.uid, 'extra_roll');
                dispatch({ type: 'USE_EXTRA_ROLL' });
                toast({ title: "Extra Roll!", description: "You get another roll after this." });
            } else {
                toast({ title: usedExtraRoll ? "Already used this turn" : "No Extra Rolls left!", variant: "destructive" });
            }
            break;
    }
  };

  const handleExtraMoveSelect = (value: number) => {
    if (!currentPlayer.uid) return;
    setShowExtraMoveSelector(false);
    useLifeline(currentPlayer.uid, 'extra_move');
    dispatch({ type: 'SET_DICE_VAL', value: value });
    setAnimatedDice(value);
    toast({ title: "Extra Move Used!", description: `You chose to move ${value} steps.` });
  };


  const diceColor = currentPlayer ? playerColorCSS[currentPlayer.color] : 'hsl(var(--primary))';
  const isPlayerTurn = (gameMode === 'pass-n-play' && currentPlayer?.isHuman) || (gameMode === 'computer' && turn === 0);
  const canRoll = !isRolling && winner === null && isPlayerTurn && diceVal === null;

  return (
    <div className="relative flex flex-col h-full items-center justify-between py-2">
      
      <div className="w-full flex justify-between items-center absolute top-2 z-20 px-2 gap-2">
         <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="destructive"
              size="sm"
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
        
        <Popover open={showLifelineMenu} onOpenChange={setShowLifelineMenu}>
          <PopoverTrigger asChild>
             <Button
                variant="secondary"
                size="sm"
                className="font-bold"
                disabled={!isPlayerTurn || winner !== null}
            >
                <HeartPulse className="mr-2 h-4 w-4" />
                Lifelines
                <ChevronDown className="ml-1 h-4 w-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-56 p-2">
            <div className="grid gap-2">
                <Button variant="ghost" className="w-full justify-start" onClick={() => { handleSuggestion(); setShowLifelineMenu(false); }}>
                    <HeartPulse className="mr-2 h-4 w-4" /> AI Suggestion
                </Button>
                 <Button variant="ghost" className="w-full justify-start" onClick={() => handleUseLifeline('extra_move')} disabled={(currentPlayer?.lifelines?.extraMoves || 0) <= 0 || diceVal !== null}>
                    <Zap className="mr-2 h-4 w-4" /> Extra Move ({currentPlayer?.lifelines?.extraMoves || 0})
                </Button>
                 <Button variant="ghost" className="w-full justify-start" onClick={() => handleUseLifeline('shield')} disabled={(currentPlayer?.lifelines?.shields || 0) <= 0}>
                    <ShieldCheck className="mr-2 h-4 w-4" /> Shield ({currentPlayer?.lifelines?.shields || 0})
                </Button>
                 <Button variant="ghost" className="w-full justify-start" onClick={() => handleUseLifeline('extra_roll')} disabled={(currentPlayer?.lifelines?.extraRolls || 0) <= 0 || usedExtraRoll}>
                    <Dices className="mr-2 h-4 w-4" /> Extra Roll ({currentPlayer?.lifelines?.extraRolls || 0})
                </Button>
            </div>
          </PopoverContent>
        </Popover>
        
      </div>

      {showExtraMoveSelector && (
        <div className="absolute inset-0 bg-black/80 z-30 flex items-center justify-center">
            <div className="bg-card p-4 rounded-lg shadow-lg">
                <h3 className="font-bold text-center mb-4">Choose Your Move</h3>
                <div className="grid grid-cols-3 gap-2">
                    {[1, 2, 3, 4, 5, 6].map(num => (
                        <Button key={num} onClick={() => handleExtraMoveSelect(num)} className="text-2xl h-14 w-14">{num}</Button>
                    ))}
                </div>
                <Button variant="ghost" size="sm" className="w-full mt-4" onClick={() => setShowExtraMoveSelector(false)}>Cancel</Button>
            </div>
        </div>
      )}

      <div className="relative w-full max-w-xs aspect-square mt-16">
        <LudoBoard
          tokens={tokens}
          players={players}
          onTokenClick={handleTokenMove}
          highlightedTokens={possibleMoves}
          isHumanTurn={isPlayerTurn && diceVal !== null && possibleMoves.length > 1}
          turnPlayerId={turn}
        />
      </div>
      
      <div className="w-full max-w-xs mt-2 px-2">
        <Progress value={timerProgress} className="h-2 bg-black/30" />
      </div>


      <div className="w-full max-w-xs flex justify-between items-end px-2 gap-2 mt-3">
        {players.map(p => <PlayerInfo key={p.id} player={p} score={scores[p.id]} isTurn={turn === p.id} />)}
      </div>

      <div className="w-full flex justify-center items-center h-24 mt-2">
        <Button
          className="w-24 h-24 rounded-full text-5xl font-black shadow-lg border-4 border-white/50 flex items-center justify-center"
          style={{ backgroundColor: diceColor }}
          onClick={handleRollDice}
          disabled={!canRoll}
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

    
