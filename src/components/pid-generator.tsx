'use client';

import { useEffect, useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { Wand2, Loader2, Image as ImageIcon, Code } from 'lucide-react';
import { handleGenerateDiagram } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { ScrollArea } from '@/components/ui/scroll-area';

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
  const [state, formAction] = useActionState(handleGenerateDiagram, initialState);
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

  const { pending } = useFormStatus();

  return (
    <div className="space-y-6">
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
        {pending && (
          <div className="w-full space-y-4">
            <Skeleton className="h-64 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        )}
        {!pending && state?.data && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Generated Diagram</h3>
            <div className="w-full aspect-video relative overflow-hidden rounded-lg border">
              <Image src={state.data.diagramDataUri} alt="Generated P&ID diagram" layout="fill" objectFit="contain" />
            </div>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="dexpi">
                <AccordionTrigger>
                  <div className="flex items-center gap-2">
                    <Code />
                    <span className="font-semibold">DEXPI Data (XML)</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <ScrollArea className="h-72 w-full rounded-md border p-4 bg-muted/50">
                    <pre className="text-sm whitespace-pre-wrap font-mono">{state.data.dexpiData}</pre>
                  </ScrollArea>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        )}
        {!pending && !state?.data && (
          <div className="w-full aspect-video rounded-lg flex flex-col items-center justify-center bg-muted/50 border-2 border-dashed">
            <ImageIcon className="h-16 w-16 text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">Your generated diagram and data will appear here</p>
          </div>
        )}
      </div>
    </div>
  );
}
