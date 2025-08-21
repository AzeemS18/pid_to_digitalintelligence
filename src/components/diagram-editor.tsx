'use client';

import { useActionState, useEffect } from 'react';
import { useFormStatus } from 'react-dom';
import { Wand2, Loader2, AlertCircle } from 'lucide-react';
import { handleEditDiagram, EditFormState } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { ExtractPidDataOutput } from '@/ai/flows/extract-pid-data';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Applying Edit...
        </>
      ) : (
        <>
          <Wand2 className="mr-2 h-4 w-4" />
          Apply Edit
        </>
      )}
    </Button>
  );
}

interface DiagramEditorProps {
    originalDiagramDataUri: string;
    onEditSuccess: (newData: {
        imageUrl: string;
        analysis: ExtractPidDataOutput & { highlightedImageUrl: string };
        fileName: string;
      }) => void;
}

export default function DiagramEditor({ originalDiagramDataUri, onEditSuccess }: DiagramEditorProps) {
  const initialState: EditFormState = { data: undefined, error: undefined, timestamp: Date.now() };
  const [state, formAction] = useActionState(handleEditDiagram, initialState);

  useEffect(() => {
    if (state?.data) {
      onEditSuccess({
        imageUrl: state.data.editedDiagramDataUri,
        analysis: {
          ...state.data.analysis,
          highlightedImageUrl: state.data.highlightedImageUrl,
        },
        fileName: `Edited_P&ID_Diagram`,
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.timestamp]); // Depend on the timestamp to re-trigger


  return (
    <div className="space-y-4 p-4 border rounded-lg">
       <h3 className="font-semibold text-lg">Edit Diagram</h3>
       <p className="text-sm text-muted-foreground">Describe the changes you want to make to this diagram. The AI will modify the diagram and re-analyze it.</p>
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="originalDiagramDataUri" value={originalDiagramDataUri} />
        <Textarea
          name="editText"
          placeholder="e.g., 'Add a bypass line around the main pump P-101' or 'Change the level sensor to a radar type.'"
          className="min-h-[100px]"
          required
        />
        <div className="flex justify-end">
          <SubmitButton />
        </div>
      </form>

      {state?.error && (
        <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Edit Failed</AlertTitle>
            <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
