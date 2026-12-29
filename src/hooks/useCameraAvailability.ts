import { useEffect, useState } from "react";

export function useCameraAvailability() {
  const [hasCamera, setHasCamera] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;

    const check = async () => {
      try {
        if (
          typeof navigator === "undefined" ||
          !navigator.mediaDevices ||
          typeof navigator.mediaDevices.getUserMedia !== "function" ||
          typeof navigator.mediaDevices.enumerateDevices !== "function"
        ) {
          if (active) {
            setHasCamera(false);
            setChecking(false);
          }
          return;
        }

        const devices = await navigator.mediaDevices.enumerateDevices();
        const found = devices.some((d) => d.kind === "videoinput");
        if (active) {
          setHasCamera(found);
          setChecking(false);
        }
      } catch {
        if (active) {
          setHasCamera(false);
          setChecking(false);
        }
      }
    };

    void check();

    const media = navigator?.mediaDevices;
    if (media && typeof media.addEventListener === "function") {
      media.addEventListener("devicechange", check);
      return () => {
        active = false;
        media.removeEventListener("devicechange", check);
      };
    }

    return () => {
      active = false;
    };
  }, []);

  return { hasCamera, checking };
}
