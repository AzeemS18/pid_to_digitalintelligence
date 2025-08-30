
'use server';

import { ExtractPidDataOutput, extractPidData } from '@/ai/flows/extract-pid-data';
import { GeneratePidDiagramOutput, generatePidDiagram } from '@/ai/flows/generate-pid-diagram';
import { TroubleshootPidOutput, troubleshootPid } from '@/ai/flows/troubleshoot-pid';
import { EditPidDiagramOutput, editPidDiagram } from '@/ai/flows/edit-pid-diagram';
import { highlightComponents } from '@/ai/flows/highlight-components';
import { SimulatePidOutput, simulatePid } from '@/ai/flows/simulate-pid';
import { convertDexpi } from '@/ai/flows/convert-dexpi';
import type { ConvertDexpiOutput, SupportedFormats } from '@/lib/types';
import type { Component } from '@/ai/flows/extract-pid-data';
import { createDxfFile } from '@/services/dxf-generator';


interface ExtractFormState {
  data?: ExtractPidDataOutput & { highlightedImageUrl: string };
  error?: string;
  timestamp?: number;
}

interface GenerateFormState {
  data?: GeneratePidDiagramOutput & { highlightedImageUrl: string };
  error?: string;
  timestamp?: number;
}

export interface TroubleshootFormState {
  question?: string;
  answer?: string;
  error?: string;
  timestamp?: number;
}

export interface EditFormState {
    data?: EditPidDiagramOutput & { highlightedImageUrl: string };
    error?: string;
    timestamp?: number;
}

export interface SimulateState {
    data?: SimulatePidOutput;
    error?: string;
}

export interface ConvertState {
    data?: ConvertDexpiOutput;
    error?: string;
}

