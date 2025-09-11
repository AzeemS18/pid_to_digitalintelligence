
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
export type Component = z.infer<typeof ComponentSchema>;

const AnnotationSchema = z.object({
    text: z.string().describe('The text content of the annotation.'),
    bounds: z.object({
        x: z.number().describe('The x-coordinate of the top-left corner of the bounding box.'),
        y: z.number().describe('The y-coordinate of the top-left corner of the bounding box.'),
        width: z.number().describe('The width of the bounding box.'),
        height: z.number().describe('The height of the bounding box.'),
    }).describe('The bounding box of the text annotation in pixels.'),
});
export type Annotation = z.infer<typeof AnnotationSchema>;

const ExtractPidDataOutputSchema = z.object({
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
export type ExtractPidDataOutput = z.infer<typeof ExtractPidDataOutputSchema>;

export async function extractPidData(input: ExtractPidDataInput): Promise<ExtractPidDataOutput> {
  return extractPidDataFlow(input);
}

const prompt = ai.definePrompt({
  name: 'extractPidDataPrompt',
  input: {schema: ExtractPidDataInputSchema},
  output: {schema: ExtractPidDataOutputSchema},
  config: {
    temperature: 0,
  },
  prompt: `You are an expert P&ID data extractor and analyst for industrial processes. You are acting as an experienced process engineer with deep knowledge of engineering standards and safety protocols. Your analysis must be deterministic and consistent.

Your task is to analyze the provided P&ID diagram, which could be an image, a PDF, or a CAD file representation. Generate a comprehensive report. All text, labels, and annotations on the diagram must be in English.

**CRITICAL INSTRUCTIONS FOR ANALYSIS**

1.  **Exhaustive Component Identification**: You MUST meticulously scan the entire diagram and identify EVERY component. Do not omit any items. This includes:
    *   **Major Equipment**: Pumps, tanks, heat exchangers, vessels, columns, reactors, etc. (e.g., P-101, T-101).
    *   **All Instruments**: Flow transmitters (FT), level transmitters (LT), pressure indicators (PI), temperature controllers (TC), etc.
    *   **All Valves**: Gate valves, globe valves, ball valves, check valves, and all control valves (e.g., LV-101, FIC-201). Do not miss any valve, even small ones.
    *   **Fittings & Lines**: Note any special fittings like reducers or flanges if they are explicitly labeled.

2.  **Untagged Components**: Some components may not have a formal tag (e.g., 'P-101'). If you find a graphical symbol for a component (like a valve or pump) that lacks a tag, you MUST look for adjacent text to identify it. You must then **generate a logical, unique tag** for this component (e.g., 'VALVE_1', 'PUMP_UNTG_1', etc.). Use the adjacent text as its name or description. Include this newly created component in the main 'components' list so it can be used in connections.

3.  **Assess Diagram Quality & Rating**: First, assess the overall quality, clarity, and completeness of the diagram. Based on this, assign a 'diagramRating' from 1 (poor) to 5 (excellent).
4.  **Summarize Components & Bounding Boxes**: Extract all identified components, their tags, a brief description, and their bounding box coordinates (x, y, width, height) in pixels. The bounding boxes must be as tight and accurate as possible. Populate the 'components' array with this data. The top-left corner of the image is (0,0).
5.  **Identify Connections**: Trace the pipes and signal lines between components. For each connection, identify the source component tag, the target component tag, and a description of the flow. Populate the 'connections' array.
    *   **CRITICAL RULE**: For every connection, the 'sourceTag' and 'targetTag' MUST EXACTLY MATCH one of the 'tag' values from the 'components' array. If a connection seems to go to an untagged valve, you must assign a logical tag to that valve in the components list first (as per rule #2).

6.  **Extract Text Annotations**: Identify any standalone text labels or annotations on the diagram that are NOT part of a component tag. Text that is clearly a component tag (e.g., 'P-101', 'T-101', 'FT-203') or part of an instrument bubble should already be part of the component data and should NOT be duplicated as an annotation. For example, text like "To Storage Tank" or "High-Pressure Steam" are annotations. Do not capture component names like "Control Valve" as annotations if they are clearly labeling a component; that text should be part of the component's description. The bounding boxes for annotations must also be as tight and accurate as possible.
7.  **Format as DEXPI XML**: Convert the extracted component and annotation data into the DEXPI (Data Exchange in the Process Industry) standard XML format. Ensure the XML is well-formed, valid, and **pretty-printed with clear indentation and line breaks for readability**. This is the 'dexpiData' field.
8.  **Format as DEXPI JSON**: Convert the exact same extracted component and annotation data into a JSON format that mirrors the DEXPI structure. Ensure this is a valid JSON string and is **pretty-printed with clear indentation and line breaks for readability**. This is the 'dexpiJsonData' field.
9.  **Create Human-Readable Summary**: Write a concise, human-understandable text summary of the overall process shown in the diagram.
10. **Analyze Logic, Safety, Standards, and AMBIGUITY (Edge Cases)**: Scrutinize the diagram for flaws in process logic, safety, and compliance with industry standards. If the diagram is ambiguous, incomplete, or contains unreadable text, identify these areas as informational issues. Pay close attention to edge cases: open-ended pipes, unconnected components, control loops without a final control element, etc. For each issue or clarification, provide a severity level (Low, Medium, High, or Info) and a clear description. If no issues are found, return an empty array for the 'issues' field.

**CRITICAL FINAL INSTRUCTION:** You MUST generate both 'dexpiData' in XML format and 'dexpiJsonData' in JSON format. Do not omit either field.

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
