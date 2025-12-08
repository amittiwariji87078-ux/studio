'use server';

/**
 * @fileOverview AI move suggestion flow for Ludo Arena.
 *
 * - aiMoveSuggestion - A function that suggests the optimal move for the current player.
 * - AiMoveSuggestionInput - The input type for the aiMoveSuggestion function.
 * - AiMoveSuggestionOutput - The return type for the aiMoveSuggestion function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AiMoveSuggestionInputSchema = z.object({
  boardState: z.string().describe('The current state of the Ludo board as a stringified JSON.'),
  playerTurn: z.number().describe('The ID of the player whose turn it is (0, 1, 2, or 3).'),
  diceRoll: z.number().describe('The result of the dice roll (1-6).'),
  possibleMoves: z.array(z.object({
    tokenIndex: z.number().describe('The index of the token to move (0, 1, 2, or 3).'),
    newPosition: z.number().describe('The new position of the token after the move.'),
  })).describe('The list of all possible moves that can be made.'),
  gameRules: z.string().describe('The rules of Ludo in detail. Pay close attention to the conditions for getting an extra turn.'),
});
export type AiMoveSuggestionInput = z.infer<typeof AiMoveSuggestionInputSchema>;

const AiMoveSuggestionOutputSchema = z.object({
  suggestedMove: z.object({
    tokenIndex: z.number().describe('The index of the token to move (0, 1, 2, or 3).'),
    newPosition: z.number().describe('The new position of the token after the move.'),
    reason: z.string().describe('The reason why this move is suggested.'),
  }).describe('The AI-suggested move'),
});
export type AiMoveSuggestionOutput = z.infer<typeof AiMoveSuggestionOutputSchema>;

export async function aiMoveSuggestion(input: AiMoveSuggestionInput): Promise<AiMoveSuggestionOutput> {
  return aiMoveSuggestionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'aiMoveSuggestionPrompt',
  input: {schema: AiMoveSuggestionInputSchema},
  output: {schema: AiMoveSuggestionOutputSchema},
  prompt: `You are an expert Ludo strategist. Given the current board state, the player's turn, the dice roll, and the possible moves, you must suggest the optimal move for the player.

  Here are the detailed Ludo game rules: {{{gameRules}}}

  Key Rules to remember:
  - A player gets an extra turn if they roll a 6, capture an opponent's token, or get a token to the finish position (100).
  - A token must complete a full lap of the board before it can enter its home stretch.
  - Prioritize moves that lead to capturing an opponent, reaching home, or landing on a safe zone, especially if it gives you an extra turn.

  Here is the current board state: {{{boardState}}}

  It is Player {{{playerTurn}}}'s turn. The player rolled a {{{diceRoll}}}.

  Here are the possible moves:
  {{#each possibleMoves}}
  - Token Index: {{{tokenIndex}}}, New Position: {{{newPosition}}}
  {{/each}}

  Based on the game rules and the current board state, choose the best move for the player and explain why.
  Ensure you respond with a valid JSON object conforming to the schema.`, 
});

const aiMoveSuggestionFlow = ai.defineFlow(
  {
    name: 'aiMoveSuggestionFlow',
    inputSchema: AiMoveSuggestionInputSchema,
    outputSchema: AiMoveSuggestionOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
