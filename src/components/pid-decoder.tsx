'use client';

import { useState, useEffect, useRef, useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { UploadCloud, FileText, Loader2 } from 'lucide-react';
import { handleExtractData } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import ReportDisplay from './report-display';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Analyzing...
        </>
      ) : (
        <>
          <FileText className="mr-2 h-4 w-4" />
          Analyze Diagram
        </>
      )}
    </Button>
  );
}

export default function PidDecoder() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initialState = { data: undefined, error: undefined, timestamp: Date.now() };
  const [state, formAction, isPending] = useActionState(handleExtractData, initialState);

  const { toast } = useToast();

  useEffect(() => {
    if (state?.error) {
      toast({
        variant: 'destructive',
        title: 'Analysis Failed',
        description: state.error,
      });
    }
  }, [state, toast]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
        // Reset state when a new file is selected
        handleReset(true);
        setFile(selectedFile);
        const reader = new FileReader();
        reader.onloadend = () => {
            setPreviewUrl(reader.result as string);
        };
        reader.readAsDataURL(selectedFile);
    }
  };
  
  const handleReset = (silent = false) => {
    setFile(null);
    setPreviewUrl(null);
    if(formRef.current && !silent) { // Don't reset the form on silent reset
        formRef.current.reset();
    }
    // A bit of a trick to clear the useFormState
    if (state.data || state.error) {
        state.data = undefined;
        state.error = undefined;
    }
    // Reset the file input
    if (fileInputRef.current && !silent) {
        fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <form ref={formRef} action={formAction} className="space-y-4">
         <div className="space-y-2">
             <Label
               htmlFor="file-upload"
               className={`relative block w-full rounded-lg border-2 border-dashed border-border p-12 text-center hover:border-primary/50 transition-colors cursor-pointer ${previewUrl ? 'hidden' : ''}`}
             >
               <UploadCloud className="mx-auto h-12 w-12 text-muted-foreground" />
               <span className="mt-2 block text-sm font-semibold text-foreground">
                 Upload a P&ID diagram
               </span>
               <span className="mt-1 block text-xs text-muted-foreground">
                 Any image or document format
               </span>
             </Label>
             <Input
                id="file-upload"
                name="file"
                type="file"
                ref={fileInputRef}
                className="sr-only"
                onChange={handleFileChange}
                accept="image/*,application/*"
              />
         </div>

        {(file && previewUrl) && (
             <div className="text-center p-4 border rounded-lg bg-muted/20">
                 <div className="font-semibold mb-2">{file?.name}</div>
                 <div className="flex justify-center items-center gap-4">
                    <SubmitButton />
                    <Button type="button" variant="outline" onClick={() => handleReset(false)}>Change File</Button>
                 </div>
             </div>
        )}
      </form>

      {isPending && (
         <div className="space-y-4 pt-4">
             <div className="animate-pulse space-y-2">
                 <div className="h-4 bg-muted rounded w-1/4"></div>
                 <div className="h-4 bg-muted rounded w-3/4"></div>
             </div>
             <div className="h-64 bg-muted rounded-lg animate-pulse"></div>
         </div>
      )}

      {state?.data && previewUrl && (
        <ReportDisplay
          analysis={state.data}
          imageUrl={previewUrl}
          fileName={file?.name || 'P&ID Diagram'}
          key={state.timestamp}
        />
      )}
    </div>
  );
}
