/**
 * @fileOverview A service to generate a DXF file from drawing instructions.
 */

import type { DxfInstructionsOutput } from "@/ai/flows/generate-dxf-instructions";

// A simple DXF writer.
class DxfWriter {
    private content: string = '';

    constructor() {
        this.writeHeader();
    }

    private writePair(code: number, value: string | number) {
        this.content += `${code}\n${value}\n`;
    }

    private writeHeader() {
        this.writePair(0, 'SECTION');
        this.writePair(2, 'HEADER');
        this.writePair(9, '$ACADVER');
        this.writePair(1, 'AC1009');
        this.writePair(0, 'ENDSEC');

        this.writePair(0, 'SECTION');
        this.writePair(2, 'TABLES');
        this.writePair(0, 'TABLE');
        this.writePair(2, 'LTYPE');
        this.writePair(70, 1);
        this.writePair(0, 'LTYPE');
        this.writePair(2, 'CONTINUOUS');
        this.writePair(70, 64);
        this.writePair(3, 'Solid line');
        this.writePair(72, 65);
        this.writePair(73, 0);
        this.writePair(40, 0.0);
        this.writePair(0, 'ENDTAB');
        this.writePair(0, 'ENDSEC');

        this.writePair(0, 'SECTION');
        this.writePair(2, 'ENTITIES');
    }

    addCircle(center: { x: number; y: number }, radius: number) {
        this.writePair(0, 'CIRCLE');
        this.writePair(10, center.x); // Center X
        this.writePair(20, center.y); // Center Y
        this.writePair(30, 0);       // Center Z
        this.writePair(40, radius);  // Radius
    }

    addLine(start: { x: number; y: number }, end: { x: number; y: number }) {
        this.writePair(0, 'LINE');
        this.writePair(10, start.x); // Start X
        this.writePair(20, start.y); // Start Y
        this.writePair(30, 0);       // Start Z
        this.writePair(11, end.x);   // End X
        this.writePair(21, end.y);   // End Y
        this.writePair(31, 0);       // End Z
    }

    addText(point: { x: number; y: number }, text: string, height: number) {
        this.writePair(0, 'TEXT');
        this.writePair(10, point.x);   // Insertion X
        this.writePair(20, point.y);   // Insertion Y
        this.writePair(30, 0);         // Insertion Z
        this.writePair(40, height);    // Text height
        this.writePair(1, text);       // Text content
    }

    finalize(): string {
        this.writePair(0, 'ENDSEC');
        this.writePair(0, 'EOF');
        return this.content;
    }
}


export function createDxfFile(data: DxfInstructionsOutput): string {
    const writer = new DxfWriter();

    data.instructions.forEach(instr => {
        switch (instr.type) {
            case 'CIRCLE':
                if (instr.center && instr.radius) {
                    writer.addCircle(instr.center, instr.radius);
                }
                break;
            case 'LINE':
                if (instr.start && instr.end) {
                    writer.addLine(instr.start, instr.end);
                }
                break;
            case 'TEXT':
                if (instr.insertionPoint && instr.text && instr.height) {
                    writer.addText(instr.insertionPoint, instr.text, instr.height);
                }
                break;
        }
    });

    return writer.finalize();
}
