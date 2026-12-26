import { useEffect, useState } from 'react';
import { Check, Copy, Laptop, QrCode, Smartphone, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

type Device = { device_id: string; device_name: string; last_seen: string };
type PairStatus = 'idle' | 'waiting' | 'requested' | 'approved' | 'error';
async function hashPairingCode(code: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
async function getFunctionErrorMessage(error: Error | null, response: { error?: string } | null) {
  if (response?.error) return response.error;
  if (error instanceof FunctionsHttpError) {
    try {
      const responseBody = await (error.context as Response).clone().text();
      try {
        const body = JSON.parse(responseBody) as { error?: string; message?: string };
        if (body.error || body.message) return body.error ?? body.message ?? '';
      } catch { /* Show plain text responses below. */ }
      if (responseBody.trim()) return responseBody.slice(0, 300);
    } catch { /* Keep the generic message when the response has no JSON body. */ }
  }
  return error?.message ?? 'The request failed. Please try again.';
}
const deviceIdKey = 'language-quest-device-id';
function getDeviceId() {
  let id = localStorage.getItem(deviceIdKey);
  if (!id) { id = crypto.randomUUID(); localStorage.setItem(deviceIdKey, id); }
  return id;
}
export default function DeviceSyncPanel({ userId, onSignIn }: { userId?: string; onSignIn: () => void }) {
  const [devices, setDevices] = useState<Device[]>([]);
  const [code, setCode] = useState('');
  const [status, setStatus] = useState<PairStatus>('idle');
  const [error, setError] = useState('');
  const [devicesError, setDevicesError] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const currentId = getDeviceId();
  async function refreshDevices() {
    if (!userId) return;
    const { data, error: loadError } = await supabase.from('account_devices').select('device_id,device_name,last_seen').eq('user_id', userId).order('last_seen', { ascending: false });
    if (loadError) { setDevicesError(`Could not load signed-in devices: ${loadError.message}`); return; }
    setDevicesError('');
    setDevices((data ?? []) as Device[]);
  }
  useEffect(() => {
    if (!userId) return;
    const deviceName = (/iPad|Tablet/i.test(navigator.userAgent) ? 'Tablet' : /Mobi|Android/i.test(navigator.userAgent) ? 'Phone' : 'Computer') + ' · ' + (navigator.platform || 'Web browser');
    void supabase.from('account_devices').upsert({ user_id: userId, device_id: currentId, device_name: deviceName, last_seen: new Date().toISOString() }, { onConflict: 'user_id,device_id' }).then(({ error: saveError }) => {
      if (saveError) setDevicesError(`Could not register this device: ${saveError.message}`);
      else void refreshDevices();
    });
    void refreshDevices();
  }, [userId]);
  useEffect(() => {
    if (!userId) return;
    const timer = window.setInterval(() => { void refreshDevices(); }, 10000);
    return () => window.clearInterval(timer);
  }, [userId]);
  useEffect(() => {
    if (!code || !userId || status === 'error') return;
    const timer = window.setInterval(async () => {
      const { data, error: invokeError } = await supabase.functions.invoke('device-pairing', { body: { action: 'watch', code } });
      if (invokeError) { setError('Pairing code expired. Create a new QR code.'); setStatus('error'); return; }
      if (data?.status === 'requested' && status !== 'approved') setStatus('requested');
      if (data?.status === 'approved' && status !== 'approved') setStatus('approved');
      if (data?.status === 'consumed') { await refreshDevices(); setCode(''); setStatus('idle'); }
      if (data?.status === 'cancelled') { setCode(''); setStatus('idle'); }
    }, 1600);
    return () => window.clearInterval(timer);
  }, [code, status, userId]);
  async function createPairing() {
    const { data: authData, error: authError } = await supabase.auth.getSession();
    let session = authData.session;
    if (!session) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      session = refreshed.session;
    }
    if (authError || !session) {
      setError('Your sign-in session is missing or expired. Sign in again, then try creating a QR code.');
      setStatus('error');
      return;
    }
    const rawCode = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, '0')).join('');
    const { error: insertError } = await supabase.from('device_pairing_requests').insert({ owner_user_id: session.user.id, code_hash: await hashPairingCode(rawCode) });
    if (insertError) { setError(`Could not create a QR code: ${insertError.message}`); setStatus('error'); return; }
    setCode(rawCode); setStatus('waiting'); setError('');
  }
  async function approve() {
    const { data, error: invokeError } = await supabase.functions.invoke('device-pairing', { body: { action: 'approve', code } });
    if (invokeError) { setError(await getFunctionErrorMessage(invokeError, data)); setStatus('error'); return; }
    setStatus('approved');
    setVerificationCode(data?.verification_code ?? '');
  }
  async function cancel() {
    if (code) await supabase.functions.invoke('device-pairing', { body: { action: 'cancel', code } });
    setCode(''); setStatus('idle');
  }
  const pairUrl = new URL(window.location.origin);
  pairUrl.searchParams.set('pair-device', code);
  return <section className="device-sync-panel" aria-label="Account devices and sync">
    <div className="device-sync-copy"><QrCode size={22} aria-hidden="true" /><div><strong>Sync your account</strong><p>Progress, lessons, and design sync with your signed-in account.</p></div></div>
    {!userId ? <button type="button" onClick={onSignIn}>Sign in to manage devices</button> : <>
      <div className="device-session-list"><h3>Signed-in devices</h3>{devices.map((device) => <div className="device-session" key={device.device_id}><span>{device.device_id === currentId ? <Laptop size={18} /> : <Smartphone size={18} />}</span><div><strong>{device.device_name}{device.device_id === currentId ? ' · This device' : ''}</strong><small>{Date.now() - Date.parse(device.last_seen) < 90000 ? 'Active now' : 'Last active ' + new Date(device.last_seen).toLocaleString()}</small></div></div>)}{devicesError && <p role="alert">{devicesError}</p>}{!devicesError && devices.length === 0 && <p>No signed-in devices are registered yet.</p>}</div>
      {status === 'idle' || status === 'error' ? <button type="button" onClick={() => void createPairing()}><QrCode size={17} /> Add another device</button> : <div className="device-pair-flow">
        {status === 'waiting' && <><QRCodeSVG value={pairUrl.toString()} size={168} level="M" includeMargin /><p>Scan this with the new device’s camera. Keep this screen open.</p><button type="button" onClick={() => void navigator.clipboard?.writeText(pairUrl.toString())}><Copy size={16} /> Copy link</button></>}
        {status === 'requested' && <><p>A device scanned the code. Approve its sign-in?</p><button type="button" onClick={() => void approve()}><Check size={16} /> Approve device</button></>}
        {status === 'approved' && <><p><Check size={17} /> New device approved and waiting to connect.</p><p>Enter this one-time code on that device: <strong>{verificationCode}</strong></p></>}
        <button type="button" aria-label="Cancel device pairing" onClick={() => void cancel()}><X size={16} /> Cancel</button>
      </div>}
      {error && <p role="alert">{error}</p>}
      <button type="button" onClick={() => void refreshDevices()}>Refresh device list</button>
    </>}
  </section>;
}
