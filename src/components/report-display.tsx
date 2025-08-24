
'use client';

import { useRef, useState, useEffect } from 'react';
import { Download, AlertTriangle, FileText, Code, SlidersHorizontal, FileDown, MessageSquare, Pencil, Info, Star, RefreshCw, Waypoints, Eye, PlayCircle, Loader2, AlertCircle, ChevronDown, X } from 'lucide-react';
import type { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import type { ExtractPidDataOutput } from '@/ai/flows/extract-pid-data';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Chatbot from './chatbot';
import DiagramEditor from './diagram-editor';
import { cn } from '@/lib/utils';
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from './ui/alert-dialog';
import SimulationDisplay from './simulation-display';
import { handleSimulate, handleConvert } from '@/app/actions';
import type { SimulatePidOutput } from '@/ai/flows/simulate-pid';
import { useToast } from '@/hooks/use-toast';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuLabel } from './ui/dropdown-menu';
import { ScrollArea } from './ui/scroll-area';
import { SupportedFormats } from '@/lib/types';

interface ReportDisplayProps {
  analysis: ExtractPidDataOutput & { highlightedImageUrl: string };
  imageUrl: string;
  fileName: string;
}

interface EditSuccessData {
    imageUrl: string;
    analysis: ExtractPidDataOutput & { highlightedImageUrl: string };
    fileName: string;
}

