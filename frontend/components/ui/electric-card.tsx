"use client";

import React from "react";
import { cn } from "../../lib/utils";

interface ElectricCardProps {
    children: React.ReactNode;
    className?: string;
    glowColor?: string; // Hex or generic color
}

export const ElectricCard = ({
    children,
    className,
    glowColor = "#00e5ff", // Default cyan/electric blue
}: ElectricCardProps) => {
    return (
        <div className={cn("relative group p-[4px] rounded-xl", className)}>
            {/* Electric Border SVG Layer */}
            <div className="absolute inset-0 z-0 rounded-xl overflow-visible pointer-events-none">
                <svg
                    className="absolute inset-[-20px] w-[calc(100%+40px)] h-[calc(100%+40px)] pointer-events-none overflow-visible"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <defs>
                        <filter
                            id="electric-wobble"
                            x="-50%"
                            y="-50%"
                            width="200%"
                            height="200%"
                            filterUnits="userSpaceOnUse"
                        >
                            <feTurbulence
                                type="fractalNoise"
                                baseFrequency="0.02"
                                numOctaves="3"
                                seed="0"
                                result="noise"
                            >
                                <animate
                                    attributeName="seed"
                                    values="0;10;20;30;40;50;60;70;80;90;100"
                                    dur="0.5s"
                                    repeatCount="indefinite"
                                />
                            </feTurbulence>
                            <feDisplacementMap
                                in="SourceGraphic"
                                in2="noise"
                                scale="6"
                                xChannelSelector="R"
                                yChannelSelector="G"
                            />
                            <feGaussianBlur stdDeviation="1" result="blur" />
                            <feMerge>
                                <feMergeNode in="blur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>

                        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                            <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
                            <feMerge>
                                <feMergeNode in="coloredBlur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>

                    <rect
                        x="22"
                        y="22"
                        width="calc(100% - 44px)"
                        height="calc(100% - 44px)"
                        rx="10"
                        ry="10"
                        fill="none"
                        stroke={glowColor}
                        strokeWidth="2"
                        filter="url(#electric-wobble)"
                        className="opacity-80"
                    />

                    {/* Additional outer glow only */}
                    <rect
                        x="22"
                        y="22"
                        width="calc(100% - 44px)"
                        height="calc(100% - 44px)"
                        rx="10"
                        ry="10"
                        fill="none"
                        stroke={glowColor}
                        strokeWidth="3"
                        filter="url(#glow)"
                        className="opacity-40 blur-sm"
                    />
                </svg>
            </div>

            {/* Inner Content */}
            <div className="relative z-10 bg-black rounded-lg h-full w-full overflow-hidden border border-neutral-800">
                {children}
            </div>
        </div>
    );
};
