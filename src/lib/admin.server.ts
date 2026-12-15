import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { assertAdminRole } from './admin-validation';

export async function verifyAdmin(client: SupabaseClient<Database>, userId: string) {
  const { data, error } = await client.rpc('has_role', { _user_id: userId, _role: 'admin' });
  if (error) throw new Error('Unable to verify administrator access.');
  assertAdminRole(data);
}
export function requireResult<T>(data: T | null, error: { message: string } | null): T {
  if (error) { console.error('Store operation failed:', error.message); throw new Error('Unable to save. Check for a duplicate SKU/category name or a record still in use, then try again.'); }
  if (data === null) throw new Error('Record unavailable or access denied. Refresh and try again.');
  return data;
}