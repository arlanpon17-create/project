import { useEffect, useRef, useState } from 'react';

type Props = { onScan: (value: string) => void; onClose: () => void };

export default function QrCodeScanner({ onScan, onClose }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onScanRef = useRef(onScan);
  const [error, setError] = useState('');
  onScanRef.current = onScan;

  useEffect(() => {
    let stopScanner: (() => void) | undefined;
    let active = true;
    void import('@zxing/browser').then(({ BrowserQRCodeReader }) => {
      if (!active || !videoRef.current) return;
      const reader = new BrowserQRCodeReader(undefined, { delayBetweenScanAttempts: 1000 });
      return reader.decodeFromConstraints({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }, videoRef.current, (result, scanError, controls) => {
        stopScanner = () => controls.stop();
        if (result && active) {
          active = false;
          controls.stop();
          onScanRef.current(result.getText());
        } else if (scanError && active && scanError.name !== 'NotFoundException' && scanError.name !== 'ChecksumException' && scanError.name !== 'FormatException') {
          setError('Camera scan problem. Keep the QR code bright, steady, and fully inside the camera view.');
        }
      });
    }).catch(() => {
      if (active) setError('Could not open the camera. Check browser permissions and try again.');
    });
    return () => { active = false; stopScanner?.(); };
  }, []);

  return <div className="device-pair-signin qr-scanner" role="dialog" aria-modal="true" aria-labelledby="qr-scanner-title">
    <div>
      <h2 id="qr-scanner-title">Scan a pairing QR code</h2>
      <video ref={videoRef} muted playsInline aria-label="Camera preview for QR scanning" />
      <p role="status">{error || 'Point your camera at the QR code on the signed-in device.'}</p>
      <button type="button" onClick={onClose}>Cancel</button>
    </div>
  </div>;
}
