import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { Json, TablesInsert, TablesUpdate } from '@/integrations/supabase/types';
import type { WorkspaceData, Payment } from './office-types';
import type { LineItem } from './documents';

export async function loadWorkspace(isStaff: boolean): Promise<WorkspaceData> {
  const responses = await Promise.all([
    supabase.from('customers').select('*').order('created_at', { ascending: false }),
    supabase.from('estimates').select('*').order('created_at', { ascending: false }),
    supabase.from('invoices').select('*').order('created_at', { ascending: false }),
    supabase.from('jobs').select('*').order('scheduled_date', { ascending: true }),
    supabase.from('payments').select('*').order('created_at', { ascending: false }),
    supabase.from('appointment_requests').select('*').order('created_at', { ascending: false }),
    isStaff ? supabase.from('booking_requests').select('*').order('created_at', { ascending: false }) : Promise.resolve({ data: [], error: null }),
  ]);
  for (const result of responses) if (result.error) throw new Error(result.error.message);
  return { customers: responses[0].data ?? [], estimates: responses[1].data ?? [], invoices: responses[2].data ?? [],
    jobs: responses[3].data ?? [], payments: (responses[4].data ?? []) as Payment[],
    appointmentRequests: responses[5].data ?? [], bookings: responses[6].data ?? [] };
}
export function useWorkspace(userId: string | undefined, isStaff: boolean) {
  return useQuery({ queryKey: ['workspace', userId, isStaff], queryFn: () => loadWorkspace(isStaff),
    enabled: Boolean(userId), staleTime: 15_000, retry: 1 });
}
export function useRefreshWorkspace() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: ['workspace'] });
}
export async function saveCustomer(input: TablesInsert<'customers'>, id?: string) {
  const result = id ? await supabase.from('customers').update(input).eq('id', id).select().single()
    : await supabase.from('customers').insert(input).select().single();
  if (result.error) throw new Error(result.error.message);
  return result.data;
}
export function lineItemsJson(items: LineItem[]): Json { return JSON.parse(JSON.stringify(items)) as Json; }
export async function saveEstimate(input: TablesInsert<'estimates'>, id?: string) {
  const result = id ? await supabase.from('estimates').update(input).eq('id', id).select().single()
    : await supabase.from('estimates').insert(input).select().single();
  if (result.error) throw new Error(result.error.message);
  return result.data;
}
export async function saveInvoice(input: TablesInsert<'invoices'>, id?: string) {
  const result = id ? await supabase.from('invoices').update(input).eq('id', id).select().single()
    : await supabase.from('invoices').insert(input).select().single();
  if (result.error) throw new Error(result.error.message);
  return result.data;
}
export async function saveJob(input: TablesInsert<'jobs'>, id?: string) {
  const result = id ? await supabase.from('jobs').update(input).eq('id', id).select().single()
    : await supabase.from('jobs').insert(input).select().single();
  if (result.error) throw new Error(result.error.message);
  return result.data;
}
export async function updateAppointment(id: string, values: TablesUpdate<'appointment_requests'>) {
  const result = await supabase.from('appointment_requests').update(values).eq('id', id);
  if (result.error) throw new Error(result.error.message);
}
export async function updateBooking(id: string, status: string) {
  const result = await supabase.from('booking_requests').update({ status }).eq('id', id);
  if (result.error) throw new Error(result.error.message);
}
export async function requestAppointment(input: TablesInsert<'appointment_requests'>) {
  const result = await supabase.from('appointment_requests').insert({ ...input, status: 'new' }).select().single();
  if (result.error) throw new Error(result.error.message);
  return result.data;
}
export async function signEstimate(id: string, signedName: string) {
  const result = await supabase.rpc('accept_estimate', { _estimate_id: id, _signed_name: signedName.trim() });
  if (result.error) throw new Error(result.error.message);
}
export async function bookingPhotoUrl(path: string): Promise<string> {
  const result = await supabase.storage.from('job-photos').createSignedUrl(path, 300);
  if (result.error || !result.data) throw new Error(result.error?.message ?? 'Photo unavailable');
  return result.data.signedUrl;
}
