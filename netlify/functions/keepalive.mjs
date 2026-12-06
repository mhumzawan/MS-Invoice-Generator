// Scheduled once a day: pings the Supabase database so the free project is never
// paused for inactivity (Supabase pauses free projects after ~7 idle days).
const URL = process.env.SUPABASE_URL || 'https://datubwtqzrjsclciebpn.supabase.co';
const KEY = process.env.SUPABASE_KEY || 'sb_publishable_5P-no7TAB3I78C-l-ATaRw_IWghSe6n';

export default async () => {
  const res = await fetch(`${URL}/rest/v1/rpc/ping`, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: '{}'
  });
  console.log('keepalive', res.status);
  return new Response(null, { status: res.ok ? 200 : 502 });
};

export const config = { schedule: '@daily' };
