/**
 * @fileOverview A service to generate a DXF file from drawing instructions.
 */

import type { DxfInstructionsOutput, DxfInstructionsInput, DrawingInstruction } from "@/lib/types";

// A simple, robust DXF writer.
class DxfWriter {
    private instructions: DrawingInstruction[] = [];
    private layers: Map<string, { color: number }> = new Map();

    constructor() {
        // Define standard layers and colors
        this.addLayer('EQUIPMENT', 1); // Red
        this.addLayer('PIPELINES', 5); // Blue
        this.addLayer('INSTRUMENTS', 3); // Green
        this.addLayer('ANNOTATIONS', 7); // White/Black
    }
    
    public addInstructions(instructions: DrawingInstruction[]) {
        this.instructions = instructions;
    }

    private addLayer(name: string, color: number) {
        if (!this.layers.has(name)) {
            this.layers.set(name, { color });
        }
    }
    
    private writePair(content: string[], code: number, value: string | number): void {
        content.push(`${code}\n${value}\n`);
    }

    public generate(): string {
        const content: string[] = [];

        // === HEADER SECTION ===
        this.writePair(content, 0, 'SECTION');
        this.writePair(content, 2, 'HEADER');
        this.writePair(content, 9, '$ACADVER');
        // Use AC1032 for AutoCAD 2018/2019/2020...2026
        this.writePair(content, 1, 'AC1032'); 
        this.writePair(content, 9, '$HANDSEED');
        this.writePair(content, 5, 'FFFF');
        this.writePair(content, 0, 'ENDSEC');
        
        // === CLASSES SECTION (empty but required) ===
        this.writePair(content, 0, 'SECTION');
        this.writePair(content, 2, 'CLASSES');
        this.writePair(content, 0, 'ENDSEC');


        // === TABLES SECTION ===
        this.writePair(content, 0, 'SECTION');
        this.writePair(content, 2, 'TABLES');
        
        // LTYPE Table
        this.writePair(content, 0, 'TABLE');
        this.writePair(content, 2, 'LTYPE');
        this.writePair(content, 5, '5');
        this.writePair(content, 330, '0');
        this.writePair(content, 100, 'AcDbSymbolTable');
        this.writePair(content, 70, 1);
        this.writePair(content, 0, 'LTYPE');
        this.writePair(content, 5, '1F');
        this.writePair(content, 330, '5');
        this.writePair(content, 100, 'AcDbSymbolTableRecord');
        this.writePair(content, 100, 'AcDbLinetypeTableRecord');
        this.writePair(content, 2, 'CONTINUOUS');
        this.writePair(content, 70, 64);
        this.writePair(content, 3, 'Solid line');
        this.writePair(content, 72, 65);
        this.writePair(content, 73, 0);
        this.writePair(content, 40, 0.0);
        this.writePair(content, 0, 'ENDTAB');

        // LAYER Table
        this.writePair(content, 0, 'TABLE');
        this.writePair(content, 2, 'LAYER');
        this.writePair(content, 5, '2');
        this.writePair(content, 330, '0');
        this.writePair(content, 100, 'AcDbSymbolTable');
        this.writePair(content, 70, this.layers.size + 1); // +1 for default layer 0
        // Default Layer 0 - CRITICAL for compatibility
        this.writePair(content, 0, 'LAYER');
        this.writePair(content, 5, '10');
        this.writePair(content, 330, '2');
        this.writePair(content, 100, 'AcDbSymbolTableRecord');
        this.writePair(content, 100, 'AcDbLayerTableRecord');
        this.writePair(content, 2, '0');
        this.writePair(content, 70, 0);
        this.writePair(content, 62, 7); // white
        this.writePair(content, 6, 'CONTINUOUS');
        // Custom Layers
        let layerHandle = 20;
        this.layers.forEach((props, name) => {
            this.writePair(content, 0, 'LAYER');
            this.writePair(content, 5, (layerHandle++).toString(16).toUpperCase());
            this.writePair(content, 330, '2');
            this.writePair(content, 100, 'AcDbSymbolTableRecord');
            this.writePair(content, 100, 'AcDbLayerTableRecord');
            this.writePair(content, 2, name);
            this.writePair(content, 70, 0);
            this.writePair(content, 62, props.color);
            this.writePair(content, 6, 'CONTINUOUS');
        });
        this.writePair(content, 0, 'ENDTAB');

        this.writePair(content, 0, 'ENDSEC');

        // === BLOCKS SECTION (empty but required) ===
        this.writePair(content, 0, 'SECTION');
        this.writePair(content, 2, 'BLOCKS');
        this.writePair(content, 0, 'ENDSEC');

        // === ENTITIES SECTION ===
        this.writePair(content, 0, 'SECTION');
        this.writePair(content, 2, 'ENTITIES');
        
        this.instructions.forEach(instr => {
            this.writePair(content, 0, instr.type);
            this.writePair(content, 100, 'AcDbEntity');
            this.writePair(content, 8, instr.layer); // Layer name
            this.writePair(content, 100, `AcDb${instr.type.charAt(0) + instr.type.slice(1).toLowerCase()}`);


            switch (instr.type) {
                case 'CIRCLE':
                    if (instr.center && instr.radius) {
                        this.writePair(content, 10, instr.center.x);
                        this.writePair(content, 20, instr.center.y);
                        this.writePair(content, 30, 0);
                        this.writePair(content, 40, instr.radius);
                    }
                    break;
                case 'LINE':
                    if (instr.start && instr.end) {
                        this.writePair(content, 10, instr.start.x);
                        this.writePair(content, 20, instr.start.y);
                        this.writePair(content, 30, 0);
                        this.writePair(content, 11, instr.end.x);
                        this.writePair(content, 21, instr.end.y);
                        this.writePair(content, 31, 0);
                    }
                    break;
                case 'TEXT':
                    if (instr.insertionPoint && instr.text && instr.height) {
                        this.writePair(content, 10, instr.insertionPoint.x);
                        this.writePair(content, 20, instr.insertionPoint.y);
                        this.writePair(content, 30, 0);
                        this.writePair(content, 40, instr.height);
                        this.writePair(content, 1, instr.text);
                    }
                    break;
            }
        });

        this.writePair(content, 0, 'ENDSEC');

        // === OBJECTS SECTION (empty but required) ===
        this.writePair(content, 0, 'SECTION');
        this.writePair(content, 2, 'OBJECTS');
        this.writePair(content, 0, 'ENDSEC');
        
        // === EOF ===
        this.writePair(content, 0, 'EOF');

        return content.join('');
    }
}


