import * as React from "react";
import { cn } from "@/lib/utils";
export function Input({
  className,
  type,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-11 min-w-0 max-w-full w-full rounded-lg border border-input bg-background px-3 py-2 text-sm leading-normal outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive [&[type=date]]:min-w-40 [&[type=month]]:min-w-48 [&::-webkit-calendar-picker-indicator]:shrink-0 [&::-webkit-calendar-picker-indicator]:ml-2",
        className,
      )}
      {...props}
    />
  );
}
