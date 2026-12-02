"use client";

import * as React from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "./theme-provider";
import { cn } from "@/lib/utils";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  // Synchronize browser-only theme preferences after server hydration.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  React.useEffect(() => setMounted(true), []);

  const options = [
    { id: "light", icon: Sun, label: "Light" },
    { id: "dark", icon: Moon, label: "Dark" },
    { id: "system", icon: Monitor, label: "Auto" },
  ] as const;

  return (
    <div className="flex rounded-full border border-line bg-surface-sunken p-1">
      {options.map((option) => {
        const active = mounted && theme === option.id;
        return (
          <button
            key={option.id}
            onClick={() => setTheme(option.id)}
            aria-label={`${option.label} theme`}
            aria-pressed={active}
            className={cn(
              "flex h-8 w-9 items-center justify-center rounded-full transition-all",
              active
                ? "bg-surface-raised text-accent shadow-sm"
                : "text-muted hover:text-ink",
            )}
          >
            <option.icon className="h-[15px] w-[15px]" strokeWidth={1.9} />
          </button>
        );
      })}
    </div>
  );
}
