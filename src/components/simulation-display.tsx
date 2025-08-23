'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import type { SimulatePidOutput } from '@/ai/flows/simulate-pid';

interface SimulationDisplayProps {
  imageUrl: string;
  simulationData: SimulatePidOutput;
}

export default function SimulationDisplay({ imageUrl, simulationData }: SimulationDisplayProps) {

  return (
    <div className="relative w-full aspect-video">
      <Image src={imageUrl} alt="P&ID Simulation" layout="fill" objectFit="contain" />
      <svg className="absolute top-0 left-0 w-full h-full">
        {simulationData.dataPoints.map((point, index) => (
            <motion.g 
              key={point.pointId} 
              transform={`translate(${point.position.x}, ${point.position.y})`}
              initial="hidden"
              whileHover="visible"
            >
                {/* Visible hover target */}
                <motion.circle 
                    cx="0"
                    cy="0"
                    r="8" 
                    className="fill-primary/50 stroke-primary"
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                />
                <motion.foreignObject 
                    width="120" 
                    height="60"
                    x="-60" // Center the box on the point
                    y="-70" // Position above the point
                    variants={{
                        hidden: { opacity: 0, y: -60 },
                        visible: { opacity: 1, y: -70 }
                    }}
                    transition={{
                        type: "spring",
                        stiffness: 200,
                        damping: 20
                    }}
                >
                  <div
                    className="bg-background/80 border border-primary/50 rounded-lg p-1.5 text-xs text-foreground shadow-lg backdrop-blur-sm"
                  >
                        <div className="font-bold">{point.label}</div>
                        <div className="font-mono text-primary">{point.value}</div>
                        <div className="text-muted-foreground text-[10px]">{point.tag}</div>
                    </div>
                </motion.foreignObject>
            </motion.g>
        ))}
      </svg>
    </div>
  );
}
