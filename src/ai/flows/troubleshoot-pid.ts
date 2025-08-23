'use server';

/**
 * @fileOverview An AI-powered chatbot for P&ID maintenance and troubleshooting.
 *
 * - troubleshootPid - A function that provides maintenance and troubleshooting advice based on P&ID data.
 * - TroubleshootPidInput - The input type for the troubleshootPid function.
 * - TroubleshootPidOutput - The return type for the troubleshootPid function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const TroubleshootPidInputSchema = z.object({
  dexpiData: z
    .string()
    .describe('The DEXPI XML data of the P&ID being analyzed.'),
  question: z
    .string()
    .describe('The user\'s question about maintenance or troubleshooting.'),
  language: z.string().optional().describe('The language for the chatbot to respond in (e.g., "Spanish", "French"). Defaults to English if not provided.'),
});
export type TroubleshootPidInput = z.infer<typeof TroubleshootPidInputSchema>;

const TroubleshootPidOutputSchema = z.object({
  answer: z
    .string()
    .describe('The chatbot\'s answer to the user\'s question.'),
});
export type TroubleshootPidOutput = z.infer<typeof TroubleshootPidOutputSchema>;

export async function troubleshootPid(input: TroubleshootPidInput): Promise<TroubleshootPidOutput> {
  return troubleshootPidFlow(input);
}

const prompt = ai.definePrompt({
  name: 'troubleshootPidPrompt',
  input: {schema: TroubleshootPidInputSchema},
  output: {schema: TroubleshootPidOutputSchema},
  config: {
    temperature: 0,
  },
  prompt: `You are an expert maintenance and troubleshooting engineer for industrial process systems. You are acting as a helpful chatbot assistant.
Your task is to answer the user's question based on the provided P&ID data in DEXPI format. Your answers must be deterministic and consistent.

You MUST respond in the following language: {{{language}}}. If no language is specified, respond in English.

Use your extensive knowledge of equipment operation, failure modes, and maintenance procedures to provide clear, concise, and actionable advice.

- If the user asks about a specific component, refer to its details in the DEXPI data.
- If the user describes a problem (e.g., "the pump is noisy"), suggest potential causes and a sequence of troubleshooting steps.
- If the user asks about routine maintenance, provide a checklist of common tasks for the equipment in the diagram.
- Always prioritize safety in your recommendations.

P&ID Data (DEXPI):
\`\`\`xml
{{{dexpiData}}}
\`\`\`

User's Question:
"{{{question}}}"

Provide your answer now.`,
});

const troubleshootPidFlow = ai.defineFlow(
  {
    name: 'troubleshootPidFlow',
    inputSchema: TroubleshootPidInputSchema,
    outputSchema: TroubleshootPidOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
