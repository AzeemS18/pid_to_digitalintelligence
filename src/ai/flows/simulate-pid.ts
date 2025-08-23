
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
  diagramDataUri: z
    .string()
    .describe(
      "A data URI of the P&ID diagram image, which includes a MIME type and uses Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  diagramWidth: z.number().describe('The width of the diagram image in pixels.'),
  diagramHeight: z.number().describe('The height of the diagram image in pixels.'),
});
export type SimulatePidInput = z.infer<typeof SimulatePidInputSchema>;


const DataPointSchema = z.object({
  pointId: z.string().describe('A unique identifier for this data point.'),
  tag: z.string().describe('The tag of the component this data belongs to, e.g., "P-101".'),
  label: z.string().describe('The label for the data, e.g., "Pressure".'),
  value: z.string().describe('The value of the data, e.g., "150 PSI".'),
  position: z.object({ x: z.number(), y: z.number() }).describe('The x, y coordinates where the data should be displayed.'),
});


const SimulatePidOutputSchema = z.object({
  dataPoints: z.array(DataPointSchema).describe('An array of data points to be displayed on the diagram.'),
});
export type SimulatePidOutput = z.infer<typeof SimulatePidOutputSchema>;


export async function simulatePid(input: SimulatePidInput): Promise<SimulatePidOutput> {
  return simulatePidFlow(input);
}

const prompt = ai.definePrompt({
  name: 'simulatePidPrompt',
  input: {schema: z.object({ // Only define what's used in the text prompt string
    dexpiData: z.string(),
    diagramWidth: z.number(),
    diagramHeight: z.number(),
  })},
  output: {schema: SimulatePidOutputSchema},
  config: {
    temperature: 0,
  },
  prompt: `You are a process simulation expert. Your task is to analyze a P&ID diagram and generate data for a visual simulation.
The simulation will display key operational values on the diagram.

You will be given the P&ID diagram image, its dimensions (width and height), and the structured DEXPI data for the components.
All coordinates you return MUST be within these dimensions.

**Instructions:**

1.  **Generate Data Points:**
    *   For key equipment, generate plausible operational data points for **temperature, pressure, and flow**.
    *   For each data point, specify the component tag it belongs to, a label for the data (e.g., "Pressure", "Temperature", "Flow"), a realistic value with units (e.g., "150 PSI", "85 °C", "100 GPM"), and an x, y position for the label on the image.
    *   Only generate a data point if it is relevant to the component (e.g., a pump would have pressure and flow, a heat exchanger would have temperature).
    *   The position should be placed near the relevant component **on the image** but not overlapping with other text or symbols.

**P&ID Data (DEXPI):**
\`\`\`xml
{{{dexpiData}}}
\`\`\`

**Diagram Dimensions:**
Width: {{{diagramWidth}}}px
Height: {{{diagramHeight}}}px

Now, analyze the provided diagram image and generate the simulation data.
`,
});

const simulatePidFlow = ai.defineFlow(
  {
    name: 'simulatePidFlow',
    inputSchema: SimulatePidInputSchema,
    outputSchema: SimulatePidOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(
      // Pass text-based inputs to the prompt function
      {
          dexpiData: input.dexpiData,
          diagramWidth: input.diagramWidth,
          diagramHeight: input.diagramHeight
      }, 
      // Pass multi-modal parts (like images) as the second argument
      {
        media: [{ url: input.diagramDataUri }]
      }
    );
    return output!;
  }
);
