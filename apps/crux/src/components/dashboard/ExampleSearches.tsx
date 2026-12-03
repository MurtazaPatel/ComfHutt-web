"use client";

import { cn } from "@/lib/utils";

/**
 * Localities inside CRUX's coverage.
 *
 * Examples must be inside CRUX's coverage (Ahmedabad), so tapping one never
 * demonstrates the product failing.
 */
// TODO(A5): replace with 4-6 real Ahmedabad project names, each checked against
// prod to have a published grade and to resolve through project search.
const EXAMPLES = [
  "Bodakdev, Ahmedabad",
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
