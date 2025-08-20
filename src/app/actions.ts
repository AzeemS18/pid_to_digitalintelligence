'use server';

import { extractPidData } from '@/ai/flows/extract-pid-data';
import { generatePidDiagram } from '@/ai/flows/generate-pid-diagram';

interface FormState {
  data?: string;
  error?: string;
  timestamp?: number;
}

export async function handleExtractData(
  prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const file = formData.get('file') as File;

  if (!file || file.size === 0) {
    return { error: 'Please select a file to analyze.' };
  }
  
  // Supported image types
  const supportedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!supportedTypes.includes(file.type)) {
    return { error: 'Unsupported file type. Please upload a JPEG, PNG, WEBP, or GIF image.' };
  }

  try {
    const buffer = await file.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const dataUri = `data:${file.type};base64,${base64}`;
    
    const result = await extractPidData({ photoDataUri: dataUri });

    if (!result.extractedData) {
      return { error: 'Failed to extract data. The AI model returned an empty result.' };
    }

    return { data: result.extractedData, timestamp: Date.now() };
  } catch (e) {
    console.error(e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
    return { error: `An error occurred during extraction: ${errorMessage}` };
  }
}

export async function handleGenerateDiagram(
  prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const description = formData.get('description') as string;

  if (!description || description.trim().length < 10) {
    return { error: 'Please provide a detailed description (at least 10 characters).' };
  }

  try {
    const result = await generatePidDiagram({ description });

    if (!result.diagramDataUri) {
        return { error: 'Failed to generate diagram. The AI model returned an empty result.' };
    }

    return { data: result.diagramDataUri, timestamp: Date.now() };
  } catch (e) {
    console.error(e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
    return { error: `An error occurred during generation: ${errorMessage}` };
  }
}