export async function handleExtractData(
  prevState: ExtractFormState,
  formData: FormData
): Promise<ExtractFormState> {
  const file = formData.get('file') as File;

  if (!file || file.size === 0) {
    // This isn't an error, it's for clearing the state.
    if (prevState.data) {
        return { data: undefined, error: undefined, timestamp: Date.now() };
    }
    return {};
  }
  
  // Loosened file type validation
  if (!file.type.startsWith('image/') && !file.type.startsWith('application/')) {
    return { error: 'Unsupported file type. Please upload an image or document.' };
  }

  try {
    const buffer = await file.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const dataUri = `data:${file.type};base64,${base64}`;
    
    const analysisResult = await extractPidData({ photoDataUri: dataUri });

    if (!analysisResult) {
      return { error: 'Failed to extract data. The AI model returned an empty result.' };
    }
    
    // Now, highlight the components
    const { highlightedImageUrl } = await highlightComponents({
        diagramDataUri: dataUri,
        contentType: file.type,
        components: analysisResult.components,
    });

    return { data: { ...analysisResult, highlightedImageUrl }, timestamp: Date.now() };
  } catch (e) {
    console.error(e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
    return { error: `An error occurred during extraction: ${errorMessage}` };
  }
}

export async function handleGenerateDiagram(
  prevState: GenerateFormState,
  formData: FormData
): Promise<GenerateFormState> {
  const description = formData.get('description') as string;

  if (!description || description.trim().length < 10) {
    return { error: 'Please provide a detailed description (at least 10 characters).' };
  }

  try {
    const result = await generatePidDiagram({ description });

    if (!result.diagramDataUri || !result.dexpiData) {
        return { error: 'Failed to generate diagram. The AI model returned an empty result.' };
    }
    
    // The data URI from the generation result includes the MIME type.
    const contentType = result.diagramDataUri.match(/data:(.*);base64,/)?.[1] || 'image/png';
    
    const { highlightedImageUrl } = await highlightComponents({
        diagramDataUri: result.diagramDataUri,
        contentType: contentType,
        components: result.components,
    });

    return { data: { ...result, highlightedImageUrl }, timestamp: Date.now() };
  } catch (e) {
    console.error(e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
    return { error: `An error occurred during generation: ${errorMessage}` };
  }
}

export async function handleTroubleshoot(
  prevState: TroubleshootFormState,
  formData: FormData
): Promise<TroubleshootFormState> {
    const question = formData.get('question') as string;
    const dexpiData = formData.get('dexpiData') as string;
    const language = formData.get('language') as string;

    if (!question || question.trim().length < 5) {
        return { error: 'Please ask a more detailed question (at least 5 characters).' };
    }
    if (!dexpiData) {
        return { error: 'DEXPI data is missing, cannot troubleshoot.' };
    }

    try {
        const result = await troubleshootPid({ dexpiData, question, language });
        if (!result.answer) {
            return { error: 'The chatbot did not return an answer.' };
        }
        return { question, answer: result.answer, timestamp: Date.now() };
    } catch (e) {
        console.error(e);
        const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
        return { question, error: `An error occurred: ${errorMessage}` };
    }
}

export async function handleEditDiagram(
    prevState: EditFormState,
    formData: FormData
): Promise<EditFormState> {
    const editText = formData.get('editText') as string;
    const originalDiagramDataUri = formData.get('originalDiagramDataUri') as string;

    if (!editText || editText.trim().length < 5) {
        return { error: 'Please provide a more detailed edit description (at least 5 characters).' };
    }
    if (!originalDiagramDataUri) {
        return { error: 'The original diagram is missing.' };
    }

    try {
        const result = await editPidDiagram({ originalDiagramDataUri, editText });
        if (!result.editedDiagramDataUri) {
            return { error: 'The AI did not return an edited diagram.' };
        }
        
        // After editing, highlight the components on the new diagram
        const contentType = result.editedDiagramDataUri.match(/data:(.*);base64,/)?.[1] || 'image/png';
        const { highlightedImageUrl } = await highlightComponents({
            diagramDataUri: result.editedDiagramDataUri,
            contentType: contentType,
            components: result.analysis.components,
        });
        
        return { data: { ...result, highlightedImageUrl }, timestamp: Date.now() };
    } catch (e) {
        console.error(e);
        const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
        return { error: `An error occurred during editing: ${errorMessage}` };
    }
}

export async function handleSimulate(prevState: SimulateState, formData: FormData): Promise<SimulateState> {
    const dexpiData = formData.get('dexpiData') as string;
    const diagramDataUri = formData.get('diagramDataUri') as string;
    const diagramWidth = Number(formData.get('diagramWidth'));
    const diagramHeight = Number(formData.get('diagramHeight'));
  
    if (!dexpiData) {
      return { error: 'DEXPI data is missing, cannot run simulation.' };
    }
    if (!diagramDataUri) {
      return { error: 'Diagram image is missing, cannot run simulation.' };
    }
  
    try {
      const result = await simulatePid({ dexpiData, diagramDataUri, diagramWidth, diagramHeight });
      return { data: result };
    } catch (e) {
      console.error(e);
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      return { error: `An error occurred during simulation: ${errorMessage}` };
    }
}

export async function handleConvert(prevState: ConvertState, formData: FormData): Promise<ConvertState> {
    const componentsJson = formData.get('components') as string;
    const connectionsJson = formData.get('connections') as string;
    const annotationsJson = formData.get('annotations') as string;
    const outputFormat = formData.get('outputFormat') as SupportedFormats;
    
    if (!outputFormat) {
        return { error: 'Output format is missing.' };
    }

    try {
        if (outputFormat === 'dxf') {
            if (!componentsJson || !connectionsJson || !annotationsJson) {
                return { error: 'Component, connection, or annotation data is missing for DXF conversion.' };
            }
            const components = JSON.parse(componentsJson);
            const connections = JSON.parse(connectionsJson);
            const annotations = JSON.parse(annotationsJson);
            const dxfContent = createDxfFile({ components, connections, annotations });
            return { data: { convertedData: dxfContent } };
        }

        const dexpiData = formData.get('dexpiData') as string;
        if (!dexpiData) {
            return { error: 'DEXPI data is missing for this conversion.' };
        }

        const result = await convertDexpi({ dexpiData, outputFormat });
        return { data: result };
    } catch (e) {
        console.error(e);
        const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
        return { error: `An error occurred during conversion: ${errorMessage}` };
    }
}
