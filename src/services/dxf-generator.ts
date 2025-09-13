
import type { Component, Annotation } from '@/ai/flows/extract-pid-data';

// Basic type for a connection, mirroring what we have in the analysis output.
interface Connection {
  sourceTag: string;
  targetTag: string;
}

interface PidData {
  components: Component[];
  connections: Connection[];
  annotations: Annotation[];
}

// A simplified set of drawing instructions for our basic DXF.
type DxfInstruction =
  | { type: 'CIRCLE'; center: { x: number; y: number }; radius: number }
  | { type: 'LINE'; start: { x: number; y: number }; end: { x: number; y: number } }
  | { type: 'TEXT'; point: { x: number; y: number }; height: number, text: string };


/**
 * Generates a series of simple drawing instructions from P&ID component and connection data.
 * This version uses a more intelligent text placement strategy and adds flow direction arrows.
 * @param pidData - The components and connections to be drawn.
 * @returns An array of DxfInstruction objects.
 */
function generateDxfInstructions(pidData: PidData): DxfInstruction[] {
    const instructions: DxfInstruction[] = [];
    const componentMap = new Map(pidData.components.map(c => [c.tag, c]));
    const occupiedBounds: {x: number, y: number, width: number, height: number}[] = [];

    // Helper to check for overlaps
    const isOccupied = (x: number, y: number, width: number, height: number) => {
        for (const bound of occupiedBounds) {
            if (x < bound.x + bound.width && x + width > bound.x &&
                y < bound.y + bound.height && y + height > bound.y) {
                return true;
            }
        }
        return false;
    };

    // First, map out all component symbol locations
    for (const component of pidData.components) {
        const { x, y, width, height } = component.bounds;
        const centerX = x + width / 2;
        const centerY = -(y + height / 2); // Invert Y for CAD coordinate system
        const radius = Math.max(width, height) / 4;
        const symbolRadius = Math.max(5, radius);

        instructions.push({ type: 'CIRCLE', center: { x: centerX, y: centerY }, radius: symbolRadius });
        
        const symbolBounds = {
            x: centerX - symbolRadius,
            y: centerY - symbolRadius,
            width: symbolRadius * 2,
            height: symbolRadius * 2
        }
        occupiedBounds.push(symbolBounds);
    }
    
    // Now, intelligently place text for each component
    for (const component of pidData.components) {
        const { x, y, width, height } = component.bounds;
        const centerX = x + width / 2;
        const centerY = -(y + height / 2);
        const radius = Math.max(width, height) / 4;
        const symbolRadius = Math.max(5, radius);
        const textHeight = 5;
        const textWidth = component.tag.length * textHeight * 0.6; // Estimate text width

        // Define potential positions around the component (e.g., bottom, top, right, left)
        const positions = [
            { x: centerX - textWidth/2, y: centerY - symbolRadius - textHeight, name: 'bottom' }, // Bottom
            { x: centerX - textWidth/2, y: centerY + symbolRadius + textHeight, name: 'top' },    // Top
            { x: centerX + symbolRadius, y: centerY, name: 'right' },  // Right
            { x: centerX - symbolRadius - textWidth, y: centerY, name: 'left' },   // Left
        ];

        let bestPosition = positions[0]; // Default to bottom
        for (const pos of positions) {
            if (!isOccupied(pos.x, pos.y - textHeight, textWidth, textHeight)) {
                bestPosition = pos;
                break;
            }
        }

        instructions.push({ type: 'TEXT', point: { x: bestPosition.x, y: bestPosition.y }, height: textHeight, text: component.tag });
        occupiedBounds.push({ x: bestPosition.x, y: bestPosition.y - textHeight, width: textWidth, height: textHeight });
    }


    // Generate instructions for connections (lines) and flow arrows
    for (const connection of pidData.connections) {
        const sourceComp = componentMap.get(connection.sourceTag);
        const targetComp = componentMap.get(connection.targetTag);

        if (sourceComp && targetComp) {
            const p1 = {
                x: sourceComp.bounds.x + sourceComp.bounds.width / 2,
                y: -(sourceComp.bounds.y + sourceComp.bounds.height / 2),
            };
            const p2 = {
                x: targetComp.bounds.x + targetComp.bounds.width / 2,
                y: -(targetComp.bounds.y + targetComp.bounds.height / 2),
            };
            instructions.push({ type: 'LINE', start: p1, end: p2 });

            // Add flow direction arrow at the midpoint of the line
            const midPoint = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
            const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
            const arrowLength = 8;
            const arrowAngle = Math.PI / 6; // 30 degrees

            // Arrowhead line 1
            const arrowP1 = {
                x: midPoint.x - arrowLength * Math.cos(angle - arrowAngle),
                y: midPoint.y - arrowLength * Math.sin(angle - arrowAngle)
            };
            instructions.push({ type: 'LINE', start: midPoint, end: arrowP1 });

            // Arrowhead line 2
            const arrowP2 = {
                x: midPoint.x - arrowLength * Math.cos(angle + arrowAngle),
                y: midPoint.y - arrowLength * Math.sin(angle + arrowAngle)
            };
            instructions.push({ type: 'LINE', start: midPoint, end: arrowP2 });

        } else {
             // This warning helps debug if the AI analysis fails to create a valid connection
             console.warn(`Skipping connection with missing component: ${connection.sourceTag} -> ${connection.targetTag}`);
        }
    }
    
    // Explicitly do not process general annotations for the DXF file to keep it clean.

    return instructions;
}


