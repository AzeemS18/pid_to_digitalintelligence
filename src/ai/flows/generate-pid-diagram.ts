'use server';

/**
 * @fileOverview Flow to generate a P&ID diagram from a natural language description and then analyze it.
 *
 * - generatePidDiagram - A function that generates a P&ID diagram and returns the diagram plus its analysis.
 * - GeneratePidDiagramInput - The input type for the generatePidDiagram function.
 * - GeneratePidDiagramOutput - The return type for the generatePidDiagram function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { ExtractPidDataOutput, extractPidData } from './extract-pid-data';

const GeneratePidDiagramInputSchema = z.object({
  description: z
    .string()
    .describe(
      'A natural language description of the process or system for which a P&ID diagram should be generated.'
    ),
});
export type GeneratePidDiagramInput = z.infer<typeof GeneratePidDiagramInputSchema>;

export type GeneratePidDiagramOutput = ExtractPidDataOutput & {
  diagramDataUri: string;
};


export async function generatePidDiagram(input: GeneratePidDiagramInput): Promise<GeneratePidDiagramOutput> {
  return generatePidDiagramFlow(input);
}

const generatePidDiagramFlow = ai.defineFlow(
  {
    name: 'generatePidDiagramFlow',
    inputSchema: GeneratePidDiagramInputSchema,
    outputSchema: z.custom<GeneratePidDiagramOutput>(),
  },
  async ({description}) => {
    // 1. Generate DEXPI data from the description
    const dexpiPrompt = ai.definePrompt({
        name: 'generateDexpiPrompt',
        input: { schema: z.object({ description: z.string() }) },
        output: { schema: z.object({ dexpiData: z.string() }) },
        prompt: `You are an expert in creating Piping and Instrumentation Diagrams (P&IDs) and the DEXPI standard.
        Based on the provided description, generate a valid DEXPI XML document that represents the components and their relationships.
        Ensure the XML is well-formed and adheres to DEXPI conventions. All text, labels, and annotations on the diagram must be in English.

        Description: {{{description}}}
        `,
    });

    const {output: dexpiOutput} = await dexpiPrompt({description});
    if (!dexpiOutput?.dexpiData) {
      throw new Error('Failed to generate DEXPI data.');
    }
    const {dexpiData} = dexpiOutput;

    // 2. Generate an image from the DEXPI data
    const imageGenerationPrompt = ai.definePrompt({
        name: 'imageFromDexpiPrompt',
        input: { schema: z.object({ dexpi: z.string() }) },
        prompt: `You are an expert P&ID illustrator. Create a clean, clear, and accurate P&ID diagram based on the following DEXPI XML data.
        Follow standard P&ID conventions for symbols and layout. All text, labels, and annotations on the diagram must be in English.

        DEXPI Data:
        \`\`\`xml
        {{{dexpi}}}
        \`\`\`
        `,
    });

    const renderedPrompt = await imageGenerationPrompt.render({input: {dexpi: dexpiData}});

    const {media} = await ai.generate({
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      prompt: renderedPrompt.prompt,
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });

    if (!media?.url) {
      throw new Error('Failed to generate diagram image from DEXPI data.');
    }

    const diagramDataUri = media.url;
    
    // 3. Finally, analyze the newly generated diagram to get the report data.
    const analysis = await extractPidData({ photoDataUri: diagramDataUri });

    if (!analysis) {
        throw new Error('Failed to analyze the newly generated diagram.');
    }

    return {
      diagramDataUri: diagramDataUri,
      ...analysis
    };
  }
);
