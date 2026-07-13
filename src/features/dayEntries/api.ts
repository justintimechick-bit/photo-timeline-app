import { supabase } from '@/lib/supabase';

export type DayEntry = {
  id: string;
  timeline_id: string;
  user_id: string;
  entry_date: string; // 'YYYY-MM-DD'
  description: string | null;
  created_at: string;
  updated_at: string;
};

/** All day entries for a timeline (RLS-scoped), used to show per-day descriptions. */
export async function listDayEntries(timelineId: string): Promise<DayEntry[]> {
  const { data, error } = await supabase
    .from('day_entries')
    .select('*')
    .eq('timeline_id', timelineId);
  if (error) throw error;
  return data ?? [];
}

export async function getDayEntry(
  timelineId: string,
  entryDate: string,
): Promise<DayEntry | null> {
  const { data, error } = await supabase
    .from('day_entries')
    .select('*')
    .eq('timeline_id', timelineId)
    .eq('entry_date', entryDate)
    .maybeSingle();
  if (error) throw error;
  return data ?? null;
}

/**
 * Create or update the description for a (timeline, day). Upserts on the
 * (timeline_id, entry_date) unique constraint. RLS requires user_id = auth.uid().
 */
export async function upsertDayEntry(params: {
  userId: string;
  timelineId: string;
  entryDate: string;
  description: string | null;
}): Promise<DayEntry> {
  const description = params.description?.trim() ? params.description.trim() : null;
  const { data, error } = await supabase
    .from('day_entries')
    .upsert(
      {
        timeline_id: params.timelineId,
        user_id: params.userId,
        entry_date: params.entryDate,
        description,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'timeline_id,entry_date' },
    )
    .select('*')
    .single();
  if (error) throw error;
  return data;
}
