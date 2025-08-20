'use server';

/**
 * @fileOverview Flow to edit a P&ID diagram from an existing diagram and a natural language description.
 *
 * - editPidDiagram - A function that edits a P&ID diagram based on an original image and a text description.
 * - EditPidDiagramInput - The input type for the editPidDiagram function.
 * - EditPidDiagramOutput - The return type for the editPidDiagram function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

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
      "A data URI containing the edited P&ID diagram image, which includes a MIME type and uses Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."      
    ),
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

    const {media} = await ai.generate({
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      prompt: [
        {text: `Edit the following P&ID diagram based on this instruction: "${editText}"`},
        {media: {url: originalDiagramDataUri, contentType: mimeType}}
      ],
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });

    if (!media?.url) {
      throw new Error('Failed to generate edited diagram image.');
    }

    return {editedDiagramDataUri: media.url};
  }
);
