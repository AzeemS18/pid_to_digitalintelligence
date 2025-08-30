/**
 * @fileOverview Service for generating AutoCAD-compatible DXF files from P&ID data.
 * This service implements a code-based approach to ensure reliability and standards compliance.
 */
import type { Component } from '@/ai/flows/extract-pid-data';
import type { DxfInstructionsInput, DrawingInstruction } from '@/lib/types';

// #################################################################
// ##
// ## STEP 1: Generate Drawing Instructions
// ##
// #################################################################

/**
 * Generates a list of drawing instructions (circles, lines, text) from component and connection data.
 * This function normalizes coordinates and prepares the data for the DxfWriter.
 * @param {DxfInstructionsInput} input - The components and DEXPI data.
 * @returns {DrawingInstruction[]} A list of instructions for drawing the DXF.
 */
function generateDxfInstructions({ components, dexpiData }: DxfInstructionsInput): DrawingInstruction[] {
    const instructions: DrawingInstruction[] = [];
    const componentMap = new Map(components.map(c => [c.tag, c]));

    // Invert Y-coordinate for all components to match CAD standards (origin at bottom-left)
    const invertY = (y: number) => -y;

    // Create instructions for components (circles and text)
    for (const component of components) {
        const centerX = component.bounds.x + component.bounds.width / 2;
        const centerY = component.bounds.y + component.bounds.height / 2;
        const radius = Math.max(component.bounds.width, component.bounds.height) / 2;

        // Instruction for the component symbol (CIRCLE)
        instructions.push({
            type: 'CIRCLE',
            layer: 'EQUIPMENT',
            center: { x: centerX, y: invertY(centerY) },
            radius: Math.max(radius, 1), // Ensure a minimum radius
        });

        // Instruction for the component tag (TEXT)
        instructions.push({
            type: 'TEXT',
            layer: 'ANNOTATIONS',
            insertionPoint: { x: centerX, y: invertY(centerY + radius + 5) }, // Place text above circle
            text: component.tag,
            height: Math.max(radius / 2, 5),
        });
    }

    // Create instructions for connections (lines)
    // Basic XML parsing to find connections in DEXPI data
    const connections = dexpiData.matchAll(/<Connection Source="([^"]+)" Target="([^"]+)"/g);
    for (const match of connections) {
        const sourceTag = match[1].includes(':') ? match[1].split(':')[1] : match[1];
        const targetTag = match[2].includes(':') ? match[2].split(':')[1] : match[2];
        
        const sourceComponent = componentMap.get(sourceTag);
        const targetComponent = componentMap.get(targetTag);

        if (sourceComponent && targetComponent) {
            const startX = sourceComponent.bounds.x + sourceComponent.bounds.width / 2;
            const startY = sourceComponent.bounds.y + sourceComponent.bounds.height / 2;
            const endX = targetComponent.bounds.x + targetComponent.bounds.width / 2;
            const endY = targetComponent.bounds.y + targetComponent.bounds.height / 2;

            instructions.push({
                type: 'LINE',
                layer: 'PIPELINES',
                start: { x: startX, y: invertY(startY) },
                end: { x: endX, y: invertY(endY) },
            });
        }
    }

    return instructions;
}


// #################################################################
// ##
// ## STEP 2: DXF Writer Class
// ##
// #################################################################

class DxfWriter {
    private content: string = '';
    private instructions: DrawingInstruction[] = [];
    private layers = new Set<string>();

    constructor(instructions: DrawingInstruction[]) {
        this.instructions = instructions;
        // Collect all unique layers from instructions
        this.instructions.forEach(inst => this.layers.add(inst.layer));
    }

    private writePair(code: number, value: any): void {
        this.content += `${code}\n${value}\n`;
    }

