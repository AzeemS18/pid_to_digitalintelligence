import { CircuitBoard } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PidDecoder from '@/components/pid-decoder';
import PidGenerator from '@/components/pid-generator';
import { Card, CardContent } from '@/components/ui/card';

export default function Home() {
  return (
    <main className="flex min-h-screen w-full flex-col items-center bg-background p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-4xl">
        <header className="mb-8 text-center">
          <div className="inline-flex items-center justify-center rounded-lg bg-primary p-3 mb-4">
            <CircuitBoard className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground">
            P&ID Decoder
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            Leverage AI to analyze, generate, and edit P&ID data and diagrams.
          </p>
        </header>

        <Tabs defaultValue="decoder" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="decoder">Analyze & Edit Diagram</TabsTrigger>
            <TabsTrigger value="generator">Generate New Diagram</TabsTrigger>
          </TabsList>
          <TabsContent value="decoder">
            <Card>
              <CardContent className="p-6">
                <PidDecoder />
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="generator">
            <Card>
              <CardContent className="p-6">
                <PidGenerator />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <footer className="mt-8 text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} P&ID Decoder. All rights reserved.</p>
        </footer>
      </div>
    </main>
  );
}
