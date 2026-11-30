'use client';

import { useEffect, useRef, useState } from 'react';

/** Live camera barcode reader. Calls onCode once, then stops the camera. */
export default function BarcodeScanner({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stop: (() => void) | undefined;
    let done = false;
    (async () => {
      try {
        const { BrowserMultiFormatReader } = await import('@zxing/browser');
        const controls = await new BrowserMultiFormatReader().decodeFromConstraints(
          { video: { facingMode: 'environment' } },
          video.current!,
          (result) => {
            if (result && !done) {
              done = true;
              stop?.(); // may fire before `stop` is set; the check after the await covers that
              onCode(result.getText());
            }
          },
        );
        stop = () => controls.stop();
        if (done) stop();
      } catch {
        setError('Camera blocked or not available. Type the number instead.');
      }
    })();
    return () => {
      done = true;
      stop?.();
    };
  }, [onCode]);

  return error ? (
    <p className="error" role="alert">{error}</p>
  ) : (
    <video ref={video} className="preview" muted playsInline aria-label="Camera view for scanning a barcode" />
  );
}