/**
 * Deterministically generates drawing instructions from P&ID data.
 * This replaces the unreliable AI-based instruction generation.
 */
export function generateDxfInstructions(input: DxfInstructionsInput): DxfInstructionsOutput {
    const { components, dexpiData } = input;
    const instructions: DxfInstructionsOutput['instructions'] = [];

    const componentMap = new Map(components.map(c => [c.tag, c]));

    // 1. Process components into shapes and text
    for (const component of components) {
        const { bounds, tag, name } = component;
        const centerX = bounds.x + bounds.width / 2;
        const centerY = -(bounds.y + bounds.height / 2); // Invert Y-axis for CAD coordinate system
        const radius = (bounds.width + bounds.height) / 4;

        let layer: 'EQUIPMENT' | 'INSTRUMENTS' = 'EQUIPMENT';
        if (name.toLowerCase().includes('transmitter') || name.toLowerCase().includes('sensor') || name.toLowerCase().includes('gauge') || name.toLowerCase().includes('controller')) {
            layer = 'INSTRUMENTS';
        }

        // Add the main component shape
        instructions.push({
            type: 'CIRCLE',
            layer: layer,
            center: { x: centerX, y: centerY },
            radius: Math.max(5, radius), // Ensure a minimum radius
        });

        // Add the component tag as text
        instructions.push({
            type: 'TEXT',
            layer: 'ANNOTATIONS',
            insertionPoint: { x: centerX, y: centerY - Math.max(5, radius) - 5 }, // Position below the circle
            text: tag,
            height: 5,
        });
    }

    // 2. Process connections from DEXPI data
    // This is a simplified parser. A more robust solution would use an XML parsing library.
    const connectionRegex = /<Connection Source="([^"]+)" Target="([^"]+)"/g;
    let match;
    while ((match = connectionRegex.exec(dexpiData)) !== null) {
        
        const sourceId = match[1];
        const targetId = match[2];

        // Handle tags that might be prefixed (e.g., "PID:P-101") or not (e.g., "P-101")
        const sourceTag = sourceId.includes(':') ? sourceId.split(':')[1] : sourceId;
        const targetTag = targetId.includes(':') ? targetId.split(':')[1] : targetId;
        
        const sourceComponent = componentMap.get(sourceTag);
        const targetComponent = componentMap.get(targetTag);

        if (sourceComponent && targetComponent) {
            const sourceCenter = {
                x: sourceComponent.bounds.x + sourceComponent.bounds.width / 2,
                y: -(sourceComponent.bounds.y + sourceComponent.bounds.height / 2),
            };
            const targetCenter = {
                x: targetComponent.bounds.x + targetComponent.bounds.width / 2,
                y: -(targetComponent.bounds.y + targetComponent.bounds.height / 2),
            };

            instructions.push({
                type: 'LINE',
                layer: 'PIPELINES',
                start: sourceCenter,
                end: targetCenter,
            });
        }
    }

    return { instructions };
}


export function createDxfFile(data: DxfInstructionsOutput): string {
    const writer = new DxfWriter();
    writer.addInstructions(data.instructions);
    return writer.generate();
}
