import { createClient } from '@supabase/supabase-js';

const clientCache = new Map();

export function getSupabaseClient(url, anonKey) {
  if (!url || !anonKey) return null;

  const cacheKey = `${url}::${anonKey}`;
  if (!clientCache.has(cacheKey)) {
    clientCache.set(cacheKey, createClient(url, anonKey));
  }

  return clientCache.get(cacheKey);
}

export async function saveAcceptedSolution(payload, config) {
  const { url, anonKey, table = 'leetcode_solutions' } = config || {};
  const client = getSupabaseClient(url, anonKey);
  if (!client) throw new Error('Missing Supabase configuration');

  const { data, error } = await client
    .from(table)
    .upsert(payload, { onConflict: 'version', ignoreDuplicates: true });

  if (error) throw error;
  return data;
}

export async function checkSolutionHashExists({ titleSlug, solutionHash, config }) {
  const { url, anonKey, table = 'leetcode_solutions' } = config || {};
  const client = getSupabaseClient(url, anonKey);
  if (!client) throw new Error('Missing Supabase configuration');

  const { data, error, status } = await client
    .from(table)
    .select('version')
    .eq('title_slug', titleSlug)
    .eq('solution_hash', solutionHash)
    .limit(1);

  if (error) {
    const code = error.code || '';
    const message = error.message || '';
    if (status === 404 || code === '42703' || message.toLowerCase().includes('solution_hash')) {
      throw new Error('Missing column solution_hash. Run the latest SQL in Settings.');
    }
    throw error;
  }

  return Array.isArray(data) && data.length > 0;
}

export async function fetchCloudSolutionsFromSupabase({ questionId, deviceId, config }) {
  const { url, anonKey, table = 'leetcode_solutions' } = config || {};
  const client = getSupabaseClient(url, anonKey);
  if (!client) throw new Error('Missing Supabase configuration');

  const { data, error } = await client
    .from(table)
    .select('version, language, code, submitted_at, status')
    .eq('problem_id', String(questionId))
    .eq('device_id', deviceId)
    .order('submitted_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function testSupabaseConnection({ url, anonKey, table = 'leetcode_solutions' }) {
  const client = getSupabaseClient(url, anonKey);
  if (!client) throw new Error('Missing Supabase configuration');

  const { error, status } = await client
    .from(table)
    .select('version, solution_hash')
    .limit(1);

  if (!error) {
    return { ok: true, tableExists: true };
  }

  const code = error.code || '';
  const message = error.message || '';

  if (
    status === 404 ||
    code === '42P01' ||
    code === '42703' ||
    code === 'PGRST116' ||
    (message.toLowerCase().includes('relation') && message.toLowerCase().includes('does not exist')) ||
    message.toLowerCase().includes('does not exist') ||
    message.toLowerCase().includes('solution_hash') ||
    message.toLowerCase().includes('not found')
  ) {
    return { ok: true, tableExists: false, error };
  }

  return { ok: false, tableExists: false, error };
}
