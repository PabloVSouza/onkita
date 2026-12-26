import type { LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui";
import { cn } from "@/lib";

interface Props {
  icon: LucideIcon;
  label: string;
  /** opens the camera instead of the pictures (Android) */
  camera?: boolean;
  disabled: boolean;
  onPhoto: (file: File) => void;
}

export function PhotoButton({ icon: Icon, label, camera, disabled, onPhoto }: Props) {
  return (
    <label className={cn(buttonVariants({ size: "lg", variant: camera ? "default" : "secondary" }), "w-full cursor-pointer has-focus-visible:ring-3 has-focus-visible:ring-ring", disabled && "pointer-events-none opacity-50")}>
      <Icon /> {label}
      <input
        type="file"
        accept="image/*"
        capture={camera ? "environment" : undefined}
        className="sr-only"
        disabled={disabled}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPhoto(file);
          e.target.value = "";
        }}
      />
    </label>
  );
}
