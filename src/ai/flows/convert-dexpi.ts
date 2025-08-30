'use server';

/**
 * @fileOverview Flow to convert DEXPI data to other formats.
 *
 * - convertDexpi - A function that converts DEXPI data to a specified format.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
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
  async ({ dexpiData, outputFormat, components }) => {
    
    const promptText = `You are a data conversion expert specializing in process and CAD engineering formats.
Your task is to convert the provided P&ID data into the specified output format.
Ensure the output is well-formed and accurately represents the component data from the input.

**DEXPI Input (for connection and hierarchy info):**
\`\`\`xml
${dexpiData}
\`\`\`

**Output Format:** ${outputFormat}

**Conversion Instructions:**

*   **If Output Format is 'rdf/xml'**:
    *   Use a simple ontology. Use the component tag as the subject URI (e.g., "http://example.com/pid/P-101").
    *   Use basic predicates like 'rdf:type', 'rdfs:label', 'dc:description', and a custom 'pid:connectsTo' for connections.
*   **If Output Format is 'dxf'**:
    *   Generate a simple, 2D DXF file.
    *   Do NOT use coordinates from the original image. Create a simple, logical layout.
    *   Represent each component as a CIRCLE and its tag as a TEXT entity placed near the circle.
    *   Represent connections as LINE entities between the centers of the circles.
    *   Use basic layers: 'EQUIPMENT' for circles, 'ANNOTATIONS' for text, 'PIPELINES' for lines.
    *   Ensure the DXF is compatible with AutoCAD 2013 (AC1027).

Now, generate the converted data.`;

    const {output} = await ai.generate({
        prompt: promptText,
        output: {
            schema: z.object({
                convertedData: z.string().describe('The data in the new format.'),
            }),
        },
        config: {
            temperature: 0,
        },
    });

    if (!output?.convertedData) {
      throw new Error('The AI failed to return the converted data.');
    }

    return {
        convertedData: output.convertedData,
    };
  }
);
