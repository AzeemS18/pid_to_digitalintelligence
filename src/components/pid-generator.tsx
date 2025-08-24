
'use client';

import { useEffect, useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Wand2, Loader2, Image as ImageIcon } from 'lucide-react';
import { handleGenerateDiagram } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import ReportDisplay from './report-display';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? (
        <>
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          Generating...
        </>
      ) : (
        <>
          <Wand2 className="mr-2 h-4 w-4" />
          Generate
        </>
      )}
    </Button>
  );
}

export default function PidGenerator() {
  const initialState = { data: undefined, error: undefined, timestamp: Date.now() };
  const [state, formAction, isPending] = useActionState(handleGenerateDiagram, initialState);
  const { toast } = useToast();

  useEffect(() => {
    if (state?.error) {
      toast({
        variant: 'destructive',
        title: 'Generation Failed',
        description: state.error,
      });
    }
  }, [state, toast]);

  return (
    <div className="space-y-6 dotted-bg-green">
      <form action={formAction} className="space-y-4">
        <Textarea
          name="description"
          placeholder="Describe the process or system, for example: 'A water feed line with a manual valve flows into a heated tank. A pump draws water from the tank, and a level sensor monitors the water level.'"
          className="min-h-[120px] text-base"
          required
        />
        <div className="flex justify-end">
          <SubmitButton />
        </div>
      </form>

      <div className="mt-6">
        {isPending && (
          <div className="w-full space-y-4">
             <div className="animate-pulse space-y-2">
                 <div className="h-4 bg-muted rounded w-1/4"></div>
                 <div className="h-4 bg-muted rounded w-3/4"></div>
             </div>
             <div className="h-96 bg-muted rounded-lg animate-pulse"></div>
          </div>
        )}
        {!isPending && state?.data && (
          <ReportDisplay
            analysis={state.data}
            imageUrl={state.data.diagramDataUri}
            fileName="Generated_P&ID_Diagram"
            key={state.timestamp}
          />
        )}
        {!isPending && !state?.data && (
          <div className="w-full aspect-video rounded-lg flex flex-col items-center justify-center bg-muted/50 border-2 border-dashed">
            <ImageIcon className="h-16 w-16 text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">Your generated diagram and report will appear here</p>
          </div>
        )}
      </div>
    </div>
  );
}
