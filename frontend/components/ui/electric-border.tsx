"use client";

import React from "react";
import { cn } from "../../lib/utils";

interface ElectricBorderProps {
    children: React.ReactNode;
    color?: string;
    speed?: number; // Controls the animation speed
    chaos?: number; // Controls the turbulence frequency
    thickness?: number;
    className?: string;
    style?: React.CSSProperties;
}

export default function ElectricBorder({
    children,
    color = "#7df9ff",
    speed = 0.4,
    chaos = 0.09,
    thickness = 2,
    className,
    style,
}: ElectricBorderProps) {
    const id = React.useId();
    // Sanitize ID for use in selectors/URLs (remove colons)
    const safeId = id.replace(/:/g, "");
    const filterId = `electric-wobble-${safeId}`;
    const glowId = `glow-${safeId}`;

    return (
        <div
            className={cn("relative", className)}
            style={style}
        >
            {/* Electric Border Layer */}
            <div className="absolute inset-0 z-50 overflow-visible pointer-events-none rounded-[inherit]">
                <svg
                    className="absolute inset-[-20px] w-[calc(100%+40px)] h-[calc(100%+40px)] pointer-events-none overflow-visible"
                    xmlns="http://www.w3.org/2000/svg"
                >
                    <defs>
                        <filter
                            id={filterId}
                            x="-50%"
                            y="-50%"
                            width="200%"
                            height="200%"
                            filterUnits="userSpaceOnUse"
                        >
                            <feTurbulence
                                type="fractalNoise"
                                baseFrequency={chaos}
                                numOctaves="3"
                                seed="0"
                                result="noise"
                            >
                                <animate
                                    attributeName="seed"
                                    values="0;10;20;30;40;50;60;70;80;90;100"
                                    dur={`${1 / speed}s`}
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

                        <filter id={glowId} x="-50%" y="-50%" width="200%" height="200%">
                            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                            <feMerge>
                                <feMergeNode in="coloredBlur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>

                    {/* Masking/Path Logic: Since we want a border around a dynamic sized element, 
              we use a rect that matches the container size minus some padding if needed. 
              Here we assume the parent has relative positioning and we fill it. 
              We use `rx` from style or default to match typical cards.
           */}
                    <rect
                        x="20"
                        y="20"
                        width="calc(100% - 40px)"
                        height="calc(100% - 40px)"
                        rx={typeof style?.borderRadius === 'number' ? style.borderRadius : 12}
                        ry={typeof style?.borderRadius === 'number' ? style.borderRadius : 12}
                        fill="none"
                        stroke={color}
                        strokeWidth={thickness}
                        filter={`url(#${filterId})`}
                        className="opacity-90"
                    />

                    <rect
                        x="20"
                        y="20"
                        width="calc(100% - 40px)"
                        height="calc(100% - 40px)"
                        rx={typeof style?.borderRadius === 'number' ? style.borderRadius : 12}
                        ry={typeof style?.borderRadius === 'number' ? style.borderRadius : 12}
                        fill="none"
                        stroke={color}
                        strokeWidth={thickness + 1}
                        filter={`url(#${glowId})`}
                        className="opacity-50 blur-[1px]"
                    />
                </svg>
            </div>

            {/* Content */}
            <div className="relative z-10 w-full h-full">
                {children}
            </div>
        </div>
    );
}
