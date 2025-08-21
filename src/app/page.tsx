import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, UploadCloud, Wand2, MessageSquare, Pencil, FileDown, Briefcase, Users, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

const features = [
  {
    icon: <UploadCloud className="h-8 w-8 text-primary" />,
    title: 'Analyze Existing Diagrams',
    description: 'Upload your P&ID in any image format. Our AI extracts components, analyzes process logic, and identifies potential issues based on engineering standards.',
  },
  {
    icon: <Wand2 className="h-8 w-8 text-primary" />,
    title: 'Generate New Diagrams',
    description: 'Describe a process in plain text, and our AI will generate a complete, standards-compliant P&ID diagram from scratch, fully analyzed and ready to use.',
  },
  {
    icon: <Pencil className="h-8 w-8 text-primary" />,
    title: 'Interactive Diagram Editing',
    description: 'Modify any diagram using natural language commands. Add components, create bypass lines, or change sensor types, and see the diagram update instantly.',
  },
  {
    icon: <MessageSquare className="h-8 w-8 text-primary" />,
    title: 'Maintenance Chatbot',
    description: 'Every analysis includes an AI chatbot with full context of your diagram. Ask for troubleshooting steps, maintenance schedules, or component details.',
  },
    {
    icon: <FileDown className="h-8 w-8 text-primary" />,
    title: 'Comprehensive Data Export',
    description: 'Download full analysis reports as PDF, component lists as CSV, and raw diagram data in both DEXPI XML and JSON formats for seamless integration.',
    },
];

const useCases = [
    {
      icon: <Briefcase className="h-8 w-8 text-primary" />,
      title: 'For Process Engineers',
      description: 'Rapidly digitize legacy diagrams, validate new designs against standards, and accelerate your workflow. Reduce manual drafting time by over 80%.',
    },
    {
      icon: <Users className="h-8 w-8 text-primary" />,
      title: 'For Maintenance Teams',
      description: 'Instantly access troubleshooting guides and component information via the chatbot, reducing equipment downtime and improving first-time fix rates.',
    },
    {
      icon: <ShieldCheck className="h-8 w-8 text-primary" />,
      title: 'For Safety & Compliance',
      description: 'Automatically screen diagrams for common safety issues and standards deviations. Streamline HAZOP studies and ensure regulatory compliance.',
    },
  ];

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      <main className="flex-1">
        <section className="w-full py-20 md:py-32 lg:py-40 bg-secondary/50">
          <div className="container px-4 md:px-6">
            <div className="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px]">
              <div className="flex flex-col justify-center space-y-4">
                <div className="space-y-2">
                  <h1 className="text-4xl font-bold tracking-tighter sm:text-5xl xl:text-6xl/none">
                    Intelligent P&ID Analysis and Generation
                  </h1>
                  <p className="max-w-[600px] text-muted-foreground md:text-xl">
                    Leverage the power of AI to decode, create, and troubleshoot your Piping and Instrumentation Diagrams instantly. From analysis to interactive chat, streamline your entire workflow.
                  </p>
                </div>
                <div className="flex flex-col gap-2 min-[400px]:flex-row">
                  <Button asChild size="lg">
                    <Link href="/tool">
                      Get Started <ArrowRight className="ml-2" />
                    </Link>
                  </Button>
                </div>
              </div>
              <img
                src="https://images.unsplash.com/photo-1513257805917-a0da1146eb15?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHwxMHx8cGlwZXN8ZW58MHx8fHwxNzU1NzUyMTIxfDA&ixlib=rb-4.1.0&q=80&w=1080"
                width="600"
                height="400"
                alt="Hero"
                data-ai-hint="industrial pipes"
                className="mx-auto aspect-video overflow-hidden rounded-xl object-cover sm:w-full lg:order-last lg:aspect-square"
              />
            </div>
          </div>
        </section>

        <section id="features" className="w-full py-20 md:py-32">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-secondary px-3 py-1 text-sm">Key Features</div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl">Your Engineering Co-Pilot</h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  From initial design to ongoing maintenance, our tool provides AI-powered assistance at every step of the P&ID lifecycle.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl items-start gap-8 sm:grid-cols-2 md:gap-12 lg:max-w-none lg:grid-cols-3 pt-12">
              {features.map((feature, index) => (
                <Card key={index} className="flex flex-col">
                  <CardHeader className="flex flex-row items-center gap-4">
                    {feature.icon}
                    <CardTitle>{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <p className="text-muted-foreground">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="use-cases" className="w-full py-20 md:py-32 bg-secondary/50">
          <div className="container px-4 md:px-6">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <div className="inline-block rounded-lg bg-background px-3 py-1 text-sm">Use Cases & Benefits</div>
                <h2 className="text-3xl font-bold tracking-tighter sm:text-5xl">Built for the Modern Engineer</h2>
                <p className="max-w-[900px] text-muted-foreground md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed">
                  Our platform saves time, reduces errors, and enhances safety across your entire organization.
                </p>
              </div>
            </div>
            <div className="mx-auto grid max-w-5xl items-stretch gap-8 sm:grid-cols-2 md:gap-12 lg:max-w-none lg:grid-cols-3 pt-12">
              {useCases.map((useCase, index) => (
                <Card key={index} className="flex flex-col">
                  <CardHeader className="flex flex-row items-center gap-4">
                    {useCase.icon}
                    <CardTitle>{useCase.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1">
                    <p className="text-muted-foreground">{useCase.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

      </main>

      <footer className="flex flex-col gap-2 sm:flex-row py-6 w-full shrink-0 items-center px-4 md:px-6 border-t">
        <p className="text-xs text-muted-foreground">&copy; {new Date().getFullYear()} P&ID Decoder. All rights reserved.</p>
        <nav className="sm:ml-auto flex gap-4 sm:gap-6">
          <Link href="#features" className="text-xs hover:underline underline-offset-4">
            Features
          </Link>
          <Link href="#use-cases" className="text-xs hover:underline underline-offset-4">
            Use Cases
          </Link>
        </nav>
      </footer>
    </div>
  );
}
