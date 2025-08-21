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
    
    // 1. First, analyze the original diagram to get its DEXPI data.
    const originalAnalysis = await extractPidData({ photoDataUri: originalDiagramDataUri });
    if (!originalAnalysis?.dexpiData) {
      throw new Error('Could not analyze the original diagram to extract component data.');
    }
    const originalDexpi = originalAnalysis.dexpiData;

    // 2. Now, instruct the AI to edit the DEXPI data based on the user's text.
    const dexpiEditPrompt = ai.definePrompt({
        name: 'dexpiEditPrompt',
        input: { schema: z.object({ originalDexpi: z.string(), editText: z.string() }) },
        output: { schema: z.object({ editedDexpiData: z.string() }) },
        prompt: `You are an expert in process engineering and the DEXPI standard for Piping and Instrumentation Diagrams (P&IDs).
        Your task is to modify an existing P&ID, provided as DEXPI XML, based on a user's natural language request.
        You must output a new, complete, and valid DEXPI XML document that incorporates the requested changes.
        Ensure all process logic is correct and adheres to standard P&ID conventions. All text, labels, and annotations must be in English.

        **CRITICAL RULES FOR CORRECT P&ID LOGIC:**
        1.  **Separate Components:** Never merge different components. A heat exchanger is separate from a tank. A control loop's orifice plate is in a pipe, not inside another piece of equipment.
        2.  **Correct Flow Paths:**
            -   Process Fluid: Trace the path of the main fluid. If a heat exchanger is added, the fluid must flow *to* it and *from* it.
            -   Utilities: Utility lines (like steam) connect to the utility side of equipment (e.g., the shell or jacket of a heat exchanger), not directly into the main process vessel unless specified.
        3.  **Accurate Control Loops:**
            -   **Measurement Point:** The sensor (e.g., Temperature Transmitter - TT, Flow Transmitter - FT) must be placed at the correct point in the process. For temperature control after a heater, the TT must be *downstream* of the heater.
            -   **Control Action:** The controller (e.g., TIC, FIC) sends a signal to an actuator (e.g., a control valve - TV, FV). The valve must be on the line that influences the measured variable (e.g., the steam line for temperature control, or the main process line for flow control).

        Here is the original DEXPI data:
        \`\`\`xml
        {{{originalDexpi}}}
        \`\`\`

        Here is the user's instruction for the change:
        "{{{editText}}}"

        Now, generate the complete, modified DEXPI XML.
        `,
    });

    const {output: editedDexpiOutput} = await dexpiEditPrompt({ originalDexpi, editText });
    if (!editedDexpiOutput?.editedDexpiData) {
        throw new Error('The AI failed to return the edited DEXPI data.');
    }
    const editedDexpiData = editedDexpiOutput.editedDexpiData;

    // 3. Generate a new image from the newly edited DEXPI data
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
    
    const renderedPrompt = await imageGenerationPrompt.render({input: {dexpi: editedDexpiData}});

    const {media} = await ai.generate({
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      prompt: renderedPrompt.prompt,
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });

    if (!media?.url) {
      throw new Error('Failed to generate diagram image from the edited DEXPI data.');
    }
    
    const editedDiagramDataUri = media.url;
    
    // 4. Finally, re-analyze the newly generated diagram to get the report data.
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
