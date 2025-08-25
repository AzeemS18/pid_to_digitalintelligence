import type { ExtractPidDataOutput } from "@/ai/flows/extract-pid-data";
import {z} from 'genkit';

export interface PidComponent {
  component: string;
  tag: string;
  description: string;
}

export type AnalysisReport = ExtractPidDataOutput;

// A simplified version of the component schema for conversion
const ComponentSchema = z.object({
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

// Types for convert-dexpi flow
export const SupportedFormatsSchema = z.enum(['rdf/xml', 'dxf']);
export type SupportedFormats = z.infer<typeof SupportedFormatsSchema>;

export const ConvertDexpiInputSchema = z.object({
  dexpiData: z
    .string()
    .describe('The DEXPI XML data of the P&ID being analyzed.'),
  outputFormat: SupportedFormatsSchema.describe(
    'The desired output format.'
  ),
  components: z.array(ComponentSchema).optional().describe('Optional: A list of components with their bounding box coordinates from the original image.'),
});
export type ConvertDexpiInput = z.infer<typeof ConvertDexpiInputSchema>;

export const ConvertDexpiOutputSchema = z.object({
  convertedData: z.string().describe('The data in the new format.'),
});
export type ConvertDexpiOutput = z.infer<typeof ConvertDexpiOutputSchema>;


// Types for generate-dxf-instructions flow
const DrawingInstructionSchema = z.object({
    type: z.enum(['CIRCLE', 'LINE', 'TEXT']).describe('The type of shape to draw.'),
    layer: z.enum(['EQUIPMENT', 'PIPELINES', 'INSTRUMENTS', 'ANNOTATIONS']).describe('The layer to draw the entity on.'),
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
