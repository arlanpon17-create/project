import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

type LoginRequest = { id: string; created_at: string };

export default function LoginVerificationInbox({ userId }: { userId: string }) {
  const [requests, setRequests] = useState<LoginRequest[]>([]);
  const [codes, setCodes] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      const { data } = await supabase.functions.invoke('account-login', { body: { action: 'inbox' } });
      if (active) setRequests((data?.requests ?? []) as LoginRequest[]);
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 2500);
    return () => { active = false; window.clearInterval(timer); };
  }, [userId]);

  async function approve(requestId: string) {
    const { data, error } = await supabase.functions.invoke('account-login', { body: { action: 'approve', requestId } });
    if (!error && typeof data?.code === 'string') {
      setCodes((current) => ({ ...current, [requestId]: data.code }));
      setRequests((current) => current.filter((item) => item.id !== requestId));
    }
  }

  if (!requests.length && !Object.keys(codes).length) return null;
  return <section className="login-verification-inbox" aria-label="Login verification requests">
    <h3>Login verification</h3>
    {requests.map((request) => <div className="login-verification-request" key={request.id}>
      <p>A player is trying to sign in to your account. If this was you, approve to get a one-time code.</p>
      <button type="button" onClick={() => void approve(request.id)}>Approve and show code</button>
    </div>)}
    {Object.entries(codes).map(([id, code]) => <p className="login-verification-code" key={id}>Enter this code on the device signing in: <strong>{code}</strong></p>)}
  </section>;
}
