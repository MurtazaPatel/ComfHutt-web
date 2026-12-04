"use client";

import { cn } from "@/lib/utils";

/**
 * Real Ahmedabad projects from established builders (Shivalik, Shilp, Sun Builders,
 * Aaryan, Satyamev, Ganesh Housing). Each name was checked on 4 Dec 2026 to come back
 * as the top hit in the live project search, so tapping one never shows the
 * product failing.
 */
const EXAMPLES = [
  "Shivalik Platinum",
  "Shilp Serene",
  "Sun Parkwest",
  "Aaryan Aayam",
  "Satyamev Luxor",
  "Ganesh Valencia",
];

interface ExampleSearchesProps {
  onSelect: (text: string) => void;
}

export function ExampleSearches({ onSelect }: ExampleSearchesProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {EXAMPLES.map((example) => (
        <button
          key={example}
          type="button"
          onClick={() => onSelect(example)}
          className={cn(
            "inline-flex cursor-pointer items-center rounded-full px-[10px] py-[4px]",
            "text-xs font-medium",
            "bg-crux-bg-secondary text-crux-text-secondary",
            "transition-colors duration-150 motion-reduce:transition-none",
            "hover:bg-crux-bg-accent hover:text-crux-text-primary",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crux-green focus-visible:ring-offset-2",
          )}
        >
          {example}
        </button>
      ))}
    </div>
  );
}
