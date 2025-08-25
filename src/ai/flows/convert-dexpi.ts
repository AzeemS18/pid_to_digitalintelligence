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
  async ({ dexpiData, outputFormat, components }) => {
    
    const conversionPrompt = ai.definePrompt({
        name: 'dexpiConversionPrompt',
        input: { schema: ConvertDexpiInputSchema },
        output: { schema: ConvertDexpiOutputSchema },
        config: {
            temperature: 0,
        },
        prompt: `You are a data conversion expert specializing in process and CAD engineering formats.
        Your task is to convert the provided P&ID data into the specified output format.
        Ensure the output is well-formed and accurately represents the component data from the input.

        **DEXPI Input (for connection and hierarchy info):**
        \`\`\`xml
        {{{dexpiData}}}
        \`\`\`
        
        {{#if components}}
        **Component List with Coordinates (for positioning):**
        \`\`\`json
        {{{json anond=components}}}
        \`\`\`
        {{/if}}

        **Output Format:** {{{outputFormat}}}
        
        **Conversion Instructions:**

        *   **If Output Format is 'rdf/xml'**:
            *   Use a simple ontology. Use the component tag as the subject URI (e.g., "http://example.com/pid/P-101").
            *   Use basic predicates like 'rdf:type', 'rdfs:label', 'dc:description', and a custom 'pid:connectsTo' for connections.

        *   **If Output Format is 'dxf'**:
            *   **CRITICAL**: You MUST use the coordinates from the "Component List with Coordinates" to position the elements in the DXF file. The 'bounds' (x, y, width, height) represent the location on the source image.
            *   Generate a valid DXF (ASCII Drawing Exchange Format) file.
            *   Use the center of the bounding box for component placement. Center_X = bounds.x + (bounds.width / 2), Center_Y = bounds.y + (bounds.height / 2).
            *   Use basic shapes for components: CIRCLE for pumps and tanks, simple polygons for valves or instruments.
            *   Use TEXT entities for component tags, placing them near the corresponding component shape, using the component's coordinates.
            *   Create connection lines (LINE entities) between the center coordinates of the connected components, which you must determine from the provided component list.
            *   You must generate a complete DXF file structure including HEADER, CLASSES, TABLES, BLOCKS, ENTITIES, and OBJECTS sections, even if some are empty.
            *   The ENTITIES section is where you will define the shapes and text.
            *   Assume a 2D drawing plane. The Y-axis in DXF is typically inverted compared to image coordinates, so use a negative value for the Y coordinate (e.g., use -Center_Y).

        Now, generate the converted data.
        `,
    });

    const {output} = await conversionPrompt({ dexpiData, outputFormat, components });
    if (!output?.convertedData) {
      throw new Error('The AI failed to return the converted data.');
    }

    return {
        convertedData: output.convertedData,
    };
  }
);
