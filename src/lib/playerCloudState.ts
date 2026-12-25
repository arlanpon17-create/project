import { supabase } from './supabase';

export type CloudPlayerState<Progress, Settings> = {
  progress: Progress;
  settings: Settings;
  profile_image_url: string;
  app_design?: Record<string, unknown>;
  chess_design?: Record<string, unknown>;
  chess_lesson_ids?: string[];
};

export async function loadCloudPlayerState<Progress, Settings>(userId: string): Promise<CloudPlayerState<Progress, Settings> | null> {
  const { data, error } = await supabase.from('player_cloud_state')
    .select('progress, settings, profile_image_url, app_design, chess_design, chess_lesson_ids').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data as CloudPlayerState<Progress, Settings> | null;
}

export async function saveCloudPlayerState<Progress, Settings>(userId: string, state: CloudPlayerState<Progress, Settings>) {
  const { error } = await supabase.from('player_cloud_state').upsert({
    user_id: userId,
    progress: state.progress,
    settings: state.settings,
    profile_image_url: state.profile_image_url,
    app_design: readLocalObject('language-quest-design'),
    chess_design: readLocalObject('language-quest-chess-design'),
    chess_lesson_ids: readLocalStringArray('language-quest-chess-lessons'),
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_id' });
  if (error) throw error;
}

function readLocalObject(key: string): Record<string, unknown> {
  try { return JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, unknown>; } catch { return {}; }
}

function readLocalStringArray(key: string): string[] {
  try { const value = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown; return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []; } catch { return []; }
}

export async function saveCloudPlayerField(userId: string, field: 'app_design' | 'chess_design' | 'chess_lesson_ids', value: Record<string, unknown> | string[]) {
  const { error } = await supabase.from('player_cloud_state').update({ [field]: value, updated_at: new Date().toISOString() }).eq('user_id', userId);
  if (error) throw error;
}

export async function loadCloudChessElo(userId: string): Promise<number | null> {
  const { data, error } = await supabase.from('chess_ratings').select('elo').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return data?.elo ?? null;
}

export async function saveCloudChessElo(userId: string, elo: number) {
  const { error } = await supabase.from('chess_ratings').upsert({ user_id: userId, elo, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) throw error;
}
