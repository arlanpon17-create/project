import { useEffect, useState } from 'react';
import { QrCode } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function DevicePairingSignIn({ code, onCancel, onDone }: { code: string; onCancel: () => void; onDone: () => void }) {
  const [message, setMessage] = useState('Asking the signed-in device to approve...');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    let busy = false;
    let timer = 0;
    const start = async () => {
      const { error: requestError } = await supabase.functions.invoke('device-pairing', { body: { action: 'request', code } });
      if (!active) return;
      if (requestError) { setError('This QR code expired. Create a new one on the other device.'); return; }
      timer = window.setInterval(async () => {
        if (busy || !active) return;
        busy = true;
        const { data, error: checkError } = await supabase.functions.invoke('device-pairing', { body: { action: 'exchange', code } });
        if (checkError) { busy = false; return; }
        if (data?.status === 'approved' && data.token_hash) {
          window.clearInterval(timer);
          const { error: verifyError } = await supabase.auth.verifyOtp({ token_hash: data.token_hash, type: 'magiclink' });
          if (verifyError) setError('Could not finish sign-in. Scan a fresh QR code.');
          else { await supabase.functions.invoke('device-pairing', { body: { action: 'complete', code } }); onDone(); }
        } else if (data?.status === 'cancelled' || data?.status === 'consumed') {
          window.clearInterval(timer); setError('Pairing was cancelled. Scan a new QR code.');
        } else setMessage('Waiting for approval on the other device...');
        busy = false;
      }, 1200);
    };
    void start();
    return () => { active = false; if (timer) window.clearInterval(timer); };
  }, [code]);
  return <div className="device-pair-signin" role="dialog" aria-modal="true"><div><QrCode size={28} /><h2>Connect this device</h2><p>{error || message}</p>{error ? <button type="button" onClick={onCancel}>Close</button> : <button type="button" onClick={onCancel}>Cancel</button>}</div></div>;
}
