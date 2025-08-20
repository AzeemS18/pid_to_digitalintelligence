'use client';

import { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import type { PidComponent } from '@/lib/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ComponentTableProps {
  data: string;
}

export default function ComponentTable({ data }: ComponentTableProps) {
  const [parsedData, setParsedData] = useState<PidComponent[]>([]);
  const [isJson, setIsJson] = useState(false);

  useEffect(() => {
    try {
      const jsonData = JSON.parse(data);
      if (Array.isArray(jsonData)) {
        setParsedData(jsonData);
        setIsJson(true);
      } else {
        setIsJson(false);
      }
    } catch (error) {
      setIsJson(false);
    }
  }, [data]);

  const downloadJson = () => {
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(parsedData, null, 2)
    )}`;
    const link = document.createElement('a');
    link.href = jsonString;
    link.download = 'pid_components.json';
    link.click();
  };

  const downloadCsv = () => {
    const headers = 'Component,Tag,Description';
    const rows = parsedData.map(
      (item) => `"${item.component}","${item.tag}","${item.description}"`
    );
    const csvString = `${headers}\n${rows.join('\n')}`;
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', 'pid_components.csv');
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>Extracted Components</CardTitle>
      </CardHeader>
      <CardContent>
        {isJson && parsedData.length > 0 ? (
          <ScrollArea className="h-72 w-full rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Component</TableHead>
                  <TableHead>Tag</TableHead>
                  <TableHead>Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {parsedData.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{item.component}</TableCell>
                    <TableCell>{item.tag}</TableCell>
                    <TableCell>{item.description}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        ) : (
          <ScrollArea className="h-72 w-full rounded-md border p-4 bg-muted/50">
             <pre className="text-sm whitespace-pre-wrap font-mono">{data}</pre>
          </ScrollArea>
        )}
      </CardContent>
      {isJson && parsedData.length > 0 && (
        <CardFooter className="justify-end space-x-2">
          <Button variant="outline" onClick={downloadCsv}>
            <Download className="mr-2 h-4 w-4" />
            CSV
          </Button>
          <Button variant="outline" onClick={downloadJson}>
            <Download className="mr-2 h-4 w-4" />
            JSON
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
