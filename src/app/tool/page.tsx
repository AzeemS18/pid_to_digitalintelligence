import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import PidDecoder from '@/components/pid-decoder';
import PidGenerator from '@/components/pid-generator';
import { Card, CardContent } from '@/components/ui/card';

export default function ToolPage() {
  return (
    <div className="container mx-auto p-4 sm:p-6 md:p-8">
        <header className="mb-8 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-foreground">
            P&ID Decoder Tool
          </h1>
          <p className="mt-2 text-lg text-muted-foreground">
            Leverage AI to analyze, generate, and edit P&ID data and diagrams.
          </p>
        </header>

        <Tabs defaultValue="decoder" className="w-full">
          <TabsList className="grid w-full grid-cols-2 max-w-lg mx-auto">
            <TabsTrigger value="decoder">Analyze Existing Diagram</TabsTrigger>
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
    </div>
  );
}
