/**
 * @fileOverview A service to generate a DXF file from drawing instructions.
 */

import type { DxfInstructionsOutput } from "@/lib/types";

// A simple DXF writer.
class DxfWriter {
    private content: string = '';
    private layers: Map<string, { color: number }> = new Map();

    constructor() {
        this.writeHeader();
    }

    private writePair(code: number, value: string | number) {
        this.content += `${code}\n${value}\n`;
    }

    addLayer(name: string, color: number) {
        if (!this.layers.has(name)) {
            this.layers.set(name, { color });
        }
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

        // Layer Table - written dynamically after collecting all layers
        this.writePair(0, 'ENDSEC');

        this.writePair(0, 'SECTION');
        this.writePair(2, 'ENTITIES');
    }
    
    private writeLayerTable() {
        let tableContent = '';
        tableContent += `${0}\nTABLE\n`;
        tableContent += `${2}\nLAYER\n`;
        tableContent += `${70}\n${this.layers.size}\n`;
        this.layers.forEach((props, name) => {
            tableContent += `${0}\nLAYER\n`;
            tableContent += `${2}\n${name}\n`; // Layer name
            tableContent += `${70}\n0\n`; // Flags
            tableContent += `${62}\n${props.color}\n`; // Color number
            tableContent += `${6}\nCONTINUOUS\n`; // Linetype
        });
        tableContent += `${0}\nENDTAB\n`;
        
        // Insert the layer table into the main content
        const tablesEndSec = '0\nENDSEC\n';
        const tablesSectionIndex = this.content.indexOf(tablesEndSec);
        this.content = this.content.slice(0, tablesSectionIndex) + tableContent + this.content.slice(tablesSectionIndex);
    }
    
    private writeEntityHeader(type: string, layer: string) {
        this.writePair(0, type);
        this.writePair(8, layer); // Layer name
    }

    addCircle(center: { x: number; y: number }, radius: number, layer: string) {
        this.writeEntityHeader('CIRCLE', layer);
        this.writePair(10, center.x); // Center X
        this.writePair(20, center.y); // Center Y
        this.writePair(30, 0);       // Center Z
        this.writePair(40, radius);  // Radius
    }

    addLine(start: { x: number; y: number }, end: { x: number; y: number }, layer: string) {
        this.writeEntityHeader('LINE', layer);
        this.writePair(10, start.x); // Start X
        this.writePair(20, start.y); // Start Y
        this.writePair(30, 0);       // Start Z
        this.writePair(11, end.x);   // End X
        this.writePair(21, end.y);   // End Y
        this.writePair(31, 0);       // End Z
    }

    addText(point: { x: number; y: number }, text: string, height: number, layer: string) {
        this.writeEntityHeader('TEXT', layer);
        this.writePair(10, point.x);   // Insertion X
        this.writePair(20, point.y);   // Insertion Y
        this.writePair(30, 0);         // Insertion Z
        this.writePair(40, height);    // Text height
        this.writePair(1, text);       // Text content
    }

    finalize(): string {
        this.writePair(0, 'ENDSEC');
        // Write the layer table before the final EOF
        this.writeLayerTable();
        this.writePair(0, 'EOF');
        return this.content;
    }
}


export function createDxfFile(data: DxfInstructionsOutput): string {
    const writer = new DxfWriter();

    // Define layers based on the instructions
    writer.addLayer('EQUIPMENT', 1); // Red
    writer.addLayer('PIPELINES', 5); // Blue
    writer.addLayer('INSTRUMENTS', 3); // Green
    writer.addLayer('ANNOTATIONS', 7); // White/Black

    data.instructions.forEach(instr => {
        switch (instr.type) {
            case 'CIRCLE':
                if (instr.center && instr.radius) {
                    writer.addCircle(instr.center, instr.radius, instr.layer);
                }
                break;
            case 'LINE':
                if (instr.start && instr.end) {
                    writer.addLine(instr.start, instr.end, instr.layer);
                }
                break;
            case 'TEXT':
                if (instr.insertionPoint && instr.text && instr.height) {
                    writer.addText(instr.insertionPoint, instr.text, instr.height, instr.layer);
                }
                break;
        }
    });

    return writer.finalize();
}
