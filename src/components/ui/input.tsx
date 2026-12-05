import type { InputHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

type InputProps = InputHTMLAttributes<HTMLInputElement>;

export function Input({ className, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "h-11 w-full rounded-md border border-[#404040] bg-[#1b1b1b] px-3 text-sm text-[#ededed] outline-none placeholder:text-[#777] focus:border-[#777]",
        className,
      )}
      {...props}
    />
  );
}
