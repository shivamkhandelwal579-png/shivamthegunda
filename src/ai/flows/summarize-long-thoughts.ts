// Summarize Long Thoughts Flow
'use server';
/**
 * @fileOverview A flow for summarizing long thoughts using Genkit.
 *
 * - summarizeLongThought - A function that summarizes a long thought.
 * - SummarizeLongThoughtInput - The input type for the summarizeLongThought function.
 * - SummarizeLongThoughtOutput - The return type for the summarizeLongThought function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeLongThoughtInputSchema = z.object({
  thought: z.string().describe('The long thought to be summarized.'),
});
export type SummarizeLongThoughtInput = z.infer<typeof SummarizeLongThoughtInputSchema>;

const SummarizeLongThoughtOutputSchema = z.object({
  summary: z.string().describe('The summarized version of the thought.'),
});
export type SummarizeLongThoughtOutput = z.infer<typeof SummarizeLongThoughtOutputSchema>;

export async function summarizeLongThought(input: SummarizeLongThoughtInput): Promise<SummarizeLongThoughtOutput> {
  return summarizeLongThoughtFlow(input);
}

const summarizeLongThoughtPrompt = ai.definePrompt({
  name: 'summarizeLongThoughtPrompt',
  input: {schema: SummarizeLongThoughtInputSchema},
  output: {schema: SummarizeLongThoughtOutputSchema},
  prompt: `Summarize the following thought in a concise manner:

Thought: {{{thought}}}`,
});

const summarizeLongThoughtFlow = ai.defineFlow(
  {
    name: 'summarizeLongThoughtFlow',
    inputSchema: SummarizeLongThoughtInputSchema,
    outputSchema: SummarizeLongThoughtOutputSchema,
  },
  async input => {
    const {output} = await summarizeLongThoughtPrompt(input);
    return output!;
  }
);
