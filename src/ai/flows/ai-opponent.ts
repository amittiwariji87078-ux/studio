'use server';
/**
 * @fileOverview AI opponent for Ludo game with adjustable difficulty levels.
 *
 * - getAiMove - A function that determines the optimal move for the AI player.
 * - GetAiMoveInput - The input type for the getAiMove function.
 * - GetAiMoveOutput - The return type for the getAiMove function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GetAiMoveInputSchema = z.object({
  boardState: z.string().describe('The current state of the Ludo board as a string.'),
  diceRoll: z.number().describe('The value of the dice roll.'),
  playerId: z.number().describe('The ID of the AI player.'),
  possibleMoves: z.array(z.object({
    tokenIndex: z.number().describe('The index of the token to move.'),
    targetPosition: z.number().describe('The target position on the board.'),
    killsOpponent: z.boolean().describe('Whether the move results in killing opponent token.'),
    reachesHome: z.boolean().describe('Whether the move results in reaching home.'),
  })).describe('List of possible moves for the AI player.'),
  difficulty: z.enum(['easy', 'normal', 'hard']).describe('The difficulty level of the AI opponent.'),
});
export type GetAiMoveInput = z.infer<typeof GetAiMoveInputSchema>;

const GetAiMoveOutputSchema = z.object({
  tokenIndex: z.number().describe('The index of the token the AI should move.'),
  reasoning: z.string().describe('The reasoning behind the AI move selection.'),
});
export type GetAiMoveOutput = z.infer<typeof GetAiMoveOutputSchema>;

export async function getAiMove(input: GetAiMoveInput): Promise<GetAiMoveOutput> {
  return getAiMoveFlow(input);
}

const getAiMovePrompt = ai.definePrompt({
  name: 'getAiMovePrompt',
  input: {schema: GetAiMoveInputSchema},
  output: {schema: GetAiMoveOutputSchema},
  prompt: `You are an expert Ludo player AI, playing as player {{playerId}}. You are provided with the current board state, the dice roll, a list of possible moves, and the difficulty level.

Board State:
{{boardState}}

Dice Roll: {{diceRoll}}

Possible Moves:
{{#each possibleMoves}}
- Token Index: {{this.tokenIndex}}, Target Position: {{this.targetPosition}}, Kills Opponent: {{this.killsOpponent}}, Reaches Home: {{this.reachesHome}}
{{/each}}

Difficulty: {{difficulty}}

Based on the game rules, the current board state, and the difficulty level, select the best move for the AI player. Consider the following factors:

- Capturing opponent tokens is generally a good strategy.
- Reaching home is the ultimate goal.
- Avoid moving tokens to unsafe positions if possible.
- Easy difficulty should make more random moves.
- Hard difficulty should prioritize capturing and reaching home.

Return the index of the token to move and a brief explanation of your reasoning.

Output format: { \"tokenIndex\": <index>, \"reasoning\": \"<reason>\" }`,
});

const getAiMoveFlow = ai.defineFlow(
  {
    name: 'getAiMoveFlow',
    inputSchema: GetAiMoveInputSchema,
    outputSchema: GetAiMoveOutputSchema,
  },
  async input => {
    const {output} = await getAiMovePrompt(input);
    return output!;
  }
);
