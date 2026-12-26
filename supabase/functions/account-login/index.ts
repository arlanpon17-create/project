import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const url = Deno.env.get('SUPABASE_URL')!;
const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const digest = async (text: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), (byte) => byte.toString(16).padStart(2, '0')).join('');
const accountEmail = async (name: string) => `player-${await digest(name.trim().toLowerCase())}@accounts.arlangame.app`;
const codeHash = async (id: string, code: string) => digest(`${id}:${code}`);

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const body = await request.json();
    const action = String(body.action ?? '');
    if (action === 'register') {
      const name = String(body.name ?? '').trim();
      const password = String(body.password ?? '');
      if (name.length < 2 || password.length < 4) return json({ error: 'Check your player name and password.' }, 400);
      const email = await accountEmail(name);
      const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: name, player_name: name } });
      if (error) return json({ error: error.message }, 400);
      return json({ email });
    }
    if (action === 'start') {
      const email = await accountEmail(String(body.name ?? ''));
      const password = String(body.password ?? '');
      const client = createClient(url, anon);
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error || !data.user) return json({ error: 'Player name or password is wrong.' }, 401);
      const { data: row, error: insertError } = await admin.from('account_login_requests').insert({ user_id: data.user.id }).select('id').single();
      await client.auth.signOut();
      if (insertError) throw insertError;
      return json({ requestId: row.id });
    }
    if (action === 'start-google') {
      const token = request.headers.get('Authorization')?.replace('Bearer ', '');
      const { data: authData } = token ? await createClient(url, anon).auth.getUser(token) : { data: { user: null } };
      if (!authData.user) return json({ error: 'Sign in with Google again to continue.' }, 401);
      const { data: row, error } = await admin.from('account_login_requests').insert({ user_id: authData.user.id, login_type: 'google' }).select('id').single();
      if (error) throw error;
      return json({ requestId: row.id, email: authData.user.email });
    }
    if (action === 'send-google-email-code') {
      const id = String(body.requestId ?? '');
      const { data: row } = await admin.from('account_login_requests').select('user_id,status,login_type,expires_at').eq('id', id).maybeSingle();
      if (!row || row.login_type !== 'google' || !['pending', 'approved'].includes(row.status) || new Date(row.expires_at).getTime() < Date.now()) return json({ error: 'This Google sign-in request expired. Start again.' }, 410);
      const { data: account, error: accountError } = await admin.auth.admin.getUserById(row.user_id);
      if (accountError || !account.user?.email) return json({ error: 'No email is available for this Google account.' }, 400);
      const { error } = await createClient(url, anon).auth.signInWithOtp({ email: account.user.email, options: { shouldCreateUser: false } });
      if (error) return json({ error: error.message }, 400);
      return json({ sent: true, email: account.user.email });
    }
    if (action === 'cancel-google') {
      const id = String(body.requestId ?? '');
      await admin.from('account_login_requests').update({ status: 'cancelled', code_hash: null, token_hash: null }).eq('id', id).eq('login_type', 'google').in('status', ['pending', 'approved']);
      return json({ status: 'cancelled' });
    }
    if (action === 'verify-google') {
      const id = String(body.requestId ?? '');
      const code = String(body.code ?? '').replace(/\D/g, '');
      const { data: row } = await admin.from('account_login_requests').select('status,code_hash,token_hash,expires_at,login_type').eq('id', id).maybeSingle();
      if (!row || row.login_type !== 'google' || new Date(row.expires_at).getTime() < Date.now()) return json({ error: 'This Google sign-in code expired. Start again.' }, 410);
      if (row.status !== 'approved' || code.length !== 6 || row.code_hash !== await codeHash(id, code) || !row.token_hash) return json({ error: 'That verification code is not correct.' }, 401);
      const { data: used, error } = await admin.from('account_login_requests').update({ status: 'used', code_hash: null, token_hash: null }).eq('id', id).eq('status', 'approved').eq('code_hash', row.code_hash).select('id').maybeSingle();
      if (error) throw error;
      if (!used) return json({ error: 'This code has already been used.' }, 409);
      return json({ token_hash: row.token_hash });
    }
    if (action === 'status' || action === 'verify') {
      const id = String(body.requestId ?? '');
      const { data: row } = await admin.from('account_login_requests').select('status,code_hash,expires_at').eq('id', id).maybeSingle();
      if (!row || new Date(row.expires_at).getTime() < Date.now()) return json({ error: 'This code request expired. Try logging in again.' }, 410);
      if (action === 'status') return json({ status: row.status });
      const code = String(body.code ?? '').replace(/\D/g, '');
      if (row.status !== 'approved' || code.length !== 6 || row.code_hash !== await codeHash(id, code)) return json({ error: 'That verification code is not correct.' }, 401);
      await admin.from('account_login_requests').update({ status: 'verified', code_hash: null }).eq('id', id).eq('status', 'approved');
      return json({ status: 'verified' });
    }
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    const { data: authData } = token ? await createClient(url, anon).auth.getUser(token) : { data: { user: null } };
    const user = authData.user;
    if (!user) return json({ error: 'Sign in first.' }, 401);
    if (action === 'inbox') {
      const { data, error } = await admin.from('account_login_requests').select('id,created_at').eq('user_id', user.id).eq('status', 'pending').gt('expires_at', new Date().toISOString()).order('created_at');
      if (error) throw error;
      return json({ requests: data ?? [] });
    }
    if (action === 'approve') {
      const id = String(body.requestId ?? '');
      const { data: requestRow } = await admin.from('account_login_requests').select('login_type').eq('id', id).eq('user_id', user.id).eq('status', 'pending').maybeSingle();
      if (!requestRow) return json({ error: 'This login request expired or was cancelled.' }, 409);
      const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, '0');
      let tokenHash: string | null = null;
      if (requestRow.login_type === 'google') {
        const { data: link, error: linkError } = await admin.auth.admin.generateLink({ type: 'magiclink', email: user.email! });
        if (linkError || !link.properties.hashed_token) throw linkError ?? new Error('Could not prepare Google sign-in.');
        tokenHash = link.properties.hashed_token;
      }
      const { error } = await admin.from('account_login_requests').update({ status: 'approved', code_hash: await codeHash(id, code), token_hash: tokenHash }).eq('id', id).eq('user_id', user.id).eq('status', 'pending');
      if (error) throw error;
      return json({ code });
    }
    return json({ error: 'Unknown action.' }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Login verification failed.' }, 500);
  }
});
