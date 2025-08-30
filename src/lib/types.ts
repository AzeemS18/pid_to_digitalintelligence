import {z} from 'genkit';

export type { Component } from "@/ai/flows/extract-pid-data";


const ComponentSchema = z.object({
    name: z.string().describe('The name of the component (e.g., "Centrifugal Pump").'),
    tag: z.string().describe('The component tag or ID from the diagram (e.g., "P-101").'),
    description: z.string().describe('A brief description of the component\'s function.'),
    bounds: z.object({
        x: z.number().describe('The x-coordinate of the top-left corner of the bounding box.'),
        y: z.number().describe('The y-coordinate of the top-left corner of the bounding box.'),
        width: z.number().describe('The width of the bounding box.'),
        height: z.number().describe('The height of the bounding box.'),
    }).describe('The bounding box of the component in pixels.'),
});

export const ExtractPidDataOutputSchema = z.object({
    summary: z.string().describe('A human-readable summary of the P&ID diagram.'),
    components: z.array(ComponentSchema).describe('A list of components identified in the diagram.'),
    connections: z.array(z.object({
        sourceTag: z.string().describe('The tag of the source component for the connection.'),
        targetTag: z.string().describe('The tag of the target component for the connection.'),
        description: z.string().describe('A description of the connection or the substance flowing through it (e.g., "Process Water Feed").'),
    })).describe('A list of connections (pipes, wires) between components.'),
    dexpiData: z
      .string()
      .describe(
        'The extracted components from the P&ID in DEXPI XML format. This must be a valid, pretty-printed XML string with proper indentation.'
      ),
    dexpiJsonData: z
      .string()
      .describe(
        'The extracted components from the P&ID in DEXPI JSON format. This must be a valid, pretty-printed JSON string with proper indentation that mirrors the structure of the XML data.'
      ),
    analysis: z.object({
        diagramRating: z.number().min(1).max(5).describe('An overall rating (1-5 stars) of the diagram based on its quality, clarity, and completeness.'),
        issues: z
          .array(z.object({
            severity: z.enum(['Low', 'Medium', 'High', 'Info']).describe('The severity of the potential issue or the nature of the clarification needed (e.g., "Info").'),
            description: z.string().describe('A detailed description of the potential issue, ambiguity, or clarification question for the user.'),
          }))
          .describe('A list of potential issues, ambiguities, or clarifications found in the diagram.'),
    })
});

export type AnalysisReport = z.infer<typeof ExtractPidDataOutputSchema>;

// A simplified version of the component schema for conversion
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
  components: z.array(DxfComponentSchema).optional().describe('Optional: A list of components with their bounding box coordinates from the original image.'),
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
export type DrawingInstruction = z.infer<typeof DrawingInstructionSchema>;


export const DxfInstructionsOutputSchema = z.object({
    instructions: z.array(DrawingInstructionSchema).describe('A list of drawing instructions.'),
});
export type DxfInstructionsOutput = z.infer<typeof DxfInstructionsOutputSchema>;

// Define the input schema for the flow
export const DxfInstructionsInputSchema = z.object({
  dexpiData: z.string().describe('The DEXPI XML data of the P&ID.'),
  components: z.array(DxfComponentSchema).describe('The list of components with their bounding box coordinates.'),
});
export type DxfInstructionsInput = z.infer<typeof DxfInstructionsInputSchema>;
