import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const url = Deno.env.get('SUPABASE_URL')!;
const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const hash = async (value: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), (b) => b.toString(16).padStart(2, '0')).join('');
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const body = await req.json();
    const code = String(body.code ?? '');
    const action = String(body.action ?? '');
    const auth = req.headers.get('Authorization')?.replace('Bearer ', '');
    const getOwner = async () => {
      if (!auth) return null;
      const { data } = await createClient(url, anon).auth.getUser(auth);
      return data.user ?? null;
    };
    if (action === 'create') {
      const user = await getOwner();
      if (!user) return json({ error: 'Sign in first.' }, 401);
      const raw = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
      const { error } = await admin.from('device_pairing_requests').insert({ owner_user_id: user.id, code_hash: await hash(raw) });
      if (error) throw error;
      return json({ code: raw });
    }
    const { data: row, error } = await admin.from('device_pairing_requests').select('*').eq('code_hash', await hash(code)).maybeSingle();
    if (error || !row || new Date(row.expires_at).getTime() < Date.now()) return json({ error: 'Pairing code expired.' }, 410);
    if (action === 'exchange') {
      const verificationCode = String(body.verificationCode ?? '').replace(/\D/g, '');
      const verified = row.status === 'approved' && verificationCode.length === 6 && row.verification_code_hash === await hash(verificationCode);
      return json({ status: row.status, token_hash: verified ? row.token_hash : null });
    }
    if (action === 'request') {
      if (row.status !== 'waiting') return json({ status: row.status });
      await admin.from('device_pairing_requests').update({ status: 'requested' }).eq('id', row.id).eq('status', 'waiting');
      return json({ status: 'requested' });
    }
    if (action === 'complete') {
      await admin.from('device_pairing_requests').update({ status: 'consumed', token_hash: null }).eq('id', row.id).eq('status', 'approved');
      return json({ status: 'consumed' });
    }
    if (action === 'cancel-request') {
      await admin.from('device_pairing_requests').update({ status: 'cancelled', token_hash: null, verification_code_hash: null }).eq('id', row.id).in('status', ['waiting', 'requested', 'approved']);
      return json({ status: 'cancelled' });
    }
    if (action === 'watch') return json({ status: row.status });
    const user = await getOwner();
    if (!user || user.id !== row.owner_user_id) return json({ error: 'Not allowed.' }, 403);
    if (action === 'cancel') {
      await admin.from('device_pairing_requests').update({ status: 'cancelled', token_hash: null }).eq('id', row.id);
      return json({ status: 'cancelled' });
    }
    if (action === 'approve') {
      if (row.status !== 'requested') return json({ error: 'No device is waiting for approval.' }, 409);
      const verificationCode = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
      const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: 'magiclink', email: user.email! });
      if (linkError || !link.properties.hashed_token) throw linkError ?? new Error('Could not create login token.');
      await admin.from('device_pairing_requests').update({ status: 'approved', token_hash: link.properties.hashed_token, verification_code_hash: await hash(verificationCode) }).eq('id', row.id).eq('status', 'requested');
      return json({ status: 'approved', verification_code: verificationCode });
    }
    return json({ error: 'Unknown action.' }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Pairing failed.' }, 500);
  }
});
