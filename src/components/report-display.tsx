'use client';

import { useRef, useState, useEffect } from 'react';
import { Download, AlertTriangle, FileText, Code, SlidersHorizontal, FileDown, MessageSquare, Pencil, Undo2, Info, PercentCircle } from 'lucide-react';
import type { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import type { ExtractPidDataOutput } from '@/ai/flows/extract-pid-data';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Image from 'next/image';
import Chatbot from './chatbot';
import DiagramEditor from './diagram-editor';
import { Progress } from './ui/progress';

interface ReportDisplayProps {
  analysis: ExtractPidDataOutput;
  imageUrl: string;
  fileName: string;
}

interface DiagramState {
    analysis: ExtractPidDataOutput;
    imageUrl: string;
    fileName: string;
}

export default function ReportDisplay({ analysis: initialAnalysis, imageUrl: initialImageUrl, fileName: initialFileName }: ReportDisplayProps) {
  
  const [originalState, setOriginalState] = useState<DiagramState | null>(null);
  const [currentState, setCurrentState] = useState<DiagramState>({
    analysis: initialAnalysis,
    imageUrl: initialImageUrl,
    fileName: initialFileName,
  });
  
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Reset state when a completely new report is passed in
    setCurrentState({
      analysis: initialAnalysis,
      imageUrl: initialImageUrl,
      fileName: initialFileName,
    });
    setOriginalState(null); // Clear history for new report
  }, [initialAnalysis, initialImageUrl, initialFileName]);


  const handleEditSuccess = (newData: { imageUrl: string; analysis: ExtractPidDataOutput; fileName: string; }) => {
    // Save the current state as the original if it's the first edit
    if (!originalState) {
        setOriginalState(currentState);
    }
    setCurrentState({
        imageUrl: newData.imageUrl,
        analysis: newData.analysis,
        fileName: newData.fileName,
    });
  };

  const handleRevert = () => {
    if (originalState) {
        setCurrentState(originalState);
        setOriginalState(null); // Reset history after reverting
    }
  }

  const getSeverityBadge = (severity: 'Low' | 'Medium' | 'High' | 'Info') => {
    switch (severity) {
      case 'High':
        return 'destructive';
      case 'Medium':
        return 'secondary';
      case 'Info':
        return 'default';
      default:
        return 'outline';
    }
  };
  
  const handleDownload = (content: string, contentType: string, downloadFileName: string) => {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = downloadFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  
  const handleDownloadCsv = () => {
    if (!currentState.analysis.components || currentState.analysis.components.length === 0) return;
    const headers = ['Tag', 'Name', 'Description'];
    const rows = currentState.analysis.components.map(comp => [comp.tag, comp.name, comp.description].map(field => `"${field.replace(/"/g, '""')}"`).join(','));
    const csvContent = [headers.join(','), ...rows].join('\n');
    handleDownload(csvContent, 'text/csv;charset=utf-8;', `components_${currentState.fileName}.csv`);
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
    pdf.save(`PID_Analysis_Report_${currentState.fileName}.pdf`);
  };

  return (
    <Card className="w-full max-w-none">
       <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Analysis Report</CardTitle>
          <CardDescription className="mt-1">For file: {currentState.fileName}</CardDescription>
        </div>
          <div className="flex items-center gap-2">
            {originalState && (
                <Button onClick={handleRevert} variant="secondary" size="sm">
                    <Undo2 className="mr-2" />
                    Revert to Original
                </Button>
            )}
            <Button onClick={handleDownloadPdf} variant="outline" size="sm">
                <Download className="mr-2" />
                Download Report PDF
            </Button>
          </div>
        </CardHeader>
      <CardContent>
        <div className="relative aspect-video w-full overflow-hidden rounded-lg border mb-6">
            <Image src={currentState.imageUrl} alt="P&ID diagram" layout="fill" objectFit="contain" />
        </div>
        
        <div ref={reportRef} className="p-4 bg-background text-foreground">
             {/* This image is hidden in the UI but included in the PDF */}
            <img id="pdf-image" src={currentState.imageUrl} alt={currentState.fileName} style={{ display: 'none', width: '100%' }} />
            <h1 className="text-2xl font-bold mb-4 sr-only">P&ID Analysis Report for {currentState.fileName}</h1>

          <Accordion type="multiple" defaultValue={['summary', 'issues']} className="w-full">
            <AccordionItem value="summary">
              <AccordionTrigger>
                <div className="flex items-center gap-2">
                    <FileText />
                    <span className="font-semibold">Summary</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="text-base leading-relaxed p-2">
                {currentState.analysis.summary}
              </AccordionContent>
            </AccordionItem>
            
            <AccordionItem value="issues">
              <AccordionTrigger>
                 <div className="flex items-center gap-2">
                    <AlertTriangle />
                    <span className="font-semibold">Analysis & Clarifications</span>
                 </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="p-2 space-y-4">
                    <Card>
                       <CardHeader className="flex-row items-center gap-4 pb-2">
                         <PercentCircle className="h-6 w-6 text-muted-foreground" />
                         <div className="flex-1">
                             <CardTitle className="text-base">AI Confidence Score</CardTitle>
                             <CardDescription>Based on diagram quality and clarity.</CardDescription>
                         </div>
                         <span className="text-2xl font-bold text-primary">{currentState.analysis.analysis.confidenceScore}%</span>
                       </CardHeader>
                       <CardContent>
                         <Progress value={currentState.analysis.analysis.confidenceScore} className="h-2" />
                       </CardContent>
                    </Card>

                    {currentState.analysis.analysis.issues && currentState.analysis.analysis.issues.length > 0 ? (
                      <ul className="space-y-4">
                        {currentState.analysis.analysis.issues.map((issue, index) => (
                          <li key={index} className="flex items-start gap-4 p-3 rounded-lg border">
                            <Badge variant={getSeverityBadge(issue.severity)} className="mt-1 capitalize flex-shrink-0">
                               {issue.severity === 'Info' ? <Info className="mr-1.5" /> : <AlertTriangle className="mr-1.5" />}
                               {issue.severity}
                            </Badge>
                            <p className="flex-1 text-sm">{issue.description}</p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="p-4 text-center text-muted-foreground">No potential issues or ambiguities were identified.</p>
                    )}
                </div>
              </AccordionContent>
            </AccordionItem>
            
            <AccordionItem value="edit">
              <AccordionTrigger>
                 <div className="flex items-center gap-2">
                    <Pencil />
                    <span className="font-semibold">Edit Diagram</span>
                 </div>
              </AccordionTrigger>
              <AccordionContent>
                <DiagramEditor
                    originalDiagramDataUri={currentState.imageUrl}
                    onEditSuccess={handleEditSuccess}
                />
              </AccordionContent>
            </AccordionItem>

            <AccordionItem value="chatbot">
              <AccordionTrigger>
                 <div className="flex items-center gap-2">
                    <MessageSquare />
                    <span className="font-semibold">Maintenance & Troubleshooting Chat</span>
                 </div>
              </AccordionTrigger>
              <AccordionContent>
                <Chatbot dexpiData={currentState.analysis.dexpiData} />
              </AccordionContent>
            </AccordionContent>

            <AccordionItem value="components">
               <AccordionTrigger>
                 <div className="flex items-center justify-between w-full">
                   <div className="flex items-center gap-2">
                     <SlidersHorizontal />
                     <span className="font-semibold">Component List</span>
                   </div>
                 </div>
               </AccordionTrigger>
               <AccordionContent>
                 {currentState.analysis.components && currentState.analysis.components.length > 0 ? (
                   <>
                     <div className="flex justify-end mb-2">
                       <Button variant="outline" size="sm" onClick={handleDownloadCsv}>
                         <FileDown className="mr-2" />
                         Download CSV
                       </Button>
                     </div>
                     <Table>
                       <TableHeader>
                         <TableRow>
                           <TableHead>Tag</TableHead>
                           <TableHead>Name</TableHead>
                           <TableHead>Description</TableHead>
                         </TableRow>
                       </TableHeader>
                       <TableBody>
                         {currentState.analysis.components.map((comp, index) => (
                           <TableRow key={index}>
                             <TableCell className="font-mono">{comp.tag}</TableCell>
                             <TableCell className="font-semibold">{comp.name}</TableCell>
                             <TableCell>{comp.description}</TableCell>
                           </TableRow>
                         ))}
                       </TableBody>
                     </Table>
                   </>
                 ) : (
                   <p className="p-4 text-muted-foreground">No components were identified.</p>
                 )}
               </AccordionContent>
             </AccordionItem>
            
            <AccordionItem value="dexpi">
               <AccordionTrigger>
                 <div className="flex items-center justify-between w-full">
                   <div className="flex items-center gap-2">
                     <Code />
                     <span className="font-semibold">DEXPI Data (XML/JSON)</span>
                   </div>
                 </div>
               </AccordionTrigger>
               <AccordionContent>
                 <div className="flex justify-end gap-2 mb-2">
                   <Button variant="outline" size="sm" onClick={() => handleDownload(currentState.analysis.dexpiData, 'application/xml', `dexpi_${currentState.fileName}.xml`)}>
                     <FileDown className="mr-2" />
                     Download XML
                   </Button>
                   <Button variant="outline" size="sm" onClick={() => handleDownload(currentState.analysis.dexpiJsonData, 'application/json', `dexpi_${currentState.fileName}.json`)}>
                     <FileDown className="mr-2" />
                     Download JSON
                   </Button>
                 </div>
                 <ScrollArea className="h-72 w-full rounded-md border p-4 bg-muted/50">
                   <pre className="text-sm whitespace-pre-wrap font-mono">{currentState.analysis.dexpiData}</pre>
                 </ScrollArea>
               </AccordionContent>
             </AccordionItem>
          </Accordion>
        </div>
      </CardContent>
    </Card>
  );
}
