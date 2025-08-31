
'use client';

import { useRef, useState } from 'react';
import { Download, AlertTriangle, FileText, Code, SlidersHorizontal, FileDown, MessageSquare, Pencil, Info, Star, RefreshCw, Waypoints, Eye, PlayCircle, Loader2, ChevronDown, X } from 'lucide-react';
import type { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import type { ExtractPidDataOutput } from '@/ai/flows/extract-pid-data';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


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

    // Pass different data based on format
    if (format === 'dxf') {
        formData.append('components', JSON.stringify(currentAnalysis.components));
        formData.append('connections', JSON.stringify(currentAnalysis.connections));
        formData.append('annotations', JSON.stringify(currentAnalysis.annotations));
    } else {
        formData.append('dexpiData', currentAnalysis.dexpiData);
    }

    formData.append('outputFormat', format);
    
    const result = await handleConvert(undefined as any, formData);

    if (result.data) {
        const extension = format === 'dxf' ? 'dxf' : (format.split('/')[1] || format);
        const mimeType = format === 'dxf' ? 'application/dxf' : `application/${extension}`;
        handleDownload(result.data.convertedData, mimeType, `converted_data_${currentFileName}.${extension}`);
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
                 <DropdownMenuItem onClick={() => handleConversion('dxf')} disabled={isConverting === 'dxf'}>
                    {isConverting === 'dxf' && <Loader2 className="mr-2 animate-spin" />}
                    CAD Drawing (DXF)
                    <span className="ml-auto text-xs text-muted-foreground">AutoCAD R12</span>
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
        
        <Tabs defaultValue="summary" className="w-full">
            <TabsList className="grid w-full grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-10">
                <TabsTrigger value="summary">Summary</TabsTrigger>
                <TabsTrigger value="issues">Issues</TabsTrigger>
                <TabsTrigger value="analyzed-image">Analyzed Image</TabsTrigger>
                <TabsTrigger value="edit">Edit</TabsTrigger>
                <TabsTrigger value="chatbot">Chat</TabsTrigger>
                <TabsTrigger value="components">Components</TabsTrigger>
                <TabsTrigger value="connections">Connections</TabsTrigger>
                <TabsTrigger value="dexpi-xml">DEXPI (XML)</TabsTrigger>
                <TabsTrigger value="dexpi-json">DEXPI (JSON)</TabsTrigger>
                <TabsTrigger value="dxf">DXF</TabsTrigger>
            </TabsList>

            <TabsContent value="summary" className="pt-6">
                <div className="dotted-bg-green">
                    <div className="text-base leading-relaxed">
                        {currentAnalysis.summary}
                    </div>
                </div>
            </TabsContent>
            <TabsContent value="issues" className="pt-6">
                <div className="dotted-bg-green">
                    <div className="space-y-4">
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
                                <li key={index} className="flex items-start gap-4 p-3 rounded-lg border bg-background/50">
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
                </div>
            </TabsContent>
            <TabsContent value="analyzed-image" className="pt-6">
                <div className="dotted-bg-green">
                    <div className='space-y-4'>
                        <div className="relative aspect-video w-full overflow-hidden rounded-lg border">
                            <img src={currentHighlightedImageUrl} alt="Highlighted P&ID diagram" className="w-full h-full object-contain" />
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                            {currentAnalysis.components.map((comp, index) => (
                                <div key={comp.tag} className="flex items-center gap-2 text-sm p-2 rounded-md border bg-background/50">
                                    <div className="w-4 h-4 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />
                                    <span className="font-mono text-xs">{comp.tag}</span>
                                    <span className="text-muted-foreground truncate text-xs">{comp.name}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </TabsContent>
            <TabsContent value="edit" className="pt-6">
                <div className="dotted-bg-green">
                    <DiagramEditor
                        originalDiagramDataUri={currentImageUrl}
                        onEditSuccess={handleEditSuccess}
                    />
                </div>
            </TabsContent>
            <TabsContent value="chatbot" className="pt-6">
                <div className="dotted-bg-green">
                    <Chatbot dexpiData={currentAnalysis.dexpiData} />
                </div>
            </TabsContent>
            <TabsContent value="components" className="pt-6">
                <div className="dotted-bg-green">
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
                </div>
            </TabsContent>
            <TabsContent value="connections" className="pt-6">
                <div className="dotted-bg-green">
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
                </div>
            </TabsContent>
            <TabsContent value="dexpi-xml" className="pt-6">
                <div className="dotted-bg-green">
                    <ScrollArea className="h-[600px] w-full rounded-md border bg-muted/50 p-4">
                        <pre className="text-sm whitespace-pre-wrap font-mono">{currentAnalysis.dexpiData}</pre>
                    </ScrollArea>
                </div>
            </TabsContent>
            <TabsContent value="dexpi-json" className="pt-6">
                <div className="dotted-bg-green">
                    <ScrollArea className="h-[600px] w-full rounded-md border bg-muted/50 p-4">
                        <pre className="text-sm whitespace-pre-wrap font-mono">{currentAnalysis.dexpiJsonData}</pre>
                    </ScrollArea>
                </div>
            </TabsContent>
            <TabsContent value="dxf" className="pt-6">
                <div className="dotted-bg-green">
                    <div className="flex flex-col items-center justify-center h-96">
                        <p className="text-muted-foreground mb-4">Click the button to download the CAD drawing.</p>
                        <Button 
                            variant="primary" 
                            size="lg"
                            onClick={() => handleConversion('dxf')} 
                            disabled={isConverting === 'dxf'}
                        >
                            {isConverting === 'dxf' ? (
                                <>
                                    <Loader2 className="mr-2 animate-spin" />
                                    Converting...
                                </>
                            ) : (
                                <>
                                    <Download className="mr-2" />
                                    Download DXF
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </TabsContent>
        </Tabs>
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

    