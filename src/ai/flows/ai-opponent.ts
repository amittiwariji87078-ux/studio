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
  prompt: `You are an expert Ludo strategist, playing as player {{playerId}}. You are provided with the current board state, the dice roll, a list of possible moves, and the difficulty level. Your goal is to win the game.

Game Rules:
- You get an extra turn if you roll a 6, capture an opponent's token, or move a token to the final home position (100).
- A token must complete a full lap of the board before it can enter its home color stretch.
- Landing on a safe zone (marked with a star) protects your token from being captured.
- Capturing an opponent's token sends it back to their base and gives you a score bonus and an extra turn. This is a very powerful move.

Board State:
{{boardState}}

Dice Roll: {{diceRoll}}

Possible Moves:
{{#each possibleMoves}}
- Token Index: {{this.tokenIndex}}, Target Position: {{this.targetPosition}}, Kills Opponent: {{this.killsOpponent}}, Reaches Home: {{this.reachesHome}}
{{/each}}

Difficulty: {{difficulty}}

Based on the game rules, the current board state, and the difficulty level, select the absolute best move for the AI player.
Analyze each move's strategic value.

- **Hard Difficulty**: Prioritize aggressive and strategic moves. Capturing opponent tokens is your top priority, especially if it gives you an extra turn. Also, prioritize moving tokens into the home stretch and to the final position. Always choose the move that gives you the biggest long-term advantage.
- **Normal Difficulty**: Play balanced. Look for opportunities to capture or move to safe zones, but don't take unnecessary risks.
- **Easy Difficulty**: Play less optimally. You might make more random or less strategic choices.

Return the index of the token to move and a brief explanation of your reasoning for choosing that specific move over the others.

Output format: { "tokenIndex": <index>, "reasoning": "<reason>" }`,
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
