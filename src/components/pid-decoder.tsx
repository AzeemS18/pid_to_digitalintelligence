'use client';

import { useState, useEffect, useRef, useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { UploadCloud, FileText, Loader2 } from 'lucide-react';
import { handleExtractData } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import ComponentTable from './component-table';
import Image from 'next/image';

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

  const initialState = { data: undefined, error: undefined, timestamp: Date.now() };
  const [state, formAction] = useActionState(handleExtractData, initialState);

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

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }

    if (file.type.startsWith('image/')) {
        const objectUrl = URL.createObjectURL(file);
        setPreviewUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    } else {
        setPreviewUrl(null);
    }
  }, [file]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      setFile(e.target.files[0]);
    }
  };
  
  const handleReset = () => {
    setFile(null);
    setPreviewUrl(null);
    if(formRef.current) {
        formRef.current.reset();
    }
    // A bit of a trick to clear the useFormState
    state.data = undefined;
    state.error = undefined;
  };

  return (
    <div className="space-y-6">
      <form ref={formRef} action={formAction} className="space-y-4">
        <div className="space-y-2">
          {!previewUrl && !file && (
            <Label
              htmlFor="file-upload"
              className="relative block w-full rounded-lg border-2 border-dashed border-border p-12 text-center hover:border-primary/50 transition-colors cursor-pointer"
            >
              <UploadCloud className="mx-auto h-12 w-12 text-muted-foreground" />
              <span className="mt-2 block text-sm font-semibold text-foreground">
                Upload a P&ID diagram
              </span>
              <span className="mt-1 block text-xs text-muted-foreground">
                Images or documents
              </span>
              <Input
                id="file-upload"
                name="file"
                type="file"
                className="sr-only"
                onChange={handleFileChange}
                accept="image/*,application/*"
              />
            </Label>
          )}
        </div>

        {(previewUrl || file) && (
          <div className="flex justify-center">
            <Button type="submit" size="lg">
              <FileText className="mr-2 h-4 w-4" />
              Analyze {file?.type.startsWith('image/') ? 'Diagram' : 'Document'}
            </Button>
          </div>
        )}
      </form>

      {previewUrl && (
        <div className="space-y-4">
          <div className="relative aspect-video w-full overflow-hidden rounded-lg border">
            <Image src={previewUrl} alt="P&ID preview" layout="fill" objectFit="contain" />
          </div>
          <div className="text-center">
            <Button variant="outline" onClick={handleReset}>Change File</Button>
          </div>
        </div>
      )}

      {!previewUrl && file && (
         <div className="space-y-4">
            <div className="text-center p-4 border rounded-lg">
                <p className="font-semibold">{file.name}</p>
                <p className="text-sm text-muted-foreground">{file.type}</p>
                <div className="mt-4">
                     <Button variant="outline" onClick={handleReset}>Change File</Button>
                </div>
            </div>
         </div>
      )}


      {useFormStatus().pending && (
         <div className="space-y-4 pt-4">
             <div className="animate-pulse space-y-2">
                 <div className="h-4 bg-muted rounded w-1/4"></div>
                 <div className="h-4 bg-muted rounded w-3/4"></div>
             </div>
             <div className="h-64 bg-muted rounded-lg animate-pulse"></div>
         </div>
      )}

      {state?.data && <ComponentTable data={state.data} />}
    </div>
  );
}
