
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

const AnnotationSchema = z.object({
    text: z.string().describe('The text content of the annotation.'),
    bounds: z.object({
        x: z.number().describe('The x-coordinate of the top-left corner of the bounding box.'),
        y: z.number().describe('The y-coordinate of the top-left corner of the bounding box.'),
        width: z.number().describe('The width of the bounding box.'),
        height: z.number().describe('The height of the bounding box.'),
    }).describe('The bounding box of the text annotation in pixels.'),
});

export const ExtractPidDataOutputSchema = z.object({
    summary: z.string().describe('A human-readable summary of the P&ID diagram.'),
    components: z.array(ComponentSchema).describe('A list of components identified in the diagram.'),
    connections: z.array(z.object({
        sourceTag: z.string().describe('The tag of the source component for the connection.'),
        targetTag: z.string().describe('The tag of the target component for the connection.'),
        description: z.string().describe('A description of the connection or the substance flowing through it (e.g., "Process Water Feed").'),
    })).describe('A list of connections (pipes, wires) between components.'),
    annotations: z.array(AnnotationSchema).describe('A list of standalone text annotations found on the diagram that are not part of a component tag.'),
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
