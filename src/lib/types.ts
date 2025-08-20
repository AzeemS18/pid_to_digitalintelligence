import type { ExtractPidDataOutput } from "@/ai/flows/extract-pid-data";

export interface PidComponent {
  component: string;
  tag: string;
  description: string;
}

export type AnalysisReport = ExtractPidDataOutput;
