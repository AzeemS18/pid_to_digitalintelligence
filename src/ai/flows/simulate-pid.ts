'use server';

/**
 * @fileOverview An AI flow to generate simulation data for a P&ID diagram.
 *
 * - simulatePid - A function that generates simulation data for a P&ID.
 * - SimulatePidInput - The input type for the simulatePid function.
 * - SimulatePidOutput - The return type for the simulatePid function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SimulatePidInputSchema = z.object({
  dexpiData: z
    .string()
    .describe('The DEXPI XML data of the P&ID being analyzed.'),
  diagramWidth: z.number().describe('The width of the diagram image in pixels.'),
  diagramHeight: z.number().describe('The height of the diagram image in pixels.'),
});
export type SimulatePidInput = z.infer<typeof SimulatePidInputSchema>;


const FlowPathSchema = z.object({
  pathId: z.string().describe('A unique identifier for this flow path.'),
  description: z.string().describe('A description of what is flowing, e.g., "Main Process Feed".'),
  points: z.array(z.object({ x: z.number(), y: z.number() })).describe('An ordered array of x, y coordinates that define the flow path.'),
});

const DataPointSchema = z.object({
  pointId: z.string().describe('A unique identifier for this data point.'),
  tag: z.string().describe('The tag of the component this data belongs to, e.g., "P-101".'),
  label: z.string().describe('The label for the data, e.g., "Pressure".'),
  value: z.string().describe('The value of the data, e.g., "150 PSI".'),
  position: z.object({ x: z.number(), y: z.number() }).describe('The x, y coordinates where the data should be displayed.'),
});


const SimulatePidOutputSchema = z.object({
  flowPaths: z.array(FlowPathSchema).describe('An array of flow paths to be animated on the diagram.'),
  dataPoints: z.array(DataPointSchema).describe('An array of data points to be displayed on the diagram.'),
});
export type SimulatePidOutput = z.infer<typeof SimulatePidOutputSchema>;


export async function simulatePid(input: SimulatePidInput): Promise<SimulatePidOutput> {
  return simulatePidFlow(input);
}

const prompt = ai.definePrompt({
  name: 'simulatePidPrompt',
  input: {schema: SimulatePidInputSchema},
  output: {schema: SimulatePidOutputSchema},
  config: {
    temperature: 0,
  },
  prompt: `You are a process simulation expert. Your task is to analyze a P&ID diagram described in DEXPI format and generate data for a visual simulation.
The simulation will show fluid flow directions and display key operational values on the diagram.

You will be given the DEXPI data and the dimensions of the diagram image (width and height). All coordinates you return MUST be within these dimensions.

**Instructions:**

1.  **Trace Flow Paths:**
    *   Identify all major process pipelines based on the 'Pipe' and 'ProcessSignalLine' components in the DEXPI data.
    *   For each continuous flow path, create an ordered sequence of x, y coordinates that trace its route. The coordinates are available in the DEXPI data for each component and segment.
    *   The coordinates must start at the beginning of the flow (e.g., an inlet) and end at the destination (e.g., a tank or an outlet).
    *   The path should be as smooth as possible, following the centerlines of the pipes.

2.  **Generate Data Points:**
    *   For key equipment like pumps, heat exchangers, and control valves, generate plausible operational data.
    *   For each data point, specify the component tag it belongs to, a label for the data (e.g., "Pressure", "Temp", "Flow"), a realistic value with units (e.g., "150 PSI", "85 °C", "100 GPM"), and an x, y position for the label on the diagram.
    *   The position should be near the relevant component but not overlapping with other text or symbols.

**P&ID Data (DEXPI):**
\`\`\`xml
{{{dexpiData}}}
\`\`\`

**Diagram Dimensions:**
Width: {{{diagramWidth}}}px
Height: {{{diagramHeight}}}px

Generate the simulation data now.
`,
});

const simulatePidFlow = ai.defineFlow(
  {
    name: 'simulatePidFlow',
    inputSchema: SimulatePidInputSchema,
    outputSchema: SimulatePidOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
