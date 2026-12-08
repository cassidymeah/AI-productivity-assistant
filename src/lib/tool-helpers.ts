import { toast } from "sonner";

export async function copyText(text: string, label = "Copied to clipboard") {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(label);
  } catch {
    toast.error("Copying isn't available in this browser.");
  }
}

export const fieldClass =
  "w-full rounded-2xl border border-input bg-background/70 px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/70 transition-shadow focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";

export const labelClass = "mb-1.5 block text-xs font-semibold text-foreground/80";
