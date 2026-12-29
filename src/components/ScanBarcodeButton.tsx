import { ScanBarcode } from "lucide-react";
import { useCameraAvailability } from "../hooks/useCameraAvailability";
import { cn } from "../lib/utils";

interface ScanBarcodeButtonProps {
  onClick: () => void;
  label?: string;
  compact?: boolean;
  tooltipPosition?: "top" | "bottom";
  className?: string;
}

const NO_CAMERA_TOOLTIP = "pas d'appareil photo trouvé";

export function ScanBarcodeButton({
  onClick,
  label = "Scanner",
  compact = false,
  tooltipPosition = "top",
  className,
}: ScanBarcodeButtonProps) {
  const { hasCamera, checking } = useCameraAvailability();
  const disabled = !hasCamera;

  return (
    <span
      className={cn("relative inline-flex group shrink-0", className)}
      title={disabled ? NO_CAMERA_TOOLTIP : "Scanner un code-barres"}
    >
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={disabled ? NO_CAMERA_TOOLTIP : "Scanner un code-barres"}
        className={cn(
          "inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0",
          compact ? "px-3 py-2.5" : "px-3.5 py-2.5",
          disabled
            ? "bg-surface-subtle text-ink-subtle border border-line cursor-not-allowed opacity-65"
            : "bg-accent-soft hover:bg-accent text-accent hover:text-white cursor-pointer"
        )}
      >
        <ScanBarcode className="w-4 h-4 shrink-0" />
        {label}
      </button>

      {disabled && !checking && (
        <span
          role="tooltip"
          className={cn(
            "pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity absolute right-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 z-50 px-2.5 py-1.5 rounded-lg bg-ink text-white text-[11px] font-medium whitespace-nowrap shadow-md",
            tooltipPosition === "bottom" ? "top-full mt-2" : "bottom-full mb-2"
          )}
        >
          {NO_CAMERA_TOOLTIP}
        </span>
      )}
    </span>
  );
}