export default function ReportDisplay({ analysis: initialAnalysis, imageUrl: initialImageUrl, fileName: initialFileName }: ReportDisplayProps) {
  const [currentAnalysis, setCurrentAnalysis] = useState(initialAnalysis);
  const [currentImageUrl, setImageUrl] = useState(initialImageUrl);
  const [currentFileName, setCurrentFileName] = useState(initialFileName);
  const [currentHighlightedImageUrl, setCurrentHighlightedImageUrl] = useState(initialAnalysis.highlightedImageUrl);
  const [isEdited, setIsEdited] = useState(false);

  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationData, setSimulationData] = useState<SimulatePidOutput | null>(null);
  const [simulationError, setSimulationError] = useState<string | null>(null);
  const [isSimulationOpen, setIsSimulationOpen] = useState(false);

  const [isConverting, setIsConverting] = useState<string | null>(null);

  const imageRef = useRef<HTMLImageElement>(null);
  const { toast } = useToast();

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
    if (!currentAnalysis.components || currentAnalysis.components.length === 0) return;
    const headers = ['Tag', 'Name', 'Description'];
    const rows = currentAnalysis.components.map(comp => [comp.tag, comp.name, comp.description].map(field => `"${field.replace(/"/g, '""')}"`).join(','));
    const csvContent = [headers.join(','), ...rows].join('\n');
    handleDownload(csvContent, 'text/csv;charset=utf-8;', `components_${currentFileName}.csv`);
  };

  const handleDownloadPdf = async () => {
    // Dynamically import jsPDF and autoTable
    const { default: jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');

    const doc = new jsPDF('p', 'mm', 'a4');
    const margin = 15;
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const usableWidth = pageWidth - 2 * margin;
    let y = margin;

    // --- Title ---
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('P&ID Analysis Report', pageWidth / 2, y, { align: 'center' });
    y += 8;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`File: ${currentFileName}`, pageWidth / 2, y, { align: 'center' });
    y += 15;

    // --- Diagram Image ---
    if (imageRef.current) {
        const img = imageRef.current;
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0);
        const imgData = canvas.toDataURL('image/png');
        
        const imgProps = doc.getImageProperties(imgData);
        const imgRatio = imgProps.width / imgProps.height;
        let imgHeight = usableWidth / imgRatio;
        let imgWidth = usableWidth;

        if (imgHeight > pageHeight * 0.4) {
            imgHeight = pageHeight * 0.4;
            imgWidth = imgHeight * imgRatio;
        }

        const x_pos = (pageWidth - imgWidth) / 2;
        
        if (y + imgHeight > pageHeight - margin) {
            doc.addPage();
            y = margin;
        }
        
        doc.addImage(imgData, 'PNG', x_pos, y, imgWidth, imgHeight);
        y += imgHeight + 10;
    }

    const checkPageBreak = (heightNeeded: number) => {
        if (y + heightNeeded > pageHeight - margin) {
            doc.addPage();
            y = margin;
        }
    };

    // --- Summary Section ---
    checkPageBreak(20);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Summary', margin, y);
    y += 8;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    const summaryLines = doc.splitTextToSize(currentAnalysis.summary, usableWidth);
    checkPageBreak(summaryLines.length * 5 + 10);
    doc.text(summaryLines, margin, y);
    y += summaryLines.length * 5 + 10;
    
    // --- Issues & Recommendations Section ---
    if (currentAnalysis.analysis.issues && currentAnalysis.analysis.issues.length > 0) {
        checkPageBreak(20);
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text('Issues & Recommendations', margin, y);
        y += 8;

        autoTable(doc, {
            head: [['Severity', 'Description']],
            body: currentAnalysis.analysis.issues.map(issue => [issue.severity, issue.description]),
            startY: y,
            theme: 'grid',
            headStyles: { fillColor: [46, 74, 98] }, // #2E4A62
        });
        y = (doc as any).lastAutoTable.finalY + 10;
    }
    
    // --- Component List Section ---
    if (currentAnalysis.components && currentAnalysis.components.length > 0) {
        checkPageBreak(30);
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text('Component List', margin, y);
        y += 8;
        autoTable(doc, {
            head: [['Tag', 'Name', 'Description']],
            body: currentAnalysis.components.map(c => [c.tag, c.name, c.description]),
            startY: y,
            theme: 'striped',
            headStyles: { fillColor: [46, 74, 98] },
        });
        y = (doc as any).lastAutoTable.finalY + 10;
    }

    // --- Connections List Section ---
    if (currentAnalysis.connections && currentAnalysis.connections.length > 0) {
        checkPageBreak(30);
        doc.setFontSize(16);
        doc.setFont('helvetica', 'bold');
        doc.text('Connections List', margin, y);
        y += 8;
        autoTable(doc, {
            head: [['From (Source)', 'To (Target)', 'Description']],
            body: currentAnalysis.connections.map(c => [c.sourceTag, c.targetTag, c.description]),
            startY: y,
            theme: 'striped',
            headStyles: { fillColor: [46, 74, 98] },
        });
        y = (doc as any).lastAutoTable.finalY + 10;
    }

    doc.save(`PID_Analysis_Report_${currentFileName}.pdf`);
  };

  const handleEditSuccess = (newData: EditSuccessData) => {
    setCurrentAnalysis(newData.analysis);
    setImageUrl(newData.imageUrl);
    setCurrentFileName(newData.fileName);
    setCurrentHighlightedImageUrl(newData.analysis.highlightedImageUrl);
    setIsEdited(true);
  };
  
  const handleRevert = () => {
    setImageUrl(initialImageUrl);
    setCurrentAnalysis(initialAnalysis);
    setCurrentFileName(initialFileName);
    setCurrentHighlightedImageUrl(initialAnalysis.highlightedImageUrl);
    setIsEdited(false);
  }

  const renderStars = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
        stars.push(
            <Star
                key={i}
                className={cn(
                    "h-5 w-5",
                    i <= rating ? "text-amber-400 fill-amber-400" : "text-muted-foreground/50"
                )}
            />
        );
    }
    return stars;
  };

  const handleRunSimulation = async () => {
    if (!imageRef.current) return;
    setIsSimulating(true);
    setSimulationError(null);

    const formData = new FormData();
    formData.append('dexpiData', currentAnalysis.dexpiData);
    formData.append('diagramDataUri', currentImageUrl);
    formData.append('diagramWidth', imageRef.current.naturalWidth.toString());
    formData.append('diagramHeight', imageRef.current.naturalHeight.toString());

    const result = await handleSimulate(undefined as any, formData);

    if (result.data) {
        setSimulationData(result.data);
        setIsSimulationOpen(true);
    } else {
        setSimulationError(result.error || 'An unknown error occurred during simulation.');
        toast({
            variant: 'destructive',
            title: 'Simulation Failed',
            description: result.error,
        });
    }
    setIsSimulating(false);
  };

  const handleConversion = async (format: SupportedFormats) => {
    setIsConverting(format);
    const formData = new FormData();
    formData.append('dexpiData', currentAnalysis.dexpiData);
    formData.append('outputFormat', format);

    const result = await handleConvert(undefined as any, formData);

    if (result.data) {
        const extension = format.split('/')[1] || format;
        handleDownload(result.data.convertedData, `application/${extension}`, `converted_data_${currentFileName}.${extension}`);
    } else {
        toast({
            variant: 'destructive',
            title: 'Conversion Failed',
            description: result.error,
        });
    }
    setIsConverting(null);
  };
  
  const colors = [
    '#FF0000', '#0000FF', '#00FF00', '#FFFF00', '#FF00FF', '#00FFFF',
    '#FFA500', '#800080', '#008000', '#FFC0CB'
  ];

  return (
    <>
    <Card className="w-full max-w-none">
       <CardHeader className="flex flex-col sm:flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Analysis Report</CardTitle>
          <CardDescription className="mt-1">For file: {currentFileName}</CardDescription>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            {isEdited && (
              <Button onClick={handleRevert} variant="outline" size="sm">
                <RefreshCw className="mr-2" />
                Revert to Original
              </Button>
            )}
             <Button onClick={handleRunSimulation} variant="outline" size="sm" disabled={isSimulating}>
                {isSimulating ? <Loader2 className="mr-2 animate-spin" /> : <PlayCircle className="mr-2" />}
                Simulate
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm">
                  <Download className="mr-2" />
                  Download
                  <ChevronDown className="ml-2" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80">
                <DropdownMenuLabel>Common Formats</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleDownloadCsv}>
                  Component List (CSV)
                  <span className="ml-auto text-xs text-muted-foreground">For spreadsheets</span>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => handleDownload(currentAnalysis.dexpiJsonData, 'application/json', `dexpi_${currentFileName}.json`)}>
                  DEXPI Data (JSON)
                  <span className="ml-auto text-xs text-muted-foreground">For web/APIs</span>
                </DropdownMenuItem>

                <DropdownMenuSeparator />
                <DropdownMenuLabel>Industry & ISO Standards</DropdownMenuLabel>
                <DropdownMenuSeparator />
                
                <DropdownMenuItem onClick={() => handleDownload(currentAnalysis.dexpiData, 'application/xml', `dexpi_${currentFileName}.xml`)}>
                  P&ID Digital Exchange (DEXPI/XML)
                  <span className="ml-auto text-xs text-muted-foreground">Interoperability</span>
                </DropdownMenuItem>

                <DropdownMenuItem onClick={() => handleConversion('rdf/xml')} disabled={isConverting === 'rdf/xml'}>
                  {isConverting === 'rdf/xml' && <Loader2 className="mr-2 animate-spin" />}
                  Process Data Integration (ISO 15926)
                  <span className="ml-auto text-xs text-muted-foreground">RDF/XML Format</span>
                </DropdownMenuItem>
                
                <DropdownMenuItem disabled>
                  CAD Data Exchange (ISO 10303)
                  <span className="ml-auto text-xs text-muted-foreground">STEP Format</span>
                </DropdownMenuItem>
                
                <DropdownMenuItem onClick={() => handleConversion('dxf')} disabled={isConverting === 'dxf'}>
                   {isConverting === 'dxf' && <Loader2 className="mr-2 animate-spin" />}
                  CAD Drawing (DXF)
                  <span className="ml-auto text-xs text-muted-foreground">AutoCAD</span>
                </DropdownMenuItem>
                
                <DropdownMenuItem disabled>
                  Geospatial Metadata (ISO 19115)
                  <span className="ml-auto text-xs text-muted-foreground">XML/JSON Format</span>
                </DropdownMenuItem>
                
                <DropdownMenuSeparator />
                <DropdownMenuLabel>Documents</DropdownMenuLabel>
                <DropdownMenuSeparator />

                <DropdownMenuItem onClick={handleDownloadPdf}>
                  Engineering Documentation (ISO 32000)
                  <span className="ml-auto text-xs text-muted-foreground">PDF Report</span>
                </DropdownMenuItem>
                
              </DropdownMenuContent>
            </DropdownMenu>
        </div>
        </CardHeader>
      <CardContent>
        <div className="relative aspect-video w-full overflow-hidden rounded-lg border mb-6">
            <img ref={imageRef} src={currentImageUrl} alt="P&ID diagram" className="w-full h-full object-contain" />
        </div>
        
        <div className="p-4 bg-background text-foreground">
            <h1 className="text-2xl font-bold mb-4 sr-only">P&ID Analysis Report for {currentFileName}</h1>

          <Accordion type="multiple" defaultValue={['summary', 'issues']} className="w-full">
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
                    <span className="font-semibold">Issues & Recommendations</span>
                 </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className="p-2 space-y-4">
                    <Card>
                       <CardHeader className="flex-row items-center gap-4 pb-2">
                         <Star className="h-6 w-6 text-muted-foreground" />
                         <div className="flex-1">
                             <CardTitle className="text-base">Diagram Rating</CardTitle>
                             <CardDescription>Based on quality, clarity, and completeness.</CardDescription>
                         </div>
                         <div className="flex items-center gap-1">
                           {renderStars(currentAnalysis.analysis.diagramRating)}
                         </div>
                       </CardHeader>
                    </Card>

                    {currentAnalysis.analysis.issues && currentAnalysis.analysis.issues.length > 0 ? (
                      <ul className="space-y-4">
                        {currentAnalysis.analysis.issues.map((issue, index) => (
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

            <AccordionItem value="highlighted-image">
              <AccordionTrigger>
                 <div className="flex items-center gap-2">
                    <Eye />
                    <span className="font-semibold">Analyzed Image</span>
                 </div>
              </AccordionTrigger>
              <AccordionContent>
                <div className='p-2 space-y-4'>
                    <div className="relative aspect-video w-full overflow-hidden rounded-lg border">
                        <img src={currentHighlightedImageUrl} alt="Highlighted P&ID diagram" className="w-full h-full object-contain" />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                        {currentAnalysis.components.map((comp, index) => (
                            <div key={comp.tag} className="flex items-center gap-2 text-sm p-2 rounded-md border">
                                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />
                                <span className="font-mono text-xs">{comp.tag}</span>
                                <span className="text-muted-foreground truncate text-xs">{comp.name}</span>
                            </div>
                        ))}
                    </div>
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
                    originalDiagramDataUri={currentImageUrl}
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
                <Chatbot dexpiData={currentAnalysis.dexpiData} />
              </AccordionContent>
            </AccordionItem>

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
                 {currentAnalysis.components && currentAnalysis.components.length > 0 ? (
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
                         {currentAnalysis.components.map((comp, index) => (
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
             
            <AccordionItem value="connections">
              <AccordionTrigger>
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2">
                    <Waypoints />
                    <span className="font-semibold">Connections List</span>
                  </div>
                </div>
              </AccordionTrigger>
              <AccordionContent>
                {currentAnalysis.connections && currentAnalysis.connections.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>From (Source)</TableHead>
                        <TableHead>To (Target)</TableHead>
                        <TableHead>Description</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {currentAnalysis.connections.map((conn, index) => (
                        <TableRow key={index}>
                          <TableCell className="font-mono">{conn.sourceTag}</TableCell>
                          <TableCell className="font-mono">{conn.targetTag}</TableCell>
                          <TableCell>{conn.description}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="p-4 text-muted-foreground">No connections were identified.</p>
                )}
              </AccordionContent>
            </AccordionItem>
            
            <AccordionItem value="dexpi-xml">
               <AccordionTrigger>
                 <div className="flex items-center justify-between w-full">
                   <div className="flex items-center gap-2">
                     <Code />
                     <span className="font-semibold">DEXPI Data (XML)</span>
                   </div>
                 </div>
               </AccordionTrigger>
               <AccordionContent>
                 <ScrollArea className="h-72 w-full rounded-md border bg-muted/50 p-4">
                   <pre className="text-sm whitespace-pre-wrap font-mono">{currentAnalysis.dexpiData}</pre>
                 </ScrollArea>
               </AccordionContent>
             </AccordionItem>

            <AccordionItem value="dexpi-json">
               <AccordionTrigger>
                 <div className="flex items-center justify-between w-full">
                   <div className="flex items-center gap-2">
                     <Code />
                     <span className="font-semibold">DEXPI Data (JSON)</span>
                   </div>
                 </div>
               </AccordionTrigger>
               <AccordionContent>
                 <ScrollArea className="h-72 w-full rounded-md border bg-muted/50 p-4">
                   <pre className="text-sm whitespace-pre-wrap font-mono">{currentAnalysis.dexpiJsonData}</pre>
                 </ScrollArea>
               </AccordionContent>
             </AccordionItem>
          </Accordion>
        </div>
      </CardContent>
    </Card>

    <AlertDialog open={isSimulationOpen} onOpenChange={setIsSimulationOpen}>
        <AlertDialogContent className="max-w-7xl">
            <AlertDialogHeader>
                <AlertDialogTitle>P&ID Simulation</AlertDialogTitle>
                <AlertDialogDescription>
                    Showing animated process flow and key data points.
                </AlertDialogDescription>
            </AlertDialogHeader>

            <button onClick={() => setIsSimulationOpen(false)} className="absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground">
                <X className="h-4 w-4" />
                <span className="sr-only">Close</span>
            </button>
            
            <div className="w-full">
                {simulationData ? (
                    <SimulationDisplay
                        imageUrl={currentImageUrl}
                        simulationData={simulationData}
                    />
                ) : (
                    <div className="flex items-center justify-center h-96">
                        <Loader2 className="animate-spin" />
                    </div>
                )}
            </div>

            <AlertDialogFooter>
                <AlertDialogCancel>Close</AlertDialogCancel>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
