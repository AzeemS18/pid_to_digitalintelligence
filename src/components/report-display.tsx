'use client';

import { useRef, useActionState, useEffect, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Download, AlertTriangle, FileText, Code, SlidersHorizontal, Edit, Loader2 } from 'lucide-react';
import type { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import type { EditPidDiagramOutput } from '@/ai/flows/edit-pid-diagram';
import type { ExtractPidDataOutput } from '@/ai/flows/extract-pid-data';
import { handleEditDiagram } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';

interface ReportDisplayProps {
  analysis: ExtractPidDataOutput;
  imageUrl: string;
  fileName: string;
}

function EditSubmitButton() {
    const { pending } = useFormStatus();
    return (
      <Button type="submit" disabled={pending} size="sm">
        {pending ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Applying & Re-analyzing...
          </>
        ) : (
          <>
            <Edit className="mr-2 h-4 w-4" />
            Apply Changes
          </>
        )}
      </Button>
    );
  }

export default function ReportDisplay({ analysis: initialAnalysis, imageUrl: initialImageUrl, fileName }: ReportDisplayProps) {
  const reportRef = useRef<HTMLDivElement>(null);
  const [currentAnalysis, setCurrentAnalysis] = useState(initialAnalysis);
  const [currentImageUrl, setCurrentImageUrl] = useState(initialImageUrl);
  const editFormRef = useRef<HTMLFormElement>(null);

  const initialState = { data: undefined, error: undefined, timestamp: Date.now() };
  const [editState, formAction] = useActionState(handleEditDiagram, initialState);
  const { toast } = useToast();

  useEffect(() => {
    if (editState?.error) {
      toast({
        variant: 'destructive',
        title: 'Edit Failed',
        description: editState.error,
      });
    } else if (editState?.data) {
        setCurrentImageUrl(editState.data.editedDiagramDataUri);
        setCurrentAnalysis(editState.data.analysis);
        if (editFormRef.current) {
            editFormRef.current.reset();
        }
        toast({
            title: 'Diagram Updated & Re-analyzed',
            description: 'Your changes have been applied successfully.',
        });
    }
  }, [editState, toast]);

   useEffect(() => {
    setCurrentImageUrl(initialImageUrl);
    setCurrentAnalysis(initialAnalysis);
  }, [initialImageUrl, initialAnalysis]);


  const getSeverityBadge = (severity: 'Low' | 'Medium' | 'High') => {
    switch (severity) {
      case 'High':
        return 'destructive';
      case 'Medium':
        return 'secondary';
      default:
        return 'outline';
    }
  };

  const handleDownloadPdf = async () => {
    const input = reportRef.current;
    if (!input) return;
    
    // Dynamically import jsPDF
    const { default: jsPDF } = await import('jspdf');

    // Temporarily make the hidden image visible for canvas capture
    const imageElement = input.querySelector('#pdf-image') as HTMLImageElement;
    if (imageElement) imageElement.style.display = 'block';

    const canvas = await html2canvas(input, {
        scale: 2, // Higher scale for better quality
        useCORS: true,
    });

    // Hide the image again
    if (imageElement) imageElement.style.display = 'none';

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = canvas.width;
    const imgHeight = canvas.height;
    const ratio = imgWidth / imgHeight;
    const width = pdfWidth - 20; // with margin
    const height = width / ratio;

    let finalHeight = height;
    if (height > pdfHeight - 20) {
        finalHeight = pdfHeight - 20;
    }

    pdf.addImage(imgData, 'PNG', 10, 10, width, finalHeight);
    pdf.save(`PID_Analysis_Report_${fileName}.pdf`);
  };

  return (
    <Card>
       <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Analysis Report</CardTitle>
          <Button onClick={handleDownloadPdf} variant="outline" size="sm">
            <Download className="mr-2" />
            Download PDF
          </Button>
        </CardHeader>
      <CardContent>
        <div className="relative aspect-video w-full overflow-hidden rounded-lg border mb-4">
            <Image src={currentImageUrl} alt="P&ID diagram" layout="fill" objectFit="contain" />
        </div>

        <Accordion type="multiple" defaultValue={['summary']} className="w-full">
            <AccordionItem value="edit">
              <AccordionTrigger>
                <div className="flex items-center gap-2">
                    <Edit />
                    <span className="font-semibold">Edit Diagram</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="p-2">
                 <form ref={editFormRef} action={formAction} className="space-y-4">
                    <input type="hidden" name="originalDiagramDataUri" value={currentImageUrl} />
                    <Textarea
                        name="editText"
                        placeholder="e.g., 'Add a second pump in parallel to P-101' or 'Change the valve V-102 to a gate valve.'"
                        className="text-base"
                        required
                    />
                    <div className="flex justify-end">
                        <EditSubmitButton />
                    </div>
                 </form>
              </AccordionContent>
            </AccordionItem>
        </Accordion>
        
        <div ref={reportRef} className="p-4 bg-background text-foreground">
             {/* This image is hidden in the UI but included in the PDF */}
            <img id="pdf-image" src={currentImageUrl} alt={fileName} style={{ display: 'none', width: '100%' }} />
            <h1 className="text-2xl font-bold mb-4">P&ID Analysis Report for {fileName}</h1>

          <Accordion type="multiple" defaultValue={['summary']} className="w-full">
            <AccordionItem value="summary">
              <AccordionTrigger>
                <div className="flex items-center gap-2">
                    <FileText />
                    <span className="font-semibold">Summary</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="text-base leading-relaxed p-2">
                {currentAnalysis.summary}
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="issues">
              <AccordionTrigger>
                 <div className="flex items-center gap-2">
                    <AlertTriangle />
                    <span className="font-semibold">Potential Issues</span>
                 </div>
              </AccordionTrigger>
              <AccordionContent>
                {currentAnalysis.issues && currentAnalysis.issues.length > 0 ? (
                  <ul className="space-y-4 p-2">
                    {currentAnalysis.issues.map((issue, index) => (
                      <li key={index} className="flex items-start gap-4 p-3 rounded-lg border">
                        <Badge variant={getSeverityBadge(issue.severity)} className="mt-1">{issue.severity}</Badge>
                        <p className="flex-1">{issue.description}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="p-4 text-muted-foreground">No potential issues were identified.</p>
                )}
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="components">
              <AccordionTrigger>
                <div className="flex items-center gap-2">
                  <SlidersHorizontal />
                  <span className="font-semibold">Component List</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                {currentAnalysis.components && currentAnalysis.components.length > 0 ? (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Tag</TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead>Description</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {currentAnalysis.components.map((comp, index) => (
                                <TableRow key={index}>
                                    <TableCell className="font-mono">{comp.tag}</TableCell>
                                    <TableCell className="font-semibold">{comp.name}</TableCell>
                                    <TableCell>{comp.description}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                ) : (
                  <p className="p-4 text-muted-foreground">No components were identified.</p>
                )}
              </AccordionContent>
            </AccordionItem>
            
            <AccordionItem value="dexpi">
              <AccordionTrigger>
                <div className="flex items-center gap-2">
                    <Code />
                    <span className="font-semibold">DEXPI Data (XML)</span>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <ScrollArea className="h-72 w-full rounded-md border p-4 bg-muted/50">
                  <pre className="text-sm whitespace-pre-wrap font-mono">{currentAnalysis.dexpiData}</pre>
                </ScrollArea>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </CardContent>
    </Card>
  );
}
