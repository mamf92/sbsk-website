import { createClient } from 'npm:@supabase/supabase-js@2';

/**
 * Who is calling: the signed-in user, if their session is a current member's and has passed the
 * second factor when one is set up (`current_member_id()` is empty otherwise). The functions run
 * with the service key, which bypasses row level security, so this check is the only gate.
 */
export async function requireMember(req: Request) {
  const url = Deno.env.get('SUPABASE_URL')!;
  const anon = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY')!;
  const authorization = req.headers.get('Authorization');
  if (!authorization) return null;
  const asUser = createClient(url, anon, { global: { headers: { Authorization: authorization } } });
  const { data: userData } = await asUser.auth.getUser();
  if (!userData.user) return null;
  const { data: memberId } = await asUser.rpc('current_member_id');
  if (!memberId) return null;
  return { userId: userData.user.id, memberId: memberId as string };
}

export function serviceClient() {
  return createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
}
