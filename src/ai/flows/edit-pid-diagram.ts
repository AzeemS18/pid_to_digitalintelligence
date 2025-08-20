'use server';

/**
 * @fileOverview Flow to edit a P&ID diagram from an existing diagram and a natural language description, and then re-analyze it.
 *
 * - editPidDiagram - A function that edits a P&ID diagram and returns the new diagram and its analysis.
 * - EditPidDiagramInput - The input type for the editPidDiagram function.
 * - EditPidDiagramOutput - The return type for the editPidDiagram function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { extractPidData, ExtractPidDataOutput } from './extract-pid-data';

const EditPidDiagramInputSchema = z.object({
  originalDiagramDataUri: z
    .string()
    .describe(
      "A data URI of the original P&ID diagram image, which includes a MIME type and uses Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  editText: z
    .string()
    .describe(
      'A natural language description of the changes to be made to the diagram.'
    ),
});
export type EditPidDiagramInput = z.infer<typeof EditPidDiagramInputSchema>;

const EditPidDiagramOutputSchema = z.object({
  editedDiagramDataUri: z
    .string()
    .describe(
      "A data URI containing the edited P&ID diagram image, which includes a MIME type and uses Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'"
    ),
  analysis: z.custom<ExtractPidDataOutput>()
});
export type EditPidDiagramOutput = z.infer<typeof EditPidDiagramOutputSchema>;


export async function editPidDiagram(input: EditPidDiagramInput): Promise<EditPidDiagramOutput> {
  return editPidDiagramFlow(input);
}

const editPidDiagramFlow = ai.defineFlow(
  {
    name: 'editPidDiagramFlow',
    inputSchema: EditPidDiagramInputSchema,
    outputSchema: EditPidDiagramOutputSchema,
  },
  async ({ originalDiagramDataUri, editText }) => {
    // Extract MIME type from data URI, default to image/png if not found
    const mimeType = originalDiagramDataUri.match(/data:(.*);base64,/)?.[1] || 'image/png';

    const systemPrompt = `You are an expert P&ID designer. Your task is to modify an existing P&ID diagram based on a user's request. You must follow standard P&ID conventions and ensure the process logic is correct. All text, labels, and annotations on the diagram must be in English.

    **CRITICAL RULES FOR CORRECT P&ID DIAGRAMS:**
    1.  **Separate Components:** Never merge different components. A heat exchanger is separate from a tank. A control loop's orifice plate is in a pipe, not inside another piece of equipment.
    2.  **Correct Flow Paths:**
        -   Process Fluid: Trace the path of the main fluid. If a heat exchanger is added, the fluid must flow *to* it and *from* it.
        -   Utilities: Utility lines (like steam) connect to the utility side of equipment (e.g., the shell or jacket of a heat exchanger), not directly into the main process vessel unless specified.
    3.  **Accurate Control Loops:**
        -   **Measurement Point:** The sensor (e.g., Temperature Transmitter - TT, Flow Transmitter - FT) must be placed at the correct point in the process to measure the variable it's supposed to control. For temperature control after a heater, the TT must be *downstream* of the heater.
        -   **Control Action:** The controller (e.g., TIC, FIC) takes the measurement and sends a signal to an actuator (e.g., a control valve - TV, FV). The valve must be on the line that influences the measured variable (e.g., the steam line for temperature control, or the main process line for flow control).

    Now, apply these rules to edit the following diagram based on the user's instruction.
    `;

    const {media} = await ai.generate({
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      prompt: [
        {text: systemPrompt},
        {text: `User instruction: "${editText}"`},
        {media: {url: originalDiagramDataUri, contentType: mimeType}}
      ],
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });

    if (!media?.url) {
      throw new Error('Failed to generate edited diagram image.');
    }
    
    const editedDiagramDataUri = media.url;
    
    // Now, re-analyze the newly generated diagram
    const newAnalysis = await extractPidData({ photoDataUri: editedDiagramDataUri });

    if (!newAnalysis) {
        throw new Error('Failed to analyze the newly edited diagram.');
    }

    return {
        editedDiagramDataUri: editedDiagramDataUri,
        analysis: newAnalysis,
    };
  }
);
