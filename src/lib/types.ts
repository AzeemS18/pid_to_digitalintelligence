import type { ExtractPidDataOutput } from "@/ai/flows/extract-pid-data";
import {z} from 'genkit';

export interface PidComponent {
  component: string;
  tag: string;
  description: string;
}

export type AnalysisReport = ExtractPidDataOutput;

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
});
export type ConvertDexpiInput = z.infer<typeof ConvertDexpiInputSchema>;

export const ConvertDexpiOutputSchema = z.object({
  convertedData: z.string().describe('The data in the new format.'),
});
export type ConvertDexpiOutput = z.infer<typeof ConvertDexpiOutputSchema>;
