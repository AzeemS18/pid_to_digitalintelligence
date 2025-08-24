
'use client';

import { useState, useEffect, useRef, useActionState, useTransition } from 'react';
import { useFormStatus } from 'react-dom';
import { UploadCloud, FileText, Loader2, RefreshCw } from 'lucide-react';
import { handleExtractData } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import ReportDisplay from './report-display';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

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

function LoadingIndicator() {
    const { pending } = useFormStatus();
    return pending && (
        <div className="space-y-4 pt-4">
           <div className="flex items-center justify-center flex-col gap-4 text-center">
               <Loader2 className="h-8 w-8 animate-spin text-primary" />
               <h3 className="text-xl font-semibold">Analyzing Diagram</h3>
               <p className="text-muted-foreground">The AI is processing the diagram. This may take a moment...</p>
           </div>
            <div className="animate-pulse space-y-2 pt-8">
                <div className="h-96 bg-muted rounded-lg animate-pulse"></div>
            </div>
        </div>
     );
}

export default function PidDecoder() {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const initialState = { data: undefined, error: undefined, timestamp: Date.now() };
  const [state, formAction] = useActionState(handleExtractData, initialState);
  const [isTransitionPending, startTransition] = useTransition();


  const { toast } = useToast();

  useEffect(() => {
    if (state?.error) {
      // The toast is now handled within the component's render logic
      // to avoid issues with stale state in the toast hook.
    }
    // If we have a new result, clear the file input for the next upload
    if (state?.data) {
        if(fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    }
  }, [state]);
  
  const handleFileSelect = (selectedFile: File | null) => {
    if (selectedFile) {
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFileSelect(e.target.files?.[0] || null);
  };
  
  const handleDragEnter = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      if (fileInputRef.current) {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(droppedFile);
        fileInputRef.current.files = dataTransfer.files;
      }
      handleFileSelect(droppedFile);
    }
  };


  const handleReset = () => {
    setFile(null);
    setPreviewUrl(null);
    if(formRef.current) {
        formRef.current.reset();
    }
    // Manually clear the action state by re-submitting with no file
    startTransition(() => {
        const formData = new FormData(); 
        formAction(formData);
    });

    if (fileInputRef.current) {
        fileInputRef.current.value = '';
    }
  };

  // If there's a result, show it. Don't show the upload form.
  if (state?.data && previewUrl) {
    return (
        <div className='space-y-6'>
            <div className='flex justify-end'>
                <Button onClick={handleReset} variant="outline">
                    <RefreshCw className="mr-2" />
                    Analyze Another Diagram
                </Button>
            </div>
            <ReportDisplay
                analysis={state.data}
                imageUrl={previewUrl}
                fileName={file?.name || 'P&ID Diagram'}
                key={state.timestamp}
            />
        </div>
    );
  }

  return (
    <div className="space-y-6 dotted-bg-green">
        <form ref={formRef} action={formAction} className="space-y-4">
            
            <div className="space-y-2">
                <Label
                  htmlFor="file-upload"
                  className={`relative block w-full rounded-lg border-2 border-dashed border-border p-12 text-center transition-colors cursor-pointer hover:border-primary/50 ${isDragging ? 'border-primary bg-primary/10' : ''}`}
                  onDragEnter={handleDragEnter}
                  onDragLeave={handleDragLeave}
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                >
                  <UploadCloud className="mx-auto h-12 w-12 text-muted-foreground" />
                  <span className="mt-2 block text-sm font-semibold text-foreground">
                    Drag & drop a diagram here, or click to upload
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
                   accept="image/*,application/pdf,application/dxf,application/postscript,image/svg+xml"
                 />
            </div>
            
            {previewUrl && (
                <Card>
                    <CardContent className="p-4 space-y-4">
                        <div className="relative aspect-video w-full overflow-hidden rounded-lg border bg-muted/20">
                           <img src={previewUrl} alt={file?.name || 'P&ID preview'} className="w-full h-full object-contain" />
                        </div>
                        <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                           <div className="font-semibold text-sm">{file?.name}</div>
                           <div className="flex items-center gap-4">
                              <SubmitButton />
                           </div>
                        </div>
                    </CardContent>
                </Card>
            )}
             <LoadingIndicator />
        </form>

      {state?.error && (
        <Alert variant="destructive">
            <AlertTitle>Analysis Failed</AlertTitle>
            <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      )}

    </div>
  );
}
