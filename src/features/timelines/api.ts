import { supabase } from '@/lib/supabase';

// The category values match the `category` column comment in schema.sql.
export const TIMELINE_CATEGORIES = [
  { value: 'family', label: 'Family' },
  { value: 'spouse', label: 'Spouse' },
  { value: 'team', label: 'Team' },
  { value: 'event', label: 'Event' },
  { value: 'trip', label: 'Trip' },
  { value: 'other', label: 'Other' },
] as const;

export type TimelineCategory = (typeof TIMELINE_CATEGORIES)[number]['value'];

export type Timeline = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  category: string;
  cover_photo_id: string | null;
  created_at: string;
  updated_at: string;
};

export type CreateTimelineInput = {
  userId: string;
  name: string;
  description?: string | null;
  category: TimelineCategory;
};

export type UpdateTimelinePatch = {
  name?: string;
  description?: string | null;
  category?: TimelineCategory;
};

function normalizeOptional(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

/** All timelines owned by the current user (RLS scopes to auth.uid()), newest-updated first. */
export async function listTimelines(): Promise<Timeline[]> {
  const { data, error } = await supabase
    .from('timelines')
    .select('*')
    .order('updated_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function getTimeline(id: string): Promise<Timeline> {
  const { data, error } = await supabase.from('timelines').select('*').eq('id', id).single();
  if (error) throw error;
  return data;
}

export async function createTimeline(input: CreateTimelineInput): Promise<Timeline> {
  const { data, error } = await supabase
    .from('timelines')
    .insert({
      user_id: input.userId, // RLS insert policy requires this to equal auth.uid()
      name: input.name.trim(),
      description: normalizeOptional(input.description),
      category: input.category,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function updateTimeline(id: string, patch: UpdateTimelinePatch): Promise<Timeline> {
  // No DB trigger maintains updated_at, so bump it here.
  const next: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (patch.name !== undefined) next.name = patch.name.trim();
  if (patch.description !== undefined) next.description = normalizeOptional(patch.description);
  if (patch.category !== undefined) next.category = patch.category;

  const { data, error } = await supabase
    .from('timelines')
    .update(next)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data;
}

export async function deleteTimeline(id: string): Promise<void> {
  // Deleting a timeline cascades to its photos + day_entries rows (FK on delete cascade).
  // NOTE: the underlying image files in Storage are NOT removed here — orphaned-file
  // cleanup is a future concern (no photos exist until Phase 4).
  const { error } = await supabase.from('timelines').delete().eq('id', id);
  if (error) throw error;
}
