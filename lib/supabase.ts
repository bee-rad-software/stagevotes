import type { BlockedSong } from '@/lib/blockedSongs';
import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const supabase = createClient(url, anonKey);

export type EventRow = {
  show_paused_at?: string | null;
  id: string;
  scoring_mode?: 'stars'|'points';
  name: string;
  venue: string | null;
  venue_id?: string | null;
  account_id?: string | null;
  host_pin: string;
  is_voting_open: boolean;
  is_show_ended: boolean;
  current_performance_id: string | null;
  current_performance_started_at: string | null;
  tiebreaker_category_name: string | null;
  is_archived: boolean;
  created_at: string;
  venue_lat: number | null;
venue_lng: number | null;
checkin_radius_meters: number | null;
checkin_required: boolean | null;
  show_signup_qr?: boolean;
show_voting_qr?: boolean;
show_peoples_choice_qr?: boolean;
  show_checkin_qr?: boolean;
  signups_open?: boolean | null;
  additional_songs_open?: boolean | null;
  exclude_explicit_songs?: boolean | null;
  blocked_songs?: BlockedSong[];
  host_target_end_time?: string | null;
  host_iq_buffer_minutes?: number | null;
  judging_enabled?: boolean | null;
};

export type PerformanceRow = {
  id: string;
  account_id: string;
  event_id: string;
  singer_name: string;
  duet_partner_name?: string | null;
  performance_note?: string | null;
  song_title: string;
  artist: string | null;
  queue_order: number;
  status: string;
  created_at: string;
  singer_profile_id?: string | null;
  singer_profiles?: {
  id?: string;
  photo_url?: string | null;
} | null;
round?: number | null;
device_id?: string | null;
submission_id?: string | null;
  manual_queue_order?: number | null;
  completed_at?: string | null;
};

export type VoteRow = {
  id: string;
  event_id: string;
  performance_id: string;
  voter_key: string;
  score: number;
  created_at: string;
};