/**
 * A simple class to write a very basic DXF file string.
 */
class DxfWriter {
  private content: string[] = [];

  constructor() {
    this.writeHeader();
    this.writeTables();
  }

  private write(groupCode: number, value: string | number): void {
    this.content.push(`${groupCode}\n${value}\n`);
  }

  private writeHeader(): void {
    this.write(0, 'SECTION');
    this.write(2, 'HEADER');
    this.write(9, '$ACADVER');
    this.write(1, 'AC1009'); // AutoCAD R12
    this.write(0, 'ENDSEC');
  }

  private writeTables(): void {
    this.write(0, 'SECTION');
    this.write(2, 'TABLES');
    // Layer table
    this.write(0, 'TABLE');
    this.write(2, 'LAYER');
    this.write(70, 1);
    // Layer 0 (default)
    this.write(0, 'LAYER');
    this.write(2, '0');
    this.write(70, 0); // Flags
    this.write(62, 7); // Color (7 = white/black)
    this.write(6, 'CONTINUOUS');
    this.write(0, 'ENDTAB');
    this.write(0, 'ENDSEC');
  }

  public startEntities(): void {
    this.write(0, 'SECTION');
    this.write(2, 'ENTITIES');
  }

  public addCircle(center: { x: number, y: number }, radius: number): void {
    this.write(0, 'CIRCLE');
    this.write(8, '0'); // Layer
    this.write(10, center.x);
    this.write(20, center.y);
    this.write(40, radius);
  }

  public addLine(start: { x: number, y: number }, end: { x: number, y: number }): void {
    this.write(0, 'LINE');
    this.write(8, '0'); // Layer
    this.write(10, start.x);
    this.write(20, start.y);
    this.write(11, end.x);
    this.write(21, end.y);
  }

  public addText(point: { x: number, y: number }, height: number, text: string): void {
    this.write(0, 'TEXT');
    this.write(8, '0'); // Layer
    this.write(10, point.x);
    this.write(20, point.y);
    this.write(40, Math.max(5, height)); // Text height, with a minimum size
    this.write(1, text);
  }

  public endEntities(): void {
    this.write(0, 'ENDSEC');
  }
  
  public finish(): string {
    this.write(0, 'EOF');
    return this.content.join('');
  }
}

/**
 * Creates a basic DXF file content from P&ID data.
 * @param pidData The components and connections data.
 * @returns A string containing the full DXF file content.
 */
export function createDxfFile(pidData: PidData): string {
    const instructions = generateDxfInstructions(pidData);
    const writer = new DxfWriter();

    writer.startEntities();

    for (const instruction of instructions) {
        switch (instruction.type) {
            case 'CIRCLE':
                writer.addCircle(instruction.center, instruction.radius);
                break;
            case 'LINE':
                writer.addLine(instruction.start, instruction.end);
                break;
            case 'TEXT':
                writer.addText(instruction.point, instruction.height, instruction.text);
                break;
        }
    }

    writer.endEntities();

    return writer.finish();
}
