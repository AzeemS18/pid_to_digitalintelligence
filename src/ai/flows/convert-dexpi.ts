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
        prompt: `You are a data conversion expert specializing in process and CAD engineering formats.
        Your task is to convert the provided DEXPI XML data into the specified output format.
        Ensure the output is well-formed and accurately represents the component data from the input.

        **DEXPI Input:**
        \`\`\`xml
        {{{dexpiData}}}
        \`\`\`

        **Output Format:** {{{outputFormat}}}
        
        **Conversion Instructions:**

        *   **If Output Format is 'rdf/xml'**:
            *   Use a simple ontology. Use the component tag as the subject URI (e.g., "http://example.com/pid/P-101").
            *   Use basic predicates like 'rdf:type', 'rdfs:label', 'dc:description', and a custom 'pid:connectsTo' for connections.

        *   **If Output Format is 'dxf'**:
            *   Generate a valid DXF (ASCII Drawing Exchange Format) file.
            *   Use basic shapes for components: CIRCLE for pumps and tanks, LINE for pipes, simple polygons for valves or instruments.
            *   Use TEXT entities for component tags, placing them near the corresponding component shape.
            *   Create connection lines (LINE entities) between the coordinates of the connected components.
            *   You must generate a complete DXF file structure including HEADER, CLASSES, TABLES, BLOCKS, ENTITIES, and OBJECTS sections, even if some are empty.
            *   The ENTITIES section is where you will define the shapes and text.
            *   Assume a 2D drawing plane. You can use arbitrary but logical coordinates for the component placements.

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
