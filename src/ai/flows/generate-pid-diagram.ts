'use server';

/**
 * @fileOverview Flow to generate a P&ID diagram from a natural language description.
 *
 * - generatePidDiagram - A function that generates a P&ID diagram based on a text description.
 * - GeneratePidDiagramInput - The input type for the generatePidDiagram function.
 * - GeneratePidDiagramOutput - The return type for the generatePidDiagram function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GeneratePidDiagramInputSchema = z.object({
  description: z
    .string()
    .describe(
      'A natural language description of the process or system for which a P&ID diagram should be generated.'
    ),
});
export type GeneratePidDiagramInput = z.infer<typeof GeneratePidDiagramInputSchema>;

const GeneratePidDiagramOutputSchema = z.object({
  diagramDataUri: z
    .string()
    .describe(
      'A data URI containing the generated P&ID diagram image, which includes a MIME type and uses Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.'      
    ),
});
export type GeneratePidDiagramOutput = z.infer<typeof GeneratePidDiagramOutputSchema>;

export async function generatePidDiagram(input: GeneratePidDiagramInput): Promise<GeneratePidDiagramOutput> {
  return generatePidDiagramFlow(input);
}

const generatePidDiagramPrompt = ai.definePrompt({
  name: 'generatePidDiagramPrompt',
  input: {schema: GeneratePidDiagramInputSchema},
  output: {schema: GeneratePidDiagramOutputSchema},
  prompt: `You are an expert in creating Piping and Instrumentation Diagrams (P&IDs).

  Based on the provided description, generate a P&ID diagram and return it as a data URI.

  Description: {{{description}}}
  Diagram: {{media url=diagramDataUri}}
  `,
});

const generatePidDiagramFlow = ai.defineFlow(
  {
    name: 'generatePidDiagramFlow',
    inputSchema: GeneratePidDiagramInputSchema,
    outputSchema: GeneratePidDiagramOutputSchema,
  },
  async input => {
    const {media} = await ai.generate({
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      prompt: input.description,
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });

    if (!media?.url) {
      throw new Error('Failed to generate diagram image.');
    }

    return {diagramDataUri: media.url};
  }
);
