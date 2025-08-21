'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import type { SimulatePidOutput } from '@/ai/flows/simulate-pid';

interface SimulationDisplayProps {
  imageUrl: string;
  simulationData: SimulatePidOutput;
}

export default function SimulationDisplay({ imageUrl, simulationData }: SimulationDisplayProps) {

  const FlowLine = ({ path, color }: { path: {x: number, y: number}[], color: string }) => {
    if (path.length < 2) return null;

    const pathD = "M " + path.map(p => `${p.x} ${p.y}`).join(" L ");

    return (
        <>
            <motion.path
                d={pathD}
                fill="none"
                stroke={color}
                strokeWidth="4"
                strokeOpacity="0.5"
            />
            <motion.path
                d={pathD}
                fill="none"
                stroke={color}
                strokeWidth="4"
                strokeLinecap="round"
            >
                <motion.path
                    d="M -4 -4 L 0 0 L -4 4"
                    fill="none"
                    stroke={color}
                    strokeWidth="2"
                    initial={{ offsetDistance: "0%" }}
                    animate={{ offsetDistance: "100%" }}
                    transition={{
                        duration: 4,
                        repeat: Infinity,
                        ease: "linear",
                        delay: Math.random() * 2
                    }}
                />
            </motion.path>
        </>
    );
  };

  const pathColors = ['#1E90FF', '#32CD32', '#FF6347', '#FFD700', '#9370DB'];

  return (
    <div className="relative w-full aspect-video">
      <Image src={imageUrl} alt="P&ID Simulation" layout="fill" objectFit="contain" />
      <svg className="absolute top-0 left-0 w-full h-full">
        <defs>
          <marker
            id="arrowhead"
            markerWidth="10"
            markerHeight="7"
            refX="0"
            refY="3.5"
            orient="auto"
          >
            <polygon points="0 0, 10 3.5, 0 7" fill="#f00" />
          </marker>
        </defs>
        {simulationData.flowPaths.map((path, index) => (
            <FlowLine key={path.pathId} path={path.points} color={pathColors[index % pathColors.length]} />
        ))}

        {simulationData.dataPoints.map((point) => (
            <g key={point.pointId} transform={`translate(${point.position.x}, ${point.position.y})`}>
                <motion.foreignObject 
                    width="120" 
                    height="60"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: Math.random() * 1 }}
                >
                    <div className="bg-background/80 border border-primary/50 rounded-lg p-1.5 text-xs text-foreground shadow-lg backdrop-blur-sm">
                        <div className="font-bold">{point.label}</div>
                        <div className="font-mono text-primary">{point.value}</div>
                        <div className="text-muted-foreground text-[10px]">{point.tag}</div>
                    </div>
                </motion.foreignObject>
            </g>
        ))}
      </svg>
    </div>
  );
}
