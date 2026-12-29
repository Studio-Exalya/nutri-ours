import { useEffect, useId, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { CameraOff, Loader2, X } from "lucide-react";

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDetected: (barcode: string) => void;
}

const FOOD_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
];

export function BarcodeScannerModal({
  isOpen,
  onClose,
  onDetected,
}: BarcodeScannerModalProps) {
  const reactId = useId();
  const containerId = `barcode-reader-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const handledRef = useRef(false);
  const onDetectedRef = useRef(onDetected);
  onDetectedRef.current = onDetected;

  const [starting, setStarting] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    handledRef.current = false;
    setStarting(true);
    setError(null);

    const stopScanner = async () => {
      const scanner = scannerRef.current;
      scannerRef.current = null;
      if (!scanner) return;
      try {
        if (scanner.isScanning) {
          await scanner.stop();
        }
      } catch {
        // Ignore stop errors if already stopped
      }
      try {
        scanner.clear();
      } catch {
        // Ignore DOM cleanup errors
      }
    };

    const start = async () => {
      // Wait one frame for the target DOM container to be mounted
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
      if (cancelled) return;

      const scanner = new Html5Qrcode(containerId, {
        formatsToSupport: FOOD_FORMATS,
        verbose: false,
      });
      scannerRef.current = scanner;

      const config = {
        fps: 10,
        qrbox: { width: 260, height: 140 },
        aspectRatio: 1.333,
      };

      const onSuccess = (decodedText: string) => {
        if (handledRef.current || cancelled) return;
        const clean = decodedText.replace(/\D/g, "");
        if (clean.length < 8) return;
        handledRef.current = true;
        void stopScanner().finally(() => {
          onDetectedRef.current(clean);
        });
      };

      try {
        await scanner.start({ facingMode: "environment" }, config, onSuccess, () => {});
        if (!cancelled) setStarting(false);
      } catch {
        // Fallback: try any available camera (e.g. front camera)
        try {
          const cameras = await Html5Qrcode.getCameras();
          if (!cameras || cameras.length === 0) {
            if (!cancelled) {
              setError("pas d'appareil photo trouvé");
              setStarting(false);
            }
            return;
          }
          await scanner.start(cameras[0].id, config, onSuccess, () => {});
          if (!cancelled) setStarting(false);
        } catch (err) {
          if (!cancelled) {
            const name = err instanceof Error ? err.name : "";
            const msg = err instanceof Error ? err.message : "";
            if (name === "NotAllowedError" || /permission|denied/i.test(msg)) {
              setError(
                "Accès à l'appareil photo refusé. Autorisez la caméra dans les réglages du navigateur puis réessayez."
              );
            } else {
              setError("pas d'appareil photo trouvé");
            }
            setStarting(false);
          }
        }
      }
    };

    void start();

    return () => {
      cancelled = true;
      void stopScanner();
    };
  }, [isOpen, containerId]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-ink/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-surface rounded-t-3xl sm:rounded-2xl border border-line shadow-xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-line flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-ink">
              Scanner un code-barres
            </h2>
            <p className="text-xs text-ink-subtle mt-0.5">
              Placez le code-barres EAN/UPC dans le cadre
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le scanner"
            className="p-2 text-ink-muted hover:text-ink hover:bg-surface-subtle rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-5 space-y-4">
          <div className="relative w-full aspect-[4/3] bg-ink rounded-2xl overflow-hidden flex items-center justify-center">
            <div
              id={containerId}
              className="w-full h-full [&_video]:!w-full [&_video]:!h-full [&_video]:object-cover"
            />

            {starting && !error && (
              <div className="absolute inset-0 bg-ink/80 text-white flex flex-col items-center justify-center gap-2 text-xs">
                <Loader2 className="w-5 h-5 animate-spin" />
                Ouverture de l'appareil photo…
              </div>
            )}

            {error && (
              <div className="absolute inset-0 bg-surface-subtle text-ink p-6 flex flex-col items-center justify-center text-center gap-3">
                <CameraOff className="w-7 h-7 text-ink-subtle" />
                <p className="text-sm font-medium text-ink">{error}</p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-surface-subtle hover:bg-line text-sm font-medium text-ink transition-colors cursor-pointer"
          >
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}
