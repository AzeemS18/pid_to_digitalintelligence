'use server';

/**
 * @fileOverview A P&ID data extraction AI agent.
 *
 * - extractPidData - A function that handles the P&ID data extraction process.
 * - ExtractPidDataInput - The input type for the extractPidData function.
 * - ExtractPidDataOutput - The return type for the extractPidData function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ExtractPidDataInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a P&ID diagram, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type ExtractPidDataInput = z.infer<typeof ExtractPidDataInputSchema>;

const ExtractPidDataOutputSchema = z.object({
  extractedData: z.string().describe('The extracted data from the P&ID diagram.'),
});
export type ExtractPidDataOutput = z.infer<typeof ExtractPidDataOutputSchema>;

export async function extractPidData(input: ExtractPidDataInput): Promise<ExtractPidDataOutput> {
  return extractPidDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractPidDataPrompt',
  input: {schema: ExtractPidDataInputSchema},
  output: {schema: ExtractPidDataOutputSchema},
  prompt: `You are an expert P&ID data extractor.

You will extract all relevant data (text labels, tags, codes, symbol identifiers) from the P&ID diagram provided.

Use the following as the primary source of information about the P&ID diagram.

Photo: {{media url=photoDataUri}}`,
});

const extractPidDataFlow = ai.defineFlow(
  {
    name: 'extractPidDataFlow',
    inputSchema: ExtractPidDataInputSchema,
    outputSchema: ExtractPidDataOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
