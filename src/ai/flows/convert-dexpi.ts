'use server';

/**
 * @fileOverview Flow to convert DEXPI data to other formats.
 *
 * - convertDexpi - A function that converts DEXPI data to a specified format.
 */

import {ai} from '@/ai/genkit';
import {
    ConvertDexpiInputSchema,
    ConvertDexpiOutputSchema,
    type ConvertDexpiInput,
    type ConvertDexpiOutput,
} from '@/lib/types';


export async function convertDexpi(input: ConvertDexpiInput): Promise<ConvertDexpiOutput> {
  return convertDexpiFlow(input);
}

const convertDexpiFlow = ai.defineFlow(
  {
    name: 'convertDexpiFlow',
    inputSchema: ConvertDexpiInputSchema,
    outputSchema: ConvertDexpiOutputSchema,
  },
  async ({ dexpiData, outputFormat }) => {
    
    const conversionPrompt = ai.definePrompt({
        name: 'dexpiConversionPrompt',
        input: { schema: ConvertDexpiInputSchema },
        output: { schema: ConvertDexpiOutputSchema },
        config: {
            temperature: 0,
        },
        prompt: `You are a data conversion expert specializing in process engineering formats.
        Your task is to convert the provided DEXPI XML data into the specified output format.
        Ensure the output is well-formed and accurately represents the component data from the input.

        **DEXPI Input:**
        \`\`\`xml
        {{{dexpiData}}}
        \`\`\`

        **Output Format:** {{{outputFormat}}}
        
        When converting to RDF/XML, use a simple ontology. Use the component tag as the subject URI (e.g., "http://example.com/pid/P-101").
        Use basic predicates like 'rdf:type', 'rdfs:label', 'dc:description', and a custom 'pid:connectsTo' for connections.

        Now, generate the converted data.
        `,
    });

    const {output} = await conversionPrompt({ dexpiData, outputFormat });
    if (!output?.convertedData) {
      throw new Error('The AI failed to return the converted data.');
    }

    return {
        convertedData: output.convertedData,
    };
  }
);
