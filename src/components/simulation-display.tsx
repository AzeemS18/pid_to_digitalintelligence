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
            <g key={point.pointId} transform={`translate(${point.position.x}, ${point.position.y})`}>
                <motion.foreignObject 
                    width="120" 
                    height="60"
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ 
                        delay: index * 0.1,
                        duration: 0.5,
                        type: "spring",
                        stiffness: 120,
                    }}
                >
                  <motion.div
                    className="bg-background/80 border border-primary/50 rounded-lg p-1.5 text-xs text-foreground shadow-lg backdrop-blur-sm"
                    animate={{ scale: [1, 1.05, 1] }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      repeatType: 'reverse',
                      ease: 'easeInOut',
                      delay: index * 0.2,
                    }}
                  >
                        <div className="font-bold">{point.label}</div>
                        <div className="font-mono text-primary">{point.value}</div>
                        <div className="text-muted-foreground text-[10px]">{point.tag}</div>
                    </motion.div>
                </motion.foreignObject>
            </g>
        ))}
      </svg>
    </div>
  );
}
