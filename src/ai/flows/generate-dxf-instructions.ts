'use server';

/**
 * @fileOverview Flow to generate a list of drawing instructions for a DXF file.
 *
 * - generateDxfInstructions - A function that creates a list of drawing instructions.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import type { Component } from './extract-pid-data';

// Define the shape of the component data expected as input
const DxfComponentSchema = z.object({
    name: z.string(),
    tag: z.string(),
    description: z.string(),
    bounds: z.object({
        x: z.number(),
        y: z.number(),
        width: z.number(),
        height: z.number(),
    }),
});

// Define the input schema for the flow
const DxfInstructionsInputSchema = z.object({
  dexpiData: z.string().describe('The DEXPI XML data of the P&ID.'),
  components: z.array(DxfComponentSchema).describe('The list of components with their bounding box coordinates.'),
});
export type DxfInstructionsInput = z.infer<typeof DxfInstructionsInputSchema>;


// Define the output schema for the drawing instructions
const DrawingInstructionSchema = z.object({
    type: z.enum(['CIRCLE', 'LINE', 'TEXT']).describe('The type of shape to draw.'),
    // For CIRCLE
    center: z.object({ x: z.number(), y: z.number() }).optional().describe('The center point of the circle.'),
    radius: z.number().optional().describe('The radius of the circle.'),
    // For LINE
    start: z.object({ x: z.number(), y: z.number() }).optional().describe('The start point of the line.'),
    end: z.object({ x: z.number(), y: z.number() }).optional().describe('The end point of the line.'),
    // For TEXT
    insertionPoint: z.object({ x: z.number(), y: z.number() }).optional().describe('The insertion point for the text.'),
    text: z.string().optional().describe('The text content.'),
    height: z.number().optional().describe('The height of the text.'),
});

export const DxfInstructionsOutputSchema = z.object({
    instructions: z.array(DrawingInstructionSchema).describe('A list of drawing instructions.'),
});
export type DxfInstructionsOutput = z.infer<typeof DxfInstructionsOutputSchema>;


export async function generateDxfInstructions(input: DxfInstructionsInput): Promise<DxfInstructionsOutput> {
  return generateDxfInstructionsFlow(input);
}


const prompt = ai.definePrompt({
    name: 'generateDxfInstructionsPrompt',
    input: { schema: DxfInstructionsInputSchema },
    output: { schema: DxfInstructionsOutputSchema },
    config: {
        temperature: 0.0,
    },
    prompt: `You are a P&ID to CAD conversion expert. Your task is to analyze P&ID data and produce a simple list of drawing instructions. Do not generate a DXF file. Only generate the JSON list of instructions.

**Analysis Steps:**

1.  **Map Components to Shapes**:
    *   For each component in the \`components\` list, determine its center point: \`centerX = x + width / 2\`, \`centerY = y + height / 2\`.
    *   Represent major equipment like pumps, tanks, and vessels as a \`CIRCLE\`. The radius should be based on the component's bounding box size (e.g., \`radius = (width + height) / 4\`).
    *   For each component, create a \`TEXT\` instruction to draw its \`tag\`. Place the text slightly below the component's shape. Use a standard text height (e.g., 10).

2.  **Determine Connections**:
    *   Use the \`dexpiData\` to understand the connections between components.
    *   For each connection, find the center points of the source and target components from the \`components\` list.
    *   Create a \`LINE\` instruction connecting these two center points.

**Coordinate System Rule:**
*   You are given coordinates from an image where the origin (0,0) is the TOP-LEFT corner.
*   CAD systems use a coordinate system where the origin is the BOTTOM-LEFT.
*   You MUST transform the Y-coordinates for all instructions by making them negative. For example, a point at (x: 100, y: 150) in the image becomes (x: 100, y: -150) in your output.

**Input Data:**

*   **Component List with Coordinates**:
    \`\`\`json
    {{{JSON.stringify components}}}
    \`\`\`
*   **DEXPI Data for Connections**:
    \`\`\`xml
    {{{dexpiData}}}
    \`\`\`

Now, generate the list of drawing instructions based on the data and rules provided.`
});


const generateDxfInstructionsFlow = ai.defineFlow(
  {
    name: 'generateDxfInstructionsFlow',
    inputSchema: DxfInstructionsInputSchema,
    outputSchema: DxfInstructionsOutputSchema,
  },
  async (input) => {
    // We need to provide a custom stringifier for the prompt to work
    const {output} = await prompt(input, {
        customData: {
            "JSON.stringify": (obj: any) => JSON.stringify(obj, null, 2)
        }
    });
    return output!;
  }
);
