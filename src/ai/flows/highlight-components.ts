'use server';

/**
 * @fileOverview Flow to highlight components on a P&ID diagram.
 *
 * - highlightComponents - A function that takes a diagram and component data and returns a new diagram with highlighted components.
 * - HighlightComponentsInput - The input type for the highlightComponents function.
 * - HighlightComponentsOutput - The return type for the highlightComponents function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {Component} from './extract-pid-data';

// A reduced component schema for the prompt, we don't need all the details.
const HighlightComponentSchema = z.object({
  tag: z.string(),
  bounds: z.object({
    x: z.number(),
    y: z.number(),
    width: z.number(),
    height: z.number(),
  }),
});

const HighlightComponentsInputSchema = z.object({
  diagramDataUri: z
    .string()
    .describe(
      "A data URI of the P&ID diagram image, which includes a MIME type and uses Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  contentType: z.string().describe("The MIME type of the diagram image, e.g., 'image/png'."),
  components: z.array(HighlightComponentSchema),
});
export type HighlightComponentsInput = z.infer<
  typeof HighlightComponentsInputSchema
>;

const HighlightComponentsOutputSchema = z.object({
  highlightedImageUrl: z
    .string()
    .describe('The data URI of the new image with highlighted components.'),
});
export type HighlightComponentsOutput = z.infer<
  typeof HighlightComponentsOutputSchema
>;

export async function highlightComponents(
  input: HighlightComponentsInput
): Promise<HighlightComponentsOutput> {
  return highlightComponentsFlow(input);
}

const highlightComponentsFlow = ai.defineFlow(
  {
    name: 'highlightComponentsFlow',
    inputSchema: HighlightComponentsInputSchema,
    outputSchema: HighlightComponentsOutputSchema,
  },
  async ({diagramDataUri, contentType, components}) => {
    // Generate a list of colors to use for highlighting.
    // Using a predefined list for consistency.
    const colors = [
      '#FF0000', // Red
      '#0000FF', // Blue
      '#00FF00', // Green
      '#FFFF00', // Yellow
      '#FF00FF', // Magenta
      '#00FFFF', // Cyan
      '#FFA500', // Orange
      '#800080', // Purple
      '#008000', // Dark Green
      '#FFC0CB', // Pink
    ];

    const componentHighlights = components.map((component, index) => {
        return {
            ...component,
            color: colors[index % colors.length] // Cycle through colors
        }
    });

    const highlightInstructions = componentHighlights.map(c => 
        `- Draw a semi-transparent bounding box around the component with tag '${c.tag}'. The box should be at coordinates (x: ${c.bounds.x}, y: ${c.bounds.y}) with a width of ${c.bounds.width}px and a height of ${c.bounds.height}px. The color of the box should be ${c.color}.`
    ).join('\n');

    const promptText = `You are an expert image editor. Your task is to take the following P&ID diagram and draw colored, semi-transparent bounding boxes on it to highlight specific components.
Do not modify the underlying diagram in any other way.

Here are the instructions for the bounding boxes to draw:
${highlightInstructions}
`;

    const {media} = await ai.generate({
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      prompt: [
        {text: promptText},
        {media: {url: diagramDataUri, contentType: contentType}},
      ],
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
        temperature: 0,
      },
    });

    if (!media?.url) {
      throw new Error('Failed to generate highlighted diagram image.');
    }

    return {
      highlightedImageUrl: media.url,
    };
  }
);
