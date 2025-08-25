'use server';
import { config } from 'dotenv';
config();

import '@/ai/flows/generate-pid-diagram.ts';
import '@/ai/flows/extract-pid-data.ts';
import '@/ai/flows/troubleshoot-pid.ts';
import '@/ai/flows/edit-pid-diagram.ts';
import '@/ai/flows/highlight-components.ts';
import '@/ai/flows/simulate-pid.ts';
import '@/ai/flows/convert-dexpi.ts';
import '@/ai/flows/generate-dxf-instructions.ts';
