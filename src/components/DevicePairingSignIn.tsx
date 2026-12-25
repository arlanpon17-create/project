import { FormEvent, useEffect, useRef, useState } from 'react';
import { QrCode } from 'lucide-react';
import { supabase } from '../lib/supabase';

type Props = { code: string; onCancel: () => void; onDone: () => void };

export default function DevicePairingSignIn({ code, onCancel, onDone }: Props) {
  const [message, setMessage] = useState('Asking the signed-in device to approve...');
  const [error, setError] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [approved, setApproved] = useState(false);
  const [checking, setChecking] = useState(false);
  const cancelled = useRef(false);

  useEffect(() => {
    let active = true;
    let timer = 0;
    const start = async () => {
      const { error: requestError } = await supabase.functions.invoke('device-pairing', { body: { action: 'request', code } });
      if (!active) return;
      if (requestError) { setError(`Could not start QR sign-in: ${requestError.message}`); return; }
      timer = window.setInterval(async () => {
        const { data, error: checkError } = await supabase.functions.invoke('device-pairing', { body: { action: 'watch', code } });
        if (!active) return;
        if (checkError) {
          window.clearInterval(timer);
          setError(`Could not check QR sign-in: ${checkError.message}`);
          return;
        }
        if (data?.status === 'approved') {
          setApproved(true);
          setMessage('Enter the six-digit code shown on the signed-in device.');
          window.clearInterval(timer);
        } else if (data?.status === 'cancelled' || data?.status === 'consumed') {
          window.clearInterval(timer);
          setError('Pairing was cancelled. Scan a new QR code.');
        }
      }, 1200);
    };
    void start();
    return () => { active = false; if (timer) window.clearInterval(timer); };
  }, [code]);

  async function finishSignIn(event: FormEvent) {
    event.preventDefault();
    if (verificationCode.length !== 6 || checking) return;
    setChecking(true);
    setError('');
    const { data, error: checkError } = await supabase.functions.invoke('device-pairing', {
      body: { action: 'exchange', code, verificationCode },
    });
    if (checkError || !data?.token_hash) {
      setError('That code did not match. Check the code on the other device and try again.');
      setChecking(false);
      return;
    }
    if (cancelled.current) return;
    const { data: currentSession } = await supabase.auth.getSession();
    const { error: verifyError } = await supabase.auth.verifyOtp({ token_hash: data.token_hash, type: 'magiclink' });
    if (cancelled.current) {
      if (currentSession.session) await supabase.auth.setSession({ access_token: currentSession.session.access_token, refresh_token: currentSession.session.refresh_token });
      else await supabase.auth.signOut();
      return;
    }
    if (verifyError) {
      setError('Could not finish sign-in. Scan a fresh QR code.');
      setChecking(false);
      return;
    }
    await supabase.functions.invoke('device-pairing', { body: { action: 'complete', code } });
    onDone();
  }

  async function cancelPairing() {
    cancelled.current = true;
    await supabase.functions.invoke('device-pairing', { body: { action: 'cancel-request', code } });
    onCancel();
  }

  return <div className="device-pair-signin" role="dialog" aria-modal="true" aria-labelledby="device-pair-title">
    <div>
      <QrCode size={28} />
      <h2 id="device-pair-title">Connect this device</h2>
      <p role={error ? 'alert' : 'status'}>{error || message}</p>
      {approved && !error && <form className="device-pair-code-form" onSubmit={(event) => void finishSignIn(event)}>
        <label htmlFor="device-verification-code">Verification code</label>
        <input id="device-verification-code" value={verificationCode} onChange={(event) => setVerificationCode(event.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required />
        <button type="submit" disabled={verificationCode.length !== 6 || checking}>{checking ? 'Checking…' : 'Verify and sign in'}</button>
      </form>}
      <button type="button" onClick={() => void cancelPairing()} disabled={checking}>
        {checking ? 'Finishing sign-in…' : 'Cancel'}
      </button>
    </div>
  </div>;
}
