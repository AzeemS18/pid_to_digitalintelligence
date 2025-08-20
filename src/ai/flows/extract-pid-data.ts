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
      "A photo of a P&ID diagram, as a data URI that must include a MIME type and uses Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type ExtractPidDataInput = z.infer<typeof ExtractPidDataInputSchema>;

const ExtractPidDataOutputSchema = z.object({
    summary: z.string().describe('A human-readable summary of the P&ID diagram.'),
    components: z.array(z.object({
        name: z.string().describe('The name of the component (e.g., "Centrifugal Pump").'),
        tag: z.string().describe('The component tag or ID from the diagram (e.g., "P-101").'),
        description: z.string().describe('A brief description of the component\'s function.'),
    })).describe('A list of components identified in the diagram.'),
    dexpiData: z
      .string()
      .describe(
        'The extracted components from the P&ID in DEXPI XML format. This should be a valid XML string.'
      ),
    dexpiJsonData: z
      .string()
      .describe(
        'The extracted components from the P&ID in DEXPI JSON format. This should be a valid JSON string.'
      ),
    issues: z
      .array(z.object({
        severity: z.enum(['Low', 'Medium', 'High']).describe('The severity of the potential issue.'),
        description: z.string().describe('A detailed description of the potential issue found in the pipeline.'),
      }))
      .describe('A list of potential issues found in the pipeline.'),
  });
export type ExtractPidDataOutput = z.infer<typeof ExtractPidDataOutputSchema>;

export async function extractPidData(input: ExtractPidDataInput): Promise<ExtractPidDataOutput> {
  return extractPidDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractPidDataPrompt',
  input: {schema: ExtractPidDataInputSchema},
  output: {schema: ExtractPidDataOutputSchema},
  prompt: `You are an expert P&ID data extractor and analyst for industrial processes. You are acting as an experienced process engineer with deep knowledge of engineering standards and safety protocols.

Your task is to analyze the provided P&ID diagram and generate a comprehensive report. All text, labels, and annotations on the diagram must be in English.

1.  **Summarize Components**: Extract all components (e.g., pumps, valves, tanks, sensors), their tags, and a brief description. Populate the 'components' array with this data.
2.  **Format as DEXPI**: Convert the extracted component data into the DEXPI (Data Exchange in the Process Industry) standard XML format. Ensure the XML is well-formed.
3.  **Format as DEXPI JSON**: Convert the same extracted component data into a JSON format that mirrors the DEXPI structure.
4.  **Create Human-Readable Summary**: Write a concise, human-understandable text summary of the overall process shown in the diagram.
5.  **Analyze Pipeline Logic, Safety, and Standards Conformance**: Scrutinize the diagram for flaws in process logic, safety, and compliance with industry standards (such as ISO 15519 or similar). This includes, but is not limited to:
    -   **Correct Flow Paths**: Ensure fluids and materials flow logically. Check for dead legs, incorrect connections, and impossible flow paths.
    -   **Control Loop Integrity**: Verify that control loops are complete and logical. The sensor (e.g., TT, FT, PT) must measure the correct variable, and the final control element (e.g., a control valve) must be able to influence it.
    -   **Safety and Best Practices**: Identify missing safety components (like pressure relief valves on vessels), inadequate isolation for maintenance, incorrect instrument placement, or other deviations from standard engineering and safety best practices.
    -   **Standards Conformance**: Assess the diagram against common principles from regulatory codes and standards (e.g., ISO, ISA). Note any symbols, layouts, or configurations that appear non-standard or could lead to misinterpretation.
    For each issue, provide a severity level (Low, Medium, High) and a clear description. If no issues are found, return an empty array for the 'issues' field.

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