    private writeHeader(): void {
        this.writePair(0, 'SECTION');
        this.writePair(2, 'HEADER');
        this.writePair(9, '$ACADVER');
        this.writePair(1, 'AC1027'); // AutoCAD 2013
        this.writePair(9, '$INSUNITS');
        this.writePair(70, 1); // Inches
        this.writePair(0, 'ENDSEC');
    }

    private writeClasses(): void {
        this.writePair(0, 'SECTION');
        this.writePair(2, 'CLASSES');
        this.writePair(0, 'ENDSEC');
    }

    private writeTables(): void {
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

        this.writePair(0, 'TABLE');
        this.writePair(2, 'LAYER');
        this.writePair(70, this.layers.size + 1); // +1 for the default '0' layer

        // Default '0' layer
        this.writePair(0, 'LAYER');
        this.writePair(2, '0');
        this.writePair(70, 0);
        this.writePair(62, 7); // Color white

        // Custom layers
        this.layers.forEach((layerName, index) => {
            this.writePair(0, 'LAYER');
            this.writePair(2, layerName);
            this.writePair(70, 0);
            this.writePair(62, index + 1); // Assign colors 1, 2, 3...
        });

        this.writePair(0, 'ENDTAB');
        this.writePair(0, 'ENDSEC');
    }

    private writeBlocks(): void {
        this.writePair(0, 'SECTION');
        this.writePair(2, 'BLOCKS');
        this.writePair(0, 'ENDSEC');
    }

    private writeEntities(): void {
        this.writePair(0, 'SECTION');
        this.writePair(2, 'ENTITIES');

        for (const inst of this.instructions) {
            this.writePair(0, inst.type);
            this.writePair(8, inst.layer); // Layer name

            switch (inst.type) {
                case 'CIRCLE':
                    if (inst.center) {
                        this.writePair(10, inst.center.x.toFixed(4));
                        this.writePair(20, inst.center.y.toFixed(4));
                        this.writePair(30, 0.0);
                    }
                    this.writePair(40, (inst.radius ?? 10).toFixed(4));
                    break;
                case 'LINE':
                    if (inst.start && inst.end) {
                        this.writePair(10, inst.start.x.toFixed(4));
                        this.writePair(20, inst.start.y.toFixed(4));
                        this.writePair(30, 0.0);
                        this.writePair(11, inst.end.x.toFixed(4));
                        this.writePair(21, inst.end.y.toFixed(4));
                        this.writePair(31, 0.0);
                    }
                    break;
                case 'TEXT':
                    if (inst.insertionPoint) {
                        this.writePair(10, inst.insertionPoint.x.toFixed(4));
                        this.writePair(20, inst.insertionPoint.y.toFixed(4));
                        this.writePair(30, 0.0);
                    }
                    this.writePair(40, (inst.height ?? 5).toFixed(4));
                    this.writePair(1, inst.text ?? '');
                    break;
            }
        }
        this.writePair(0, 'ENDSEC');
    }

    private writeObjects(): void {
        this.writePair(0, 'SECTION');
        this.writePair(2, 'OBJECTS');
        this.writePair(0, 'ENDSEC');
    }

    private writeEof(): void {
        this.writePair(0, 'EOF');
    }

    /**
     * Generates the entire DXF file content in the correct order.
     * @returns {string} The complete DXF file content.
     */
    public generate(): string {
        this.writeHeader();
        this.writeClasses();
        this.writeTables();
        this.writeBlocks();
        this.writeEntities();
        this.writeObjects();
        this.writeEof();
        return this.content;
    }
}

// #################################################################
// ##
// ## STEP 3: Public API Function
// ##
// #################################################################

/**
 * Creates a complete DXF file as a string.
 * This is the main entry point for the service.
 * @param {DxfInstructionsInput} input - The component and connection data.
 * @returns {Promise<string>} A promise that resolves with the DXF file content.
 */
export async function createDxfFile(input: DxfInstructionsInput): Promise<string> {
    const instructions = generateDxfInstructions(input);
    const writer = new DxfWriter(instructions);
    return writer.generate();
}
