'use client'
import BlockedSongsSettings from '@/components/dashboard/BlockedSongsSettings';
import type { BlockedSong } from '@/lib/blockedSongs';
import {settingsForVenue} from '@/lib/venueSettings';
import {venueAudienceLink} from '@/lib/venueAudienceLink';
import {createKaraFunConnectionAttempt} from '@/lib/karafunConnectionAttempt';
import {startPerformanceTimer} from '@/lib/startPerformanceTimer';
import {initialBreakMusicState,updateBreakMusicState} from '@/lib/breakMusicState';
import PhonePlaybackControls from '@/components/dashboard/PhonePlaybackControls';
import HostLyricsControls from '@/components/dashboard/HostLyricsControls';
import {useHostDisplayWindow} from '@/hooks/useHostDisplayWindow';
import {useStageLyricsSignal} from '@/hooks/useStageLyricsSignal';
import { searchSingaVersions } from '@/lib/singaCatalog';
import { KaraFunVisibility } from '@/components/dashboard/KaraFunVisibility';
import SingaExperiment from '@/components/dashboard/SingaExperiment';
import { searchHostCatalog } from '@/lib/hostCatalog';

import noteSharingStyles from './judge-note-sharing.module.css';
import { awardsPath } from '@/lib/awardsRoute';
import SVLeagueShowLink from '@/components/leagues/SVLeagueShowLink';
import SVEventPhotos from '@/components/photos/SVEventPhotos';
import ShowShoutouts from '@/components/shoutouts/ShowShoutouts';
import SVBreakMusic, { type BreakMusicHandle } from '@/components/host/SVBreakMusic';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
} from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { supabase, EventRow, PerformanceRow, VoteRow } from '@/lib/supabase';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useRouter } from 'next/navigation';
import AppQRCode from '@/components/AppQRCode';
import AppShell from '@/components/AppShell';
import SVShell from '@/components/ui/SVShell';
import { calculateJudgeScore } from '@/lib/olympicScoring';
import HostActivityAlerts from '@/components/dashboard/HostActivityAlerts';
import SVHostHero from '@/components/dashboard/SVHostHero';
import SVMissionControl from '@/components/dashboard/SVMissionControl';
import SVSongPicker, {
  SVSongOption,
} from '@/components/singer/SVSongPicker';
import { filterKaraFunSongs } from '@/lib/checkKaraFunSongs';
import SVHostQueue, {
  SVHostQueueItem,
} from '@/components/dashboard/SVHostQueue';
import SVHostIQ from '@/components/dashboard/SVHostIQ';
import SVAIRecap from '@/components/singer/SVAIRecap';
import type {HostIQChatMessage} from '@/lib/hostIQChat';
import { detectHostQueueIssues, type WatchdogAlert } from '@/lib/hostQueueWatchdog';
import SVFirstShowWelcome from '@/components/dashboard/SVFirstShowWelcome';
import SVEmptyQueueState from '@/components/dashboard/SVEmptyQueueState';
import SVFinishedQueueState from '@/components/dashboard/SVFinishedQueueState';
import {
  getRotationIdentity,
} from '@/lib/rotationIdentity';
import {
  buildRotationQueue,
  assignSignupRound,
  getRotationProgress,
  getFitIntoRoundUpdates,
  rotationProgressFields,
} from '@/lib/rotationQueue';
import {
  buildHostIQRecommendation,
  calculateAverageSongMinutes,
  formatHostTime,
} from '@/lib/hostIQ';
import type { HostIQAction } from '@/lib/hostIQ';
import type {
  AIHostBriefing,
  AIHostBriefingRequest,
} from '@/lib/aiHostIQ';

import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from '@dnd-kit/core';

import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';

import { CSS } from '@dnd-kit/utilities';

import { GripVertical } from 'lucide-react';

function getKaraFunSingerName(
  performance?: Pick<
    PerformanceRow,
    'singer_name' | 'duet_partner_name'
  > | null
) {
  return [
    performance?.singer_name?.trim(),
    performance?.duet_partner_name?.trim(),
  ]
    .filter(Boolean)
    .join(' & ');
}

export default function HostPage() {
  const params = useParams();
  const eventId = params.eventId as string;
  const router = useRouter();
  const [stageControlRequested,setStageControlRequested]=useState(false);

  const [pauseBusy, setPauseBusy] = useState(false);
  const [pauseError, setPauseError] = useState('');
  const [event, setEvent] = useState<EventRow | null>(null);
  const [performances, setPerformances] = useState<PerformanceRow[]>([]);
  const [votes, setVotes] = useState<VoteRow[]>([]);
  const [singerName, setSingerName] = useState('');
  const [
    duetPartnerName,
    setDuetPartnerName,
  ] = useState('');
  const [songTitle, setSongTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [pickerSongs, setPickerSongs] =
  useState<SVSongOption[]>([]);

  const [
  selectedKaraFunSongId,
  setSelectedKaraFunSongId,
] = useState<number | null>(null);

const [
  selectedKaraFunTitle,
  setSelectedKaraFunTitle,
] = useState('');

const [
  selectedKaraFunArtist,
  setSelectedKaraFunArtist,
] = useState('');

const [pickerLoading, setPickerLoading] =
  useState(false);

const [
  showEditSongPicker,
  setShowEditSongPicker,
] = useState(false);

const [
  showManualSongFields,
  setShowManualSongFields,
] = useState(false);
const [singerView, setSingerView] = useState(false);
const [singerRecoveryRequests, setSingerRecoveryRequests] =
  useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
const [editSingerName, setEditSingerName] = useState('');
const [editDuetPartnerName, setEditDuetPartnerName] = useState('');
const [editSongTitle, setEditSongTitle] = useState('');
const [editArtist, setEditArtist] = useState('');
const [performanceNote, setPerformanceNote] = useState('');
const [editPerformanceNote, setEditPerformanceNote] = useState('');
const [peoplesChoiceResults, setPeoplesChoiceResults] = useState<
  { singer_name: string; votes: number }[]
>([]);
  const [categories, setCategories] = useState<
  { id: string; category_name: string }[]
>([]);
  const [checkinCount, setCheckinCount] = useState(0);
  const [account, setAccount] = useState<any>(null);
  const [accountLoaded, setAccountLoaded] = useState(false);
  const isSubscribed =
  account?.subscription_status === 'active' ||
  account?.subscription_status === 'trialing';
  const [showSingerSignup, setShowSingerSignup] = useState(false);
  const [showAudienceAccess, setShowAudienceAccess] = useState(false);
  const [showCheckinStats, setShowCheckinStats] = useState(false);
  const [showCompletedTonight, setShowCompletedTonight] = useState(false);
  const [smsShowStatus, setSmsShowStatus] = useState<Array<{
    performanceId: string;
    singer: string;
    song: string;
    performanceStatus: string;
    delivery: Record<string, { status: string; errorCode: string | null }>;
  }>>([]);
  const [showLeaderboard, setShowLeaderboard] = useState(true);
const [showPeoplesChoice, setShowPeoplesChoice] = useState(true);
const [savingContestVisibility, setSavingContestVisibility] = useState(false);
const [contestOpen, setContestOpen] = useState(false);
const contestFrameRef = useRef<HTMLIFrameElement | null>(null);
useEffect(() => {
  if (!contestOpen) return;
  const receive = (event: MessageEvent) => {
    if (event.origin === window.location.origin && event.source === contestFrameRef.current?.contentWindow && event.data?.type === 'stagevotes-close-contest') setContestOpen(false);
  };
  const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setContestOpen(false); };
  window.addEventListener('message', receive); window.addEventListener('keydown', escape);
  return () => { window.removeEventListener('message', receive); window.removeEventListener('keydown', escape); };
}, [contestOpen]);
const [contestVisibilityMessage, setContestVisibilityMessage] = useState('');
  const [copiedLink, setCopiedLink] = useState('');
  const [accountId, setAccountId] = useState('');
  const [hostAccessNotice, setHostAccessNotice] = useState<{text: string; signIn?: boolean} | null>(null);
  const loadedHostEvent = useRef<string | null>(null);
  const hostLoginHref = '/login?next=' + encodeURIComponent('/host/' + eventId);
const [staticSignupQr, setStaticSignupQr] = useState(false);
const [staticJudgeQr, setStaticJudgeQr] = useState(false);
const [staticPeopleQr, setStaticPeopleQr] = useState(false);
const [advancingSinger, setAdvancingSinger] =
  useState(false);
const [showFirstWelcome, setShowFirstWelcome] =
  useState(false);
const [karafunChannel, setKarafunChannel] = useState('');
const [karafunConnected, setKarafunConnected] = useState(false);
const tvDisplay = useHostDisplayWindow(eventId, 'display');
const browserSidebarDisplay = useHostDisplayWindow(eventId, 'karafun-display');
const browserStageDisplay = useHostDisplayWindow(eventId, 'stage-display');
const [stageDisplay, setStageDisplay] = useState<{eventId: string; close: () => void} | null>(null);
const closeStageDisplay = browserStageDisplay.isOpen ? browserStageDisplay.close :
  stageDisplay?.eventId === eventId ? stageDisplay.close : undefined;
function openStageDisplay() {
  setStageControlRequested(true);
  if ((window as any).stagevotesDesktop?.isDesktop) {
    window.open(`/stage-display/${eventId}`, '_blank', 'noopener,noreferrer');
  } else {
    browserStageDisplay.open();
  }
}
const [karafunDisplayOpen, setKarafunDisplayOpen] = useState(false);

const [
  karafunQueueSynced,
  setKarafunQueueSynced,
] = useState(false);

const [
  rememberedSingerNames,
  setRememberedSingerNames,
] = useState<string[]>([]);

const [
  showSingerSuggestions,
  setShowSingerSuggestions,
] = useState(false);

const [
  karafunConnecting,
  setKarafunConnecting,
] = useState(false);

const [
  karafunConnectionError,
  setKarafunConnectionError,
] = useState('');

const [
  karafunPlayerOnline,
  setKarafunPlayerOnline,
] = useState(false);

const [
  karafunQueueItems,
  setKarafunQueueItems,
] = useState<any[]>([]);

const breakMusicRef = useRef<BreakMusicHandle | null>(null);
const breakMusicPlayRequestRef = useRef(false);
const [karafunPlaybackState, setKarafunPlaybackState] =
  useState<number | null>(null);
const [performanceTimerError,setPerformanceTimerError]=useState('');
const timerStartsInFlight=useRef(new Set<string>());
async function markPlaybackStarted(expectedId?:string){
 const id=expectedId||currentPerformanceRef.current?.id;
 if(!event||!id||event.current_performance_id!==id||event.current_performance_started_at||event.is_show_ended||event.show_paused_at)return;
 const key=event.id+':'+id;
 if(timerStartsInFlight.current.has(key))return;
 timerStartsInFlight.current.add(key);setPerformanceTimerError('');
 try{const at=await startPerformanceTimer(supabase,event.id,id);if(at)setEvent(previous=>previous&&previous.id===event.id&&previous.current_performance_id===id?{...previous,current_performance_started_at:at}:previous);}
 catch{setPerformanceTimerError('Could not start the singer timer. Use Start timer to try again.');}
 finally{timerStartsInFlight.current.delete(key);}
}
const requestStageLyrics=useStageLyricsSignal(String(params.eventId||''));
useEffect(()=>{if(karafunPlaybackState===4){requestStageLyrics();void markPlaybackStarted();}},[karafunPlaybackState,requestStageLyrics]);

const [karafunPlaybackSinger, setKarafunPlaybackSinger] =
  useState('');
const [karafunControlPending, setKarafunControlPending] = useState<'pause' | 'skip' | null>(null);
const [karafunControlError, setKarafunControlError] = useState('');
const karafunControlRef = useRef<{kind:'pause'|'skip';previousItemId:string|null;expectedItemId?:string}|null>(null);
const karafunControlBusyRef = useRef(false);
const karaFunLoadedItemIdRef = useRef<string | null>(null);
const karafunControlTimerRef = useRef<ReturnType<typeof setTimeout>|null>(null);
useEffect(() => () => {
 if (karafunControlTimerRef.current) clearTimeout(karafunControlTimerRef.current);
 karafunControlRef.current=null;
 karafunControlBusyRef.current=false;
}, [eventId]);

function finishKaraFunControl() {
 if (karafunControlTimerRef.current) clearTimeout(karafunControlTimerRef.current);
 karafunControlTimerRef.current=null;
 karafunControlRef.current=null;
 karafunControlBusyRef.current=false;
 setKarafunControlPending(null);
}

const [karafunPlayPending, setKarafunPlayPending] =
  useState(false);
const stageBreakState=useRef(initialBreakMusicState);
useEffect(()=>{
 const previous=stageBreakState.current;
 const next=updateBreakMusicState(previous,karafunConnected&&karafunPlayerOnline,karafunPlaybackState);
 stageBreakState.current=next;
 if(!next.between||previous.between||karafunPlayPending||event?.is_show_ended)return;
 const timer=window.setTimeout(()=>requestStageLyrics('between'),1200);
 return()=>window.clearTimeout(timer);
},[karafunConnected,karafunPlayerOnline,karafunPlaybackState,karafunPlayPending,event?.is_show_ended,requestStageLyrics]);

const [karafunPlayError, setKarafunPlayError] =
  useState('');
const karafunPlayTimeoutRef =
  useRef<ReturnType<typeof setTimeout> | null>(null);

const [
  karafunAutoAdvance,
  setKarafunAutoAdvance,
] = useState(true);

const [
  karafunSentPerformanceIds,
  setKarafunSentPerformanceIds,
] = useState<Set<string>>(new Set());

const karafunSocketRef = useRef<WebSocket | null>(null);
const karaFunConnectionAttemptRef = useRef<ReturnType<typeof createKaraFunConnectionAttempt> | null>(null);

const karafunSendingPerformanceIdsRef =
  useRef<Set<string>>(new Set());

const karaFunIntentionallyClosedSocketsRef =
  useRef<WeakSet<WebSocket>>(new WeakSet());

const karaFunLastAutoAdvancedItemIdRef =
  useRef<string | null>(null);

const karaFunCurrentItemIdRef =
  useRef<string | null>(null);

const karaFunCurrentSingerRef =
  useRef('');

const karaFunCurrentTitleRef =
  useRef('');

const karaFunAutoAdvancingRef =
  useRef(false);

const karaFunRecoveringRef =
  useRef(false);

const karaFunRecoveryStatusSeenRef =
  useRef(false);

const karaFunRecoveryQueueSeenRef =
  useRef(false);

const karaFunRecoveryBaselineSetRef =
  useRef(false);

const karaFunRecoveryNeedsAdvanceRef =
  useRef(false);

const karaFunSuppressNextAutoAdvanceRef =
  useRef(false);

const karaFunPendingSkipAdvanceRef =
  useRef<string | null>(null);

const karaFunQueueSyncInFlightRef =
  useRef(false);

const karaFunSkipNextSentRef =
  useRef(false);

const karaFunReconnectTimerRef =
  useRef<ReturnType<typeof setTimeout> | null>(
    null
  );

const karaFunReconnectAttemptsRef =
  useRef(0);

const karaFunManualDisconnectRef =
  useRef(false);

const nextSingerRef =
  useRef<((automatic?: boolean) => Promise<void>) | null>(null);

const advanceInFlightRef = useRef(false);
const [pendingKaraFunAdvanceId, setPendingKaraFunAdvanceId] = useState<string | null>(null);

const currentPerformanceRef =
  useRef<PerformanceRow | null>(null);

const rotatedQueueRef =
  useRef<PerformanceRow[]>([]);

const [welcomeAccountId, setWelcomeAccountId] =
  useState<string | null>(null);
const [welcomeDisplayOpened, setWelcomeDisplayOpened] =
  useState(false);

const [welcomeAudienceOpened, setWelcomeAudienceOpened] =
  useState(false);

const [welcomeSingerAdded, setWelcomeSingerAdded] =
  useState(false);

const [welcomeProgressLoaded, setWelcomeProgressLoaded] =
  useState(false);

 const [olympicScoring, setOlympicScoring] = useState(false);
const [watchdogNow,setWatchdogNow]=useState(Date.now());
const watchdogSnapshotRef=useRef({signature:'',since:Date.now()});
const watchdogFixBusyRef=useRef(false);
useEffect(()=>{
 const timer=setInterval(()=>setWatchdogNow(Date.now()),15000);
 return()=>clearInterval(timer);
},[eventId]);

const [judgeCountDraft, setJudgeCountDraft] = useState('');
const [judgeSessions, setJudgeSessions] = useState<{device_id: string; judge_name: string; last_seen_at: string}[]>([]);
const [judgeNotes, setJudgeNotes] = useState<{performance_id: string; device_id: string; judge_name: string; note: string; submitted_at: string}[]>([]);
const [judgePanelAvailable, setJudgePanelAvailable] = useState(false);
const [judgePanelTime, setJudgePanelTime] = useState(Date.now());

useEffect(() => {
  if (!eventId) return;
  let active = true;
  async function refreshJudges() {
    const [sessions, notes] = await Promise.all([
      supabase.from('judge_sessions').select('device_id,judge_name,last_seen_at').eq('event_id', eventId).order('created_at'),
      supabase.from('judge_ballot_notes').select('performance_id,device_id,judge_name,note,submitted_at').eq('event_id', eventId).order('submitted_at')
    ]);
    if (!active) return;
    setJudgePanelTime(Date.now());
    setJudgePanelAvailable(!sessions.error && !notes.error);
    if (!sessions.error) setJudgeSessions(sessions.data || []);
    if (!notes.error) setJudgeNotes(notes.data || []);
  }
  refreshJudges();
  const timer = setInterval(refreshJudges, 5000);
  return () => { active = false; clearInterval(timer); };
}, [eventId]);

const [savingJudgeCount, setSavingJudgeCount] = useState(false);
const [savingNoteSharing, setSavingNoteSharing] = useState(false);
const [noteSharingMessage, setNoteSharingMessage] = useState('');
const [judgeCountMessage, setJudgeCountMessage] = useState('');

 const [
  expectedTournamentJudges,
  setExpectedTournamentJudges,
] = useState<number | null>(null);
  
 const voteUrl = typeof window!=='undefined'?venueAudienceLink(window.location.origin,eventId,event?.venue_id,'vote',staticJudgeQr):'';
 const signupUrl = typeof window!=='undefined'?venueAudienceLink(window.location.origin,eventId,event?.venue_id,'signup',staticSignupQr):'';
 const peoplesChoiceUrl = typeof window!=='undefined'?venueAudienceLink(window.location.origin,eventId,event?.venue_id,'people',staticPeopleQr):'';

const checkinUrl =
  typeof window !== 'undefined'
    ? `${window.location.origin}/checkin/${eventId}`
    : '';

  useEffect(() => {
  if (!eventId) return;

  try {
    const saved = window.localStorage.getItem(
      `stagevotes_welcome_progress_${eventId}`
    );

    if (saved) {
      const progress = JSON.parse(saved);

      setWelcomeDisplayOpened(
        progress.displayOpened === true
      );

      setWelcomeAudienceOpened(
        progress.audienceOpened === true
      );

      setWelcomeSingerAdded(
        progress.singerAdded === true
      );
    }
  } catch (error) {
    console.error(
      'Could not restore welcome progress:',
      error
    );
  } finally {
    setWelcomeProgressLoaded(true);
  }
}, [eventId]);

useEffect(() => {
  const desktop = (window as any).stagevotesDesktop;

  if (!desktop) {
    return;
  }

  let unsubscribe: (() => void) | undefined;

  void desktop
    .getKarafunDisplayState?.()
    .then((isOpen: boolean) => {
      setKarafunDisplayOpen(Boolean(isOpen));
    });

  if (desktop.onKarafunDisplayState) {
    unsubscribe = desktop.onKarafunDisplayState(
      (isOpen: boolean) => {
        setKarafunDisplayOpen(Boolean(isOpen));
      }
    );
  }

  return () => {
    unsubscribe?.();
  };
}, []);

useEffect(() => {
  if (!eventId || !welcomeProgressLoaded) {
    return;
  }

  window.localStorage.setItem(
    `stagevotes_welcome_progress_${eventId}`,
    JSON.stringify({
      displayOpened: welcomeDisplayOpened,
      audienceOpened: welcomeAudienceOpened,
      singerAdded: welcomeSingerAdded,
    })
  );
}, [
  eventId,
  welcomeProgressLoaded,
  welcomeDisplayOpened,
  welcomeAudienceOpened,
  welcomeSingerAdded,
]);

 useEffect(() => {
  if (
    (event as any)?.tournament_event_id
  ) {
    loadTournamentJudgeCount();
  }
}, [
  (event as any)?.tournament_event_id,
]); 

useEffect(() => {

    void loadAll();

    const channel = supabase
      .channel(`host-${eventId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'events', filter: `id=eq.${eventId}` },
        loadEvent
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'performances', filter: `event_id=eq.${eventId}` },
        loadAll
      )
      .on(
  'postgres_changes',
  { event: '*', schema: 'public', table: 'votes', filter: `event_id=eq.${eventId}` },
  loadAll
)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'votes', filter: `event_id=eq.${eventId}` },
        loadAll
      )
      .on(
  'postgres_changes',
  { event: '*', schema: 'public', table: 'peoples_choice_votes', filter: `event_id=eq.${eventId}` },
  loadPeoplesChoice
)
     .on(
  'postgres_changes',
  { event: '*', schema: 'public', table: 'event_checkins', filter: `event_id=eq.${eventId}` },
  loadCheckins
)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'singer_recovery_requests',
          filter: `event_id=eq.${eventId}`,
        },
        loadSingerRecoveryRequests
      )
      .subscribe();

const interval = setInterval(() => {
  if (!showSingerSignup) {
    loadAll();
  }
}, 3000);

    return () => {
  clearInterval(interval);
  supabase.removeChannel(channel);
};
    
  }, [eventId, router, showSingerSignup]);

async function loadAll() {
  await Promise.all([
    loadEvent(),
    loadPerformances(),
    loadPeoplesChoice(),
    loadVotes(),
    loadCategories(),
    loadCheckins(),
    loadRememberedSingerNames(),
    loadSingerRecoveryRequests(),
  ]);
}

async function loadSingerRecoveryRequests() {
  const { data, error } = await supabase
    .from('singer_recovery_requests')
    .select(`
      id,
      requested_name,
      requested_device_id,
      singer_profile_id,
      status,
      created_at
    `)
    .eq('event_id', eventId)
    .eq('status', 'pending')
    .order('created_at', {
      ascending: true,
    });

  if (error) {
    // The migration may not have been applied yet.
    console.debug(
      'Singer recovery requests unavailable:',
      error.message
    );
    return;
  }

  setSingerRecoveryRequests(data || []);
}

async function resolveSingerRecovery(
  request: any,
  approve: boolean
) {
  const accountId = await getMyAccountId();

  if (!accountId) return;

  if (approve) {
    const normalizedName = request.requested_name
      .trim()
      .replace(/\s+/g, ' ')
      .toLowerCase();

    const matchingIds = performances
      .filter(
        (performance) =>
          performance.singer_name
            .trim()
            .replace(/\s+/g, ' ')
            .toLowerCase() === normalizedName
      )
      .map((performance) => performance.id);

    if (matchingIds.length === 0) {
      alert(
        `No songs were found for ${request.requested_name}.`
      );
      return;
    }

    const identityUpdate: Record<string, string> = {
      device_id: request.requested_device_id,
    };

    if (request.singer_profile_id) {
      identityUpdate.singer_profile_id =
        request.singer_profile_id;
    }

    const { error: performanceError } =
      await supabase
        .from('performances')
        .update(identityUpdate)
        .in('id', matchingIds)
        .eq('event_id', eventId)
        .eq('account_id', accountId);

    if (performanceError) {
      alert(performanceError.message);
      return;
    }
  }

  const { error } = await supabase
    .from('singer_recovery_requests')
    .update({
      status: approve ? 'approved' : 'rejected',
      resolved_at: new Date().toISOString(),
    })
    .eq('id', request.id)
    .eq('event_id', eventId);

  if (error) {
    alert(error.message);
    return;
  }

  await loadSingerRecoveryRequests();
  await loadPerformances();
}

async function loadCheckins() {
  const { count, error } = await supabase
    .from('event_checkins')
    .select('*', { count: 'exact', head: true })
    .eq('event_id', eventId);

  if (error) {
  console.error(error);
  return false;
}

  setCheckinCount(count || 0);
}
  
function copyLink(label: string, url: string) {
  navigator.clipboard.writeText(url);
  setCopiedLink(label);

  setTimeout(() => {
    setCopiedLink('');
  }, 2000);
}
  
function downloadQR(url: string, filename: string) {
  const canvas = document.createElement('canvas');
  const size = 1200;
  const margin = 80;

  canvas.width = size;
  canvas.height = size;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, size, size);

 const img = new Image();
img.crossOrigin = 'anonymous';
  img.onload = () => {
    ctx.drawImage(img, margin, margin, size - margin * 2, size - margin * 2);

    const link = document.createElement('a');
    link.download = filename;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

 img.src = `https://api.qrserver.com/v1/create-qr-code/?size=1000x1000&format=png&data=${encodeURIComponent(url)}`;
}

async function getMyAccountId() {
  const { data: userData, error: authError } = await supabase.auth.getUser();

  if (!userData.user || authError) {
    const signedOut = authError?.name === 'AuthSessionMissingError' ||
      authError?.code === 'session_not_found' || authError?.code === 'refresh_token_not_found';
    if (signedOut && loadedHostEvent.current !== eventId) {
      router.replace(hostLoginHref);
    } else {
      setHostAccessNotice(signedOut
        ? { text: 'Your sign-in expired. Sign in again to resume show controls.', signIn: true }
        : { text: 'StageVotes couldn’t verify your sign-in. Retrying…' });
    }
    return null;
  }

  const { data: accountUser, error } = await supabase
    .from('account_users')
    .select('account_id')
    .eq('user_id', userData.user.id)
    .single();

  if (error || !accountUser) {
    setHostAccessNotice({ text: error && error.code !== 'PGRST116'
      ? 'StageVotes couldn’t load your host account. Retrying…'
      : 'This login doesn’t have a host account. Sign in with your host login.', signIn: !error || error.code === 'PGRST116' });
    return null;
  }

  setAccountId(accountUser.account_id);
  return accountUser.account_id;
}
  
  async function loadEvent() {
  const accountId = await getMyAccountId();
  if (!accountId) return;

const { data: accountData, error: accountError } = await supabase
  .from('accounts')
  .select('*')
  .eq('id', accountId)
  .single();

  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('id', eventId)
    .eq('account_id', accountId)
    .single();

  if (accountError || error || !accountData || !data) {
    setHostAccessNotice({ text: error?.code === 'PGRST116'
      ? 'StageVotes couldn’t find this show for your host account. Checking again…'
      : 'StageVotes couldn’t refresh the show. Retrying…' });
    return;
  }

  const venueAccount = await settingsForVenue(supabase, accountData, data.venue_id, accountId, eventId);
  loadedHostEvent.current = eventId;
  setHostAccessNotice(null);
setAccountLoaded(true);

if (venueAccount) {
  setAccount(venueAccount);

  setWelcomeAccountId(venueAccount.id);

  setKarafunChannel(
  venueAccount.singa_enabled ? '' : (venueAccount.karafun_channel || '')
);

  if (!venueAccount.has_seen_host_welcome) {
    setShowFirstWelcome(true);
  }
}

  setStaticSignupQr(venueAccount.static_signup_qr ?? true);
  setStaticJudgeQr(venueAccount.static_judge_qr ?? true);
  setStaticPeopleQr(venueAccount.static_people_qr ?? true);
  setEvent(data);
}

async function dismissFirstWelcome() {
  if (!welcomeAccountId) {
    setShowFirstWelcome(false);
    return;
  }

  // Hide it immediately so the UI feels responsive.
  setShowFirstWelcome(false);

  const { error } = await supabase
    .from('accounts')
    .update({
      has_seen_host_welcome: true,
    })
    .eq('id', welcomeAccountId);

  if (error) {
    console.error(
      'Unable to dismiss welcome card:',
      error
    );

    // Restore it if the update failed.
    setShowFirstWelcome(true);

    alert(
      'We could not save your preference. Please try again.'
    );
  }
}

async function endShow() {
  const judgingEnabled =
    event?.judging_enabled === true;

  const confirmationMessage = judgingEnabled
    ? 'End the show and view the results?'
    : 'End this show? This will close the show and mark it complete.';

  if (!confirm(confirmationMessage)) {
    return;
  }

  const accountId = await getMyAccountId();

  if (!accountId) {
    return;
  }

  if (olympicScoring || (event as any)?.competition_mode === 'tournament') {
    const { error } = await supabase.rpc('validate_olympic_event', { p_event_id: eventId });
    if (error) { alert(error.message); return; }
  }

  const judgeWinner = leaderboard[0];
  const peoplesChoiceWinner =
    peoplesChoiceResults[0];

  const uniqueSingerCount = new Set(
    performances.map((performance) =>
      performance.singer_name
        .trim()
        .toLowerCase()
    )
  ).size;

  const totalPeopleVotes =
    peoplesChoiceResults.reduce(
      (sum, singer) => sum + singer.votes,
      0
    );

  const { error: resultError } =
    await supabase
      .from('event_results')
      .upsert(
        {
          event_id: eventId,
          account_id: accountId,
          venue_id: event?.venue_id || null,
          event_name: event?.name || null,
          venue_name: event?.venue || null,

          judge_winner_name: judgingEnabled
            ? judgeWinner?.singer_name || null
            : null,

          judge_score: judgingEnabled
            ? judgeWinner?.averageScore || null
            : null,

          peoples_choice_name:
            peoplesChoiceWinner?.singer_name ||
            null,

          peoples_choice_votes:
            peoplesChoiceWinner?.votes || 0,

          total_performers:
            uniqueSingerCount,

          total_judge_votes: judgingEnabled
            ? judgeBallotCount
            : 0,

          total_people_votes:
            totalPeopleVotes,

          finished_at:
            new Date().toISOString(),
        },
        {
          onConflict: 'event_id',
        }
      );

  if (resultError) {
    console.error(
      'Unable to save event results:',
      resultError
    );

    alert(
      `Results could not be saved: ${resultError.message}`
    );

    return;
  }

  const finalPerformanceId =
  event?.current_performance_id;

if (finalPerformanceId) {
  const { error: finalPerformanceError } =
    await supabase
      .from('performances')
      .update({
        status: 'completed',
      })
      .eq('id', finalPerformanceId)
      .eq('event_id', eventId)
      .eq('account_id', accountId);

  if (finalPerformanceError) {
    console.error(
      'Unable to complete final performance:',
      finalPerformanceError
    );

    alert(
      `The final singer could not be completed: ${finalPerformanceError.message}`
    );

    return;
  }
}

  const {
    data: endedEvent,
    error: endError,
  } = await supabase
    .from('events')
    .update({
  is_voting_open: false,
  is_show_ended: true,
  current_performance_id: null,
  current_performance_started_at: null,
})
    .eq('id', eventId)
    .eq('account_id', accountId)
    .select('id, is_show_ended')
    .maybeSingle();

  if (endError) {
    console.error(
      'Unable to end show:',
      endError
    );

    alert(
      `The show could not be ended: ${endError.message}`
    );

    return;
  }

  if (!endedEvent) {
    alert(
      'The show was not updated. The event or account did not match.'
    );

    console.error({
      eventId,
      accountId,
      eventAccountId: event?.account_id,
    });

    return;
  }

  if (!endedEvent.is_show_ended) {
    alert(
      'The update completed, but the show is still marked active.'
    );

    return;
  }

const {
  data: processingResult,
  error: processingError,
} = await supabase.rpc(
  'process_completed_event',
  {
    p_event_id: eventId,
  }
);

if (processingError) {
  console.error(
    'Unable to process completed event:',
    processingError
  );

  alert(
    `The show ended, but results could not be finalized: ${processingError.message}`
  );
  return;
} else {
  console.log(
    'Completed event processing:',
    processingResult
  );

}

  await loadAll();

const isTournament =
  (event as any)?.competition_mode ===
  'tournament';

router.push(
  isTournament
    ? `/tournament-results/${eventId}`
    : judgingEnabled
    ? `/leaderboard/${eventId}`
    : '/history'
);
}
 
async function loadRememberedSingerNames() {
  const accountId = await getMyAccountId();

  if (!accountId) {
    return;
  }

  const { data, error } = await supabase
    .from('performances')
    .select('singer_name')
    .eq('account_id', accountId)
    .not('singer_name', 'is', null);

  if (error) {
    console.error(
      'Unable to load remembered singers:',
      error
    );

    return;
  }

  const names = Array.from(
    new Map(
      (data || [])
        .map((performance) =>
          performance.singer_name?.trim()
        )
        .filter(Boolean)
        .map((name) => [
          name!.toLowerCase(),
          name!,
        ])
    ).values()
  ).sort((a, b) =>
    a.localeCompare(b)
  );

  setRememberedSingerNames(names);
}

 const queueOrderSavingRef = useRef(false);
 const performanceLoadRevisionRef = useRef(0);

 async function loadPerformances() {
  if (queueOrderSavingRef.current) return;
  const revision = ++performanceLoadRevisionRef.current;
  const accountId = await getMyAccountId();
  if (!accountId) return;

  const { data, error } = await supabase
    .from('performances')
    .select(`
  *,
  singer_profiles (
    id,
    photo_url
  )
`)
    .eq('event_id', eventId)
    .eq('account_id', accountId)
    .order('queue_order', { ascending: true });

  if (error) {
    console.error(error.message);
    return false;
  }

  if (!queueOrderSavingRef.current && revision === performanceLoadRevisionRef.current) {
    setPerformances(data || []);
  }
}

async function loadPeoplesChoice() {
  const { data, error } = await supabase
  .from('peoples_choice_votes')
  .select('singer_name')
  .eq('event_id', eventId);

  if (error) {
    console.error(error.message);
    return false;
  }

  const counts: Record<string, number> = {};

  (data || []).forEach((vote) => {
    counts[vote.singer_name] = (counts[vote.singer_name] || 0) + 1;
  });

  const results = Object.entries(counts)
    .map(([singer_name, votes]) => ({
      singer_name,
      votes
    }))
    .sort((a, b) => b.votes - a.votes);

  setPeoplesChoiceResults(results);
}
  
 async function loadVotes() {
  const accountId = await getMyAccountId();
  if (!accountId) return;

  const { data, error } = await supabase
    .from('scoring_votes')
    .select('*')
    .eq('event_id', eventId)
    .eq('account_id', accountId);

  if (error) {
    console.error(error.message);
    return false;
  }

  setVotes(data || []);
}

async function manageBilling() {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    alert('Please sign in again to manage billing.');
    return;
  }

  const response = await fetch('/api/stripe/portal', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({})
  });

  const data = await response.json();

  if (data.url) {
    window.location.href = data.url;
  } else {
    alert(data.error || 'Unable to open billing portal');
  }
}
  
async function logout() {
  await supabase.auth.signOut()
  router.push('/login')
}
  
  async function loadCategories() {
  // Categories belong to the show. Older creation paths omit category.account_id;
  // filtering that optional field hides the scorecard and makes complete ballots
  // appear incomplete. Event scoping and existing RLS protect this read.
  const { data, error } = await supabase
    .from('vote_categories')
    .select('id, category_name')
    .eq('event_id', eventId);

  if (error) {
    console.error(error.message);
    return false;
  }

  setCategories(data || []);
}

const [selectedEditSingaVersion, setSelectedEditSingaVersion] = useState<SVSongOption | null>(null);
const [selectedSingaVersion, setSelectedSingaVersion] = useState<SVSongOption | null>(null);
const searchPickerSongs = useCallback(
  async (searchText: string) => {
    const term = searchText.trim();

    if (term.length < 2) {
      setPickerSongs([]);
      setPickerLoading(false);
      return;
    }

    setPickerLoading(true);

    try {
      if (account?.singa_enabled) { setPickerSongs(await searchSingaVersions(term)); return; }
      /*
       * If this venue has KaraFun configured,
       * use KaraFun as the authoritative catalog.
       */
      if (karafunChannel) {
        const response = await fetch(
          `https://www.karafun.com/${karafunChannel}/` +
            `?type=search` +
            `&q=${encodeURIComponent(term)}` +
            `&types=karaoke`
        );

        if (!response.ok) {
          throw new Error(
            `KaraFun search failed: ${response.status}`
          );
        }

        const data = await response.json();
        const eligibleSongs = await filterKaraFunSongs(
          eventId,
          (Array.isArray(data) ? data : []).slice(0, 100)
        );

        const results: SVSongOption[] =
          eligibleSongs
            .slice(0, 20)
            .map((result: any) => {
              const alreadyQueued =
                performances.some(
                  (performance) =>
                    performance.song_title
                      .trim()
                      .toLowerCase() ===
                      String(
                        result.title || ''
                      )
                        .trim()
                        .toLowerCase() &&
                    performance.status !==
                      'completed'
                );

              return {
                title: result.title || '',
                artist: result.artist || '',
                status: alreadyQueued
                  ? 'queued'
                  : 'available',

                // temporary extra metadata
                karafunSongId:
                  Number(result.songId) || null,
              } as SVSongOption & {
                karafunSongId: number | null;
              };
            });

        setPickerSongs(results);
        setPickerLoading(false);
        return;
      }

      const hostCatalog = await searchHostCatalog(eventId, term, 20);
      if (hostCatalog.configured) {
        setPickerSongs(hostCatalog.songs.map(song => ({ title: song.title, artist: song.artist, status: performances.some(performance => performance.status !== 'completed' && performance.song_title.trim().toLowerCase() === song.title.trim().toLowerCase()) ? 'queued' : 'available' })));
        return;
      }

      /*
       * No KaraFun configured:
       * fall back to the existing StageVotes catalog.
       */
      const { data, error } = await supabase
        .from('songs')
        .select('id, title, artist')
        .or(
          `title.ilike.%${term}%,artist.ilike.%${term}%`
        )
        .limit(20);

      if (error) {
        throw error;
      }

      const results: SVSongOption[] =
        (data || []).map((result) => {
          const alreadyQueued =
            performances.some(
              (performance) =>
                performance.song_title
                  .trim()
                  .toLowerCase() ===
                  result.title
                    .trim()
                    .toLowerCase() &&
                performance.status !==
                  'completed'
            );

          return {
            title: result.title,
            artist: result.artist || '',
            status: alreadyQueued
              ? 'queued'
              : 'available',
          };
        });

      setPickerSongs(results);
    } catch (error) {
      console.error(
        'Host song search failed:',
        error
      );

      setPickerSongs([]);
    } finally {
      setPickerLoading(false);
    }
  },
  [
    performances,
    account?.singa_enabled,
    karafunChannel,
    eventId,
  ]
);

  async function addPerformance(): Promise<boolean> {
  if (!singerName.trim() || !songTitle.trim()) {
    alert('Singer name and song title are required.');
    return false;
  }

// The host chooses the singer by name. Include songs
// that singer added on their own device or profile so a
// host-added song cannot reuse the same round.
const normalizedSingerName = singerName.trim().replace(/\s+/g, ' ').toLowerCase();
const singerExistingSongs = performances.filter(
  (performance: any) =>
    performance.singer_name
      ?.trim()
      .replace(/\s+/g, ' ')
      .toLowerCase() === normalizedSingerName
);

const singerHighestRound =
  singerExistingSongs.some(
    (performance: any) =>
      performance.status !== 'skipped'
  )
    ? Math.max(
        ...singerExistingSongs
          .filter(
            (performance: any) =>
              performance.status !== 'skipped'
          )
          .map(
            (performance: any) =>
              performance.round || 1
          )
      )
    : null;

const singerOriginalOrder =
  singerExistingSongs.length > 0
    ? Math.min(
        ...singerExistingSongs.map(
          (p: any) =>
            p.queue_order || 0
        )
      )
    : null;

const assignedRound = assignSignupRound(
  getRotationProgress(performances, event?.current_performance_id),
  singerOriginalOrder,
  singerHighestRound
);

let nextOrder: number;

if (singerOriginalOrder !== null) {
  // Existing singer keeps their permanent
  // rotation position.
  nextOrder = singerOriginalOrder;
} else {
  // Brand-new singer gets the next permanent
  // rotation slot for the entire show.
  const maxSingerOrder =
    performances.reduce(
      (max, p: any) =>
        Math.max(
          max,
          p.queue_order || 0
        ),
      0
    );

  nextOrder = maxSingerOrder + 1;
}

const accountId = await getMyAccountId();
if (!accountId) return false;

const { error } = await supabase.from('performances').insert({
  event_id: eventId,
  account_id: accountId,
    singer_name: singerName.trim(),

  duet_partner_name:
    duetPartnerName.trim() || null,

  song_title: songTitle.trim(),
  artist: artist.trim(),
  performance_note:
    performanceNote.trim() || null,

  singa_song_id: selectedSingaVersion?.title === songTitle && selectedSingaVersion?.artist === artist ? selectedSingaVersion.singaSongId : null,
  singa_variant_id: selectedSingaVersion?.title === songTitle && selectedSingaVersion?.artist === artist ? selectedSingaVersion.singaVariantId : null,
  karafun_song_id:
    selectedKaraFunSongId,

  karafun_title:
    selectedKaraFunSongId
      ? selectedKaraFunTitle
      : null,

  karafun_artist:
    selectedKaraFunSongId
      ? selectedKaraFunArtist
      : null,

  queue_order: nextOrder,
  round: assignedRound
});

if (error) {
  alert(error.message);
  return false;
}

    setSingerName('');
    setDuetPartnerName('');
    setSongTitle('');
    setArtist('');
    setPerformanceNote('');
    setPickerSongs([]);
    setSelectedSingaVersion(null);
    setSelectedKaraFunSongId(null);
setSelectedKaraFunTitle('');
setSelectedKaraFunArtist('');
setShowManualSongFields(false);
    await loadPerformances();

    return true;
  }

  async function setCurrent(performanceId: string) {
    const { error } = await supabase
      .from('events')
    .update({
  current_performance_id: performanceId,
  current_performance_started_at:
    null,
  is_voting_open: false,
})
      .eq('id', eventId);

    if (error) {
      alert(error.message);
      return false;
    }

    await loadAll();
  }

async function newShow() {
  if (
    !confirm(
      'Start a new show? This event will be archived.'
    )
  ) return;

  await supabase
    .from('events')
    .update({
      is_archived: true,
      is_show_ended: true
    })
    .eq('id', eventId);

  window.location.href = '/';
}
  
function isTournamentPerformanceReady(
  performance: any
) {
  const isTournament =
    (event as any)?.competition_mode ===
    'tournament';

  if (!isTournament) {
    return true;
  }

  return Boolean(
    performance.checked_in_at &&
    performance.song_title?.trim()
  );
}

  async function connectKaraFun() {
  finishKaraFunControl();
  setKarafunControlError('');
  karaFunManualDisconnectRef.current = false;

  if (karaFunReconnectTimerRef.current) {
    clearTimeout(karaFunReconnectTimerRef.current);
    karaFunReconnectTimerRef.current = null;
  }

  if (!karafunChannel) {
    setKarafunConnected(false);
    setKarafunConnectionError(
      'No KaraFun channel is saved for this show. Open KaraFun settings for this show below, save the remote link, then refresh and connect.'
    );
    return;
  }

  if (
    karafunSocketRef.current &&
    karafunSocketRef.current.readyState === WebSocket.OPEN &&
    karafunConnected && karafunPlayerOnline
  ) {
    return;
  }

  karaFunLoadedItemIdRef.current = null;
  karaFunConnectionAttemptRef.current?.cancel();

  // Retire any half-closed socket before reconnecting.
  // Its eventual onclose must not clear the fresh socket.
  const staleSocket = karafunSocketRef.current;

  if (staleSocket) {
    karaFunIntentionallyClosedSocketsRef.current.add(
      staleSocket
    );
    karafunSocketRef.current = null;

    if (
      staleSocket.readyState === WebSocket.OPEN ||
      staleSocket.readyState === WebSocket.CONNECTING
    ) {
      staleSocket.close();
    }
  }

  karaFunQueueSyncInFlightRef.current = false;
  karafunSendingPerformanceIdsRef.current.clear();

karaFunRecoveringRef.current = true;

karaFunRecoveryStatusSeenRef.current =
  false;

karaFunRecoveryQueueSeenRef.current =
  false;

karaFunRecoveryBaselineSetRef.current =
  false;

karaFunRecoveryNeedsAdvanceRef.current =
  false;

  setKarafunConnecting(true);
  setKarafunConnected(false);
  setKarafunConnectionError('');
  setKarafunPlaybackState(null);
  setKarafunPlaybackSinger('');
  setKarafunPlayPending(false);
  setKarafunPlayError('');
  if (karafunPlayTimeoutRef.current) {
    clearTimeout(karafunPlayTimeoutRef.current);
    karafunPlayTimeoutRef.current = null;
  }

  const connectionAttempt = createKaraFunConnectionAttempt(() => {
    disconnectKaraFun();
    setKarafunConnectionError('KaraFun did not respond in time. Bring KaraFun to the front, confirm its remote control is enabled, then click Connect to try a fresh connection.');
  });
  karaFunConnectionAttemptRef.current = connectionAttempt;

  try {
    const response = await fetch(
      `https://www.karafun.com/${karafunChannel}/`,
      {
        cache: 'no-store',
        signal: connectionAttempt.signal,
      }
    );

    if (!response.ok) {
      throw new Error(
        `KaraFun returned ${response.status}`
      );
    }

    const html = await response.text();

    if (!connectionAttempt.isActive()) return;

    const socketMatch =
      html.match(/"kcs_url":\s*"([^"]+)"/);

    if (!socketMatch) {
      throw new Error(
        'KaraFun’s remote link isn’t ready. Open Remote Control in KaraFun and check that it’s enabled. If it’s already on, turn it off and back on, then click Connect here. If the link changed, update it in KaraFun settings for this show and reload this page.'
      );
    }

    const socketUrl =
      socketMatch[1].replaceAll('\\/', '/');

    const ws = new WebSocket(
      socketUrl,
      'kcpj~v3+emuping'
    );

    karafunSocketRef.current = ws;

    ws.onopen = () => {
      if (!connectionAttempt.isActive() || karafunSocketRef.current !== ws) return;
      console.log(
        'KaraFun socket connected.'
      );
    };

    ws.onmessage = (event) => {
      if (!connectionAttempt.isActive() || karafunSocketRef.current !== ws) return;
      let message;

try {
  message = JSON.parse(event.data);
} catch {
  return;
}

console.log(
  '🔥 KARAFUN RAW MESSAGE:',
  message
);

      if (
        message.type ===
        'core.AuthenticatedEvent'
      ) {
        const bridgeUsername =
          `STAGEVOTES-${Date.now()}`;

        ws.send(
          JSON.stringify({
            id: 1,
            type:
              'remote.UpdateUsernameRequest',
            payload: {
              username: bridgeUsername,
            },
          })
        );

        // Authentication confirms the relay; wait for the desktop player too.
        setKarafunConnecting(true);
setKarafunConnectionError('');
setKarafunConnected(true);
setKarafunPlayerOnline(false);

        console.log(
          'StageVotes KaraFun bridge authenticated.'
        );

  karaFunReconnectAttemptsRef.current = 0;

if (karaFunReconnectTimerRef.current) {
  clearTimeout(
    karaFunReconnectTimerRef.current
  );

  karaFunReconnectTimerRef.current = null;
}

console.log(
  '✅ KaraFun reconnect state reset.'
);

        return;
      }

if (message.type === 'remote.QueueEvent') {
  const items =
    message.payload?.queue?.items || [];

  const karaFunEntries = items.map(
  (item: any, index: number) => ({
    queueItemId: item.id,
    index,

    singer:
      item.song?.options?.singer
        ?.trim()
        .toLowerCase() || '',

    title:
      item.song?.title
        ?.trim()
        .toLowerCase() || '',
  })
);

setKarafunQueueItems(karaFunEntries);

karaFunRecoveryQueueSeenRef.current = true;

/*
 * If StageVotes already has a current singer,
 * recovery cannot finish until KaraFun has
 * given us a real playing-song baseline.
 */
const queueRecoveryHasRequiredBaseline =
  !currentPerformanceRef.current ||
  karaFunRecoveryBaselineSetRef.current;

if (
  karaFunRecoveringRef.current &&
  karaFunRecoveryStatusSeenRef.current &&
  queueRecoveryHasRequiredBaseline
) {
  karaFunRecoveringRef.current = false;

  console.log(
    '✅ KaraFun recovery complete — status, queue, and baseline received.'
  );

  karaFunQueueSyncInFlightRef.current =
    false;

  setKarafunQueueSynced(false);

  setTimeout(() => {
    setKarafunQueueSynced(true);
  }, 100);
}

  setKarafunSentPerformanceIds(() => {
  const next = new Set<string>();

  performances.forEach((performance) => {
       const singer =
      getKaraFunSingerName(
        performance
      )
        .trim()
        .toLowerCase();

    const title =
      performance.song_title
        ?.trim()
        .toLowerCase();

    const actuallyInKaraFun =
      karaFunEntries.some(
        (entry: any) =>
          entry.singer === singer &&
          entry.title === title
      );

    if (actuallyInKaraFun) {
      next.add(performance.id);
    }
  });

  return next;
});

  setKarafunQueueSynced(true);

  return;
}

if (message.type === 'remote.StatusEvent') {
  connectionAttempt.complete();
  setKarafunConnecting(false);
  setKarafunPlayerOnline(true);
  setKarafunConnectionError('');

  const status =
    message.payload?.status;

  const karaFunState =
    status?.state;

  setKarafunPlaybackState(
    typeof karaFunState === 'number' ? karaFunState : null
  );
  setKarafunPlaybackSinger(
    status?.current?.song?.options?.singer || ''
  );
  if (karaFunState === 4 && karafunPlayTimeoutRef.current) {
    clearTimeout(karafunPlayTimeoutRef.current);
    karafunPlayTimeoutRef.current = null;
    setKarafunPlayPending(false);
    setKarafunPlayError('');
  }

  const karaFunCurrentId =
    status?.current?.id || null;
  const control = karafunControlRef.current;
  if (status) karaFunLoadedItemIdRef.current = karaFunCurrentId;
  if (control && ((control.kind === 'pause' && karaFunState === 5) ||
      (control.kind === 'skip' && karaFunState === 3 && karaFunCurrentId &&
        karaFunCurrentId !== control.previousItemId && karaFunCurrentId === control.expectedItemId))) {
    if (control.kind === 'pause') finishKaraFunControl();
    setKarafunControlError('');
  }

  const karaFunSinger =
    status?.current?.song
      ?.options?.singer || '';

  const karaFunTitle =
    status?.current?.song
      ?.title || '';

  console.log(
  '🧭 KaraFun recovery status:',
  {
    recovering:
      karaFunRecoveringRef.current,
    state: karaFunState,
    currentId: karaFunCurrentId,
    singer: karaFunSinger,
    title: karaFunTitle,
    baselineSet:
      karaFunRecoveryBaselineSetRef.current,
    statusSeen:
      karaFunRecoveryStatusSeenRef.current,
    queueSeen:
      karaFunRecoveryQueueSeenRef.current,
  }
);

  karaFunCurrentSingerRef.current =
  karaFunSinger.trim().toLowerCase();

karaFunCurrentTitleRef.current =
  karaFunTitle.trim().toLowerCase();

/*
 * Fresh KaraFun status is authoritative.
 * Replace any current-item ID we preserved
 * during a disconnect.
 */

/*
 * During recovery, establish the currently
 * playing KaraFun song BEFORE recovery can
 * be declared complete.
 */
if (
  karaFunRecoveringRef.current &&
  !karaFunRecoveryBaselineSetRef.current &&
  karaFunCurrentId &&
  karaFunSinger &&
  karaFunTitle
) {
  karaFunCurrentItemIdRef.current =
    karaFunCurrentId;

  karaFunRecoveryBaselineSetRef.current =
    true;

  const normalize = (
  value?: string | null
) =>
  (value || '')
    .trim()
    .toLowerCase()
    .replace(/[“”"']/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const recoveryCurrent =
  currentPerformanceRef.current;

const recoveryQueue =
  rotatedQueueRef.current;

const recoveryExpectedNext =
  recoveryQueue.find(
    (performance) =>
      performance.id !==
        recoveryCurrent?.id &&
      performance.status !==
        'completed' &&
      performance.status !==
        'skipped'
  ) || null;

const recoveredOnStageVotesCurrent =
  Boolean(
    recoveryCurrent &&
    normalize(karaFunSinger) ===
      normalize(
                getKaraFunSingerName(
          recoveryCurrent
        )
      ) &&
    normalize(karaFunTitle) ===
      normalize(
        recoveryCurrent.song_title
      )
  );

const recoveredOnExpectedNext =
  Boolean(
    recoveryExpectedNext &&
    normalize(karaFunSinger) ===
      normalize(
                getKaraFunSingerName(
          recoveryExpectedNext
        )
      ) &&
    normalize(karaFunTitle) ===
      normalize(
        recoveryExpectedNext.song_title
      )
  );

karaFunRecoveryNeedsAdvanceRef.current =
  Boolean(
    recoveryCurrent &&
    !recoveredOnStageVotesCurrent &&
    recoveredOnExpectedNext
  );

  console.log(
    '🛡️ KaraFun recovery baseline established:',
    karaFunSinger,
    karaFunTitle,
    karaFunCurrentId
  );
}

// A fresh idle status is also a baseline. Otherwise an empty player and
// a selected StageVotes singer can wait on each other indefinitely.
if (
  karaFunRecoveringRef.current &&
  !status?.current &&
  typeof karaFunState === 'number' &&
  karaFunState !== 4 &&
  karaFunState !== 5
) {
  karaFunCurrentItemIdRef.current = null;
  karaFunRecoveryBaselineSetRef.current = true;
  karaFunRecoveryNeedsAdvanceRef.current = false;
}

karaFunRecoveryStatusSeenRef.current = true;

const recoveryHasRequiredBaseline =
  !currentPerformanceRef.current ||
  karaFunRecoveryBaselineSetRef.current;

if (
  karaFunRecoveringRef.current &&
  karaFunRecoveryQueueSeenRef.current &&
  recoveryHasRequiredBaseline
) {
  karaFunRecoveringRef.current = false;

  if (
  karaFunRecoveryNeedsAdvanceRef.current
) {
  const advanceSinger =
    nextSingerRef.current;

  if (advanceSinger) {
    console.log(
      '🔄 KaraFun advanced while disconnected — catching StageVotes up.'
    );

    karaFunRecoveryNeedsAdvanceRef.current =
      false;

    void advanceSinger(true);

    return;
  }
}

  console.log(
    '✅ KaraFun recovery complete — status, queue, and baseline received.'
  );

  karaFunQueueSyncInFlightRef.current =
    false;

  setKarafunQueueSynced(false);

  setTimeout(() => {
    setKarafunQueueSynced(true);
  }, 100);
}

  if (
    karaFunState !== 3 ||
    !karaFunCurrentId
  ) {
    return;
  }

  const previousPlayingId =
    karaFunCurrentItemIdRef.current;

  if (!previousPlayingId) {
  karaFunCurrentItemIdRef.current =
    karaFunCurrentId;

  console.log(
    'KaraFun playing:',
    karaFunSinger,
    karaFunTitle
  );

  /*
   * We now know which KaraFun song is truly
   * CURRENT. The QueueEvent may have arrived
   * before this StatusEvent, so force one
   * fresh queue read. That lets normal sync
   * populate the StageVotes UP NEXT singer.
   */
  const socket =
    karafunSocketRef.current;

  if (
    socket &&
    socket.readyState === WebSocket.OPEN
  ) {
    karaFunQueueSyncInFlightRef.current =
      false;
  }

  return;
}

  if (
    previousPlayingId === karaFunCurrentId
  ) {
    return;
  }

  if (control?.kind === 'skip' && karaFunCurrentId !== control.expectedItemId) return;

  karaFunCurrentItemIdRef.current =
    karaFunCurrentId;

if (
  karaFunSuppressNextAutoAdvanceRef.current
) {
  const pendingSkipId =
    karaFunPendingSkipAdvanceRef.current;

  const pendingSkipPerformance =
    pendingSkipId
      ? performances.find(
          (performance) =>
            performance.id === pendingSkipId
        ) || null
      : null;

  const normalize = (
    value?: string | null
  ) =>
    (value || '')
      .trim()
      .toLowerCase();

  const skipTargetIsNowPlaying =
    Boolean(
      pendingSkipPerformance &&
      normalize(karaFunSinger) ===
        normalize(
          getKaraFunSingerName(
  pendingSkipPerformance
)
        ) &&
      normalize(karaFunTitle) ===
        normalize(
          pendingSkipPerformance.song_title
        )
    );

  if (
  pendingSkipPerformance &&
  skipTargetIsNowPlaying
) {
  const confirmedSkipPerformance =
    pendingSkipPerformance;

  console.log(
    '✅ KaraFun confirmed skipped target is now playing:',
    karaFunSinger,
    karaFunTitle
  );

    karaFunPendingSkipAdvanceRef.current =
      null;

    karaFunSkipNextSentRef.current =
      false;

    karaFunSuppressNextAutoAdvanceRef.current =
      false;

  } else {
    console.log(
      '⏳ Waiting for KaraFun to confirm skipped target...'
    );
  }

  return;
}

  if (
    karaFunLastAutoAdvancedItemIdRef.current ===
    karaFunCurrentId
  ) {
    return;
  }

  if (!karafunAutoAdvance && control?.kind !== 'skip') {
    console.log(
      'KaraFun changed songs, but Auto Advance is OFF.'
    );

    return;
  }

  if (karaFunAutoAdvancingRef.current) {
    return;
  }

  karaFunLastAutoAdvancedItemIdRef.current =
    karaFunCurrentId;

  karaFunAutoAdvancingRef.current = true;

  console.log(
    'KaraFun is now playing:',
    karaFunSinger,
    karaFunTitle
  );

const normalize = (
  value?: string | null
) =>
  (value || '')
    .trim()
    .toLowerCase();

const latestCurrent =
  currentPerformanceRef.current;

const latestQueue =
  rotatedQueueRef.current;

const expectedNext =
  latestQueue.find(
    (performance) =>
      performance.id !==
        latestCurrent?.id &&
      performance.status !==
        'completed' &&
      performance.status !==
        'skipped'
  ) || null;

if (!expectedNext) {
  console.log(
    'KaraFun changed songs, but StageVotes has no expected next singer.'
  );

  karaFunAutoAdvancingRef.current = false;
  return;
}

const karaFunMatchesExpectedNext =
  normalize(karaFunSinger) ===
    normalize(getKaraFunSingerName(
  expectedNext
)) &&
  normalize(karaFunTitle) ===
    normalize(expectedNext.song_title);

if (!karaFunMatchesExpectedNext) {
  console.log(
    '⚠️ KaraFun changed to an unexpected song — StageVotes will not advance:',
    {
      karaFunSinger,
      karaFunTitle,
      expectedSinger:
        getKaraFunSingerName(
  expectedNext
),
      expectedTitle:
        expectedNext.song_title,
    }
  );

  karaFunAutoAdvancingRef.current = false;
  return;
}

const advanceSinger =
  nextSingerRef.current;

if (!advanceSinger) {
  karaFunAutoAdvancingRef.current = false;
  return;
}

console.log(
  '✅ KaraFun started the expected next singer — advancing StageVotes:',
  getKaraFunSingerName(
  expectedNext
),
  expectedNext.song_title
);

if (control?.kind === 'skip' && karafunControlTimerRef.current) {
  clearTimeout(karafunControlTimerRef.current);
  karafunControlTimerRef.current = null;
}
void advanceSinger(true).finally(() => {
  if (control?.kind === 'skip' && karafunControlRef.current === control) finishKaraFunControl();
  setTimeout(() => {
    karaFunAutoAdvancingRef.current = false;
  }, 750);
});

  return;
}

      if (message.type === 'remote.AppJoinEvent') {
  connectionAttempt.complete();
  setKarafunConnecting(false);
  setKarafunPlayerOnline(true);

  setKarafunConnectionError('');

  console.log(
    'KaraFun desktop player joined.'
  );

  return;
}

if (message.type === 'remote.AppLeftEvent') {
  /*
   * The bridge WebSocket can stay alive even
   * when the KaraFun desktop player closes.
   *
   * Put StageVotes into recovery mode so when
   * KaraFun returns we establish a fresh
   * playing-song baseline before syncing.
   */
  karaFunRecoveringRef.current = true;

  karaFunRecoveryStatusSeenRef.current = false;
  karaFunRecoveryQueueSeenRef.current = false;
  karaFunRecoveryBaselineSetRef.current = false;
  karaFunRecoveryNeedsAdvanceRef.current = false;

  karaFunQueueSyncInFlightRef.current = false;

  setKarafunPlayerOnline(false);
  setKarafunQueueSynced(false);
  setKarafunPlaybackState(null);
  setKarafunPlaybackSinger('');
  setKarafunPlayPending(false);

  setKarafunConnectionError(
    'KaraFun player disconnected. Waiting for it to return...'
  );

  console.log(
    '🔌 KaraFun desktop player left — recovery mode armed.'
  );

  return;
}

      if (
        message.type ===
        'core.PingRequest'
      ) {
        ws.send(
          JSON.stringify({
            id: message.id,
            type: 'core.PingResponse',
            payload: {},
          })
        );
      }
    };

    ws.onerror = (error) => {
      if (!connectionAttempt.isActive() || karafunSocketRef.current !== ws) return;
      console.error(
        'KaraFun WebSocket error:',
        error
      );

      setKarafunConnecting(false);
      setKarafunConnected(false);
      setKarafunConnectionError(
        'KaraFun connection error. Start KaraFun and try again.'
      );
    };

    ws.onclose = () => {
  if (!connectionAttempt.isActive() || karafunSocketRef.current !== ws) return;
  connectionAttempt.cancel();
  const wasIntentionallyClosed =
    karaFunIntentionallyClosedSocketsRef.current.has(ws);

  if (wasIntentionallyClosed) {
    karaFunIntentionallyClosedSocketsRef.current.delete(ws);
  }

  // A newer connection can already exist by the time an
  // older socket finishes closing. Ignore that stale event.
  if (
    karafunSocketRef.current &&
    karafunSocketRef.current !== ws
  ) {
    return;
  }

  if (karafunSocketRef.current === ws) {
    karafunSocketRef.current = null;
  }

  karaFunAutoAdvancingRef.current = false;
  karaFunLastAutoAdvancedItemIdRef.current =
    null;

  setKarafunConnecting(false);
  setKarafunConnected(false);
  setKarafunPlayerOnline(false);
  setKarafunQueueSynced(false);

  console.log(
    'KaraFun bridge disconnected.'
  );

  if (
    wasIntentionallyClosed ||
    karaFunManualDisconnectRef.current
  ) {
  karaFunManualDisconnectRef.current =
    false;

  karaFunReconnectAttemptsRef.current = 0;

  if (karaFunReconnectTimerRef.current) {
    clearTimeout(
      karaFunReconnectTimerRef.current
    );

    karaFunReconnectTimerRef.current =
      null;
  }

  setKarafunConnectionError('');

  console.log(
    'KaraFun was disconnected manually — auto reconnect cancelled.'
  );

  return;
}

  /*
   * Prevent multiple reconnect timers
   * from being scheduled at once.
   */
  if (karaFunReconnectTimerRef.current) {
    return;
  }

  const attempt =
    karaFunReconnectAttemptsRef.current + 1;

  karaFunReconnectAttemptsRef.current =
    attempt;

  /*
   * Back off gradually:
   * 3s, 6s, 9s, then max 15s.
   */
  const reconnectDelay =
    Math.min(attempt * 3000, 15000);

  setKarafunConnectionError(
    `KaraFun disconnected. Reconnecting in ${
      reconnectDelay / 1000
    } seconds...`
  );

  console.log(
    `🔄 KaraFun reconnect scheduled in ${
      reconnectDelay / 1000
    } seconds.`
  );

  karaFunReconnectTimerRef.current =
    setTimeout(() => {
      karaFunReconnectTimerRef.current =
        null;

      console.log(
        '🔄 Attempting KaraFun reconnect...'
      );

      void connectKaraFun();
    }, reconnectDelay);
};
  } catch (error) {
    if (!connectionAttempt.isActive()) return;
    connectionAttempt.cancel();
    console.error(
      'Unable to connect to KaraFun:',
      error
    );

    karafunSocketRef.current = null;

    setKarafunConnecting(false);
    setKarafunConnected(false);

    setKarafunConnectionError(
      error instanceof Error
        ? error.message
        : 'Unable to connect to KaraFun.'
    );
  }
}

function disconnectKaraFun() {
  karaFunConnectionAttemptRef.current?.cancel();
  karaFunConnectionAttemptRef.current = null;
  finishKaraFunControl();
  setKarafunControlError('');
  /*
   * This is an intentional host disconnect,
   * so the onclose handler must NOT
   * automatically reconnect.
   */
  karaFunManualDisconnectRef.current = true;

  karaFunReconnectAttemptsRef.current = 0;

  if (karaFunReconnectTimerRef.current) {
    clearTimeout(
      karaFunReconnectTimerRef.current
    );

    karaFunReconnectTimerRef.current = null;
  }

  const ws = karafunSocketRef.current;

  if (ws) {
    karaFunIntentionallyClosedSocketsRef.current.add(ws);
  }

  karafunSocketRef.current = null;

  karaFunRecoveringRef.current = false;
  karaFunQueueSyncInFlightRef.current = false;

  setKarafunConnecting(false);
  setKarafunConnected(false);
  setKarafunPlayerOnline(false);
  setKarafunQueueSynced(false);
  setKarafunPlaybackState(null);
  setKarafunPlaybackSinger('');
  setKarafunPlayPending(false);
  setKarafunPlayError('');
  if (karafunPlayTimeoutRef.current) {
    clearTimeout(karafunPlayTimeoutRef.current);
    karafunPlayTimeoutRef.current = null;
  }
  setKarafunConnectionError('');

  if (
    ws &&
    (
      ws.readyState === WebSocket.OPEN ||
      ws.readyState === WebSocket.CONNECTING
    )
  ) {
    ws.close();
  }

  console.log(
    'KaraFun disconnected manually.'
  );
}

const [karaFunConnectionHistory, setKaraFunConnectionHistory] =
  useState<{ eventId: string; status: 'never' | 'connected' | 'disconnected' } | null>(null);
const karaFunHistoryKey = `stagevotes:karafun-connected:${eventId}`;
const karaFunHistoryStatus = karaFunConnectionHistory?.eventId === eventId
  ? karaFunConnectionHistory.status
  : 'never';
const karaFunConnectedOnce = karaFunHistoryStatus !== 'never';
const karaFunResumeAttemptedRef = useRef<string | null>(null);

// A provider or venue change must never keep controlling the previous connection.
useEffect(() => () => disconnectKaraFun(), [eventId, karafunChannel, account?.singa_enabled]);

useEffect(() => {
  try {
    const saved = window.localStorage.getItem(karaFunHistoryKey);
    setKaraFunConnectionHistory({
      eventId,
      status: saved === '1' ? 'connected' : saved === 'off' ? 'disconnected' : 'never',
    });
  } catch { /* Keep connection history in memory if storage is unavailable. */ }
}, [eventId, karaFunHistoryKey]);

useEffect(() => {
  if (event?.id !== eventId || !karafunConnected || !karafunPlayerOnline) return;
  setKaraFunConnectionHistory({ eventId, status: 'connected' });
  try {
    window.localStorage.setItem(karaFunHistoryKey, '1');
  } catch { /* The current screen still remembers the connection. */ }
}, [event?.id, eventId, karaFunHistoryKey, karafunConnected, karafunPlayerOnline]);

// The show page owns the socket. Resume once when reopening a show that
// previously connected, after its venue and player settings are loaded.
useEffect(() => {
  if (event?.id !== eventId || event.is_show_ended || !accountLoaded ||
      account?.singa_enabled || !karafunChannel.trim() ||
      karaFunHistoryStatus !== 'connected' || karaFunResumeAttemptedRef.current === eventId) return;
  karaFunResumeAttemptedRef.current = eventId;
  if (!karafunSocketRef.current && !karafunConnecting && !karaFunReconnectTimerRef.current) {
    void connectKaraFun();
  }
}, [event?.id, event?.is_show_ended, eventId, accountLoaded, account?.singa_enabled,
  karafunChannel, karaFunHistoryStatus, karafunConnecting]);

function toggleKaraFunConnection() {
  if (
    karafunConnected && karafunPlayerOnline &&
    karafunSocketRef.current?.readyState ===
      WebSocket.OPEN
  ) {
    karaFunResumeAttemptedRef.current = eventId;
    setKaraFunConnectionHistory({ eventId, status: 'disconnected' });
    try {
      window.localStorage.setItem(karaFunHistoryKey, 'off');
    } catch { /* Still honor Disconnect on this screen. */ }
    disconnectKaraFun();
    return;
  }

  karaFunResumeAttemptedRef.current = eventId;
  void connectKaraFun();
}

async function playKaraFunSong() {
  if (karafunControlBusyRef.current || breakMusicPlayRequestRef.current) return;
  const ws = karafunSocketRef.current;
  const currentSinger = getKaraFunSingerName(current).trim().toLowerCase();
  const playerSinger = karafunPlaybackSinger.trim().toLowerCase();

  if (
    !karafunConnected ||
    !karafunPlayerOnline ||
    ![3, 5].includes(karafunPlaybackState ?? -1) ||
    !currentSinger ||
    !playerSinger ||
    currentSinger !== playerSinger ||
    karafunPlayPending ||
    !ws ||
    ws.readyState !== WebSocket.OPEN
  ) {
    setKarafunPlayError(
      'Check that the current singer’s song is loaded and waiting in KaraFun.'
    );
    return;
  }

  breakMusicPlayRequestRef.current = true;
  setKarafunPlayPending(true);
  setKarafunPlayError('');
  try {
    const expectedPerformanceId = currentPerformanceRef.current?.id;
    await breakMusicRef.current?.silence();
    if (karafunSocketRef.current !== ws || ws.readyState !== WebSocket.OPEN || currentPerformanceRef.current?.id !== expectedPerformanceId) {
      throw new Error('KaraFun or the current singer changed while preparing playback.');
    }
    requestStageLyrics();
    ws.send(JSON.stringify({
      id: Date.now(),
      type: 'remote.PlayRequest',
      payload: {},
    }));
    void markPlaybackStarted(expectedPerformanceId);
    karafunPlayTimeoutRef.current = setTimeout(() => {
      karafunPlayTimeoutRef.current = null;
      setKarafunPlayPending(false);
      setKarafunPlayError('KaraFun did not confirm playback. Check the player before trying again.');
    }, 6000);
  } catch {
    setKarafunPlayPending(false);
    setKarafunPlayError('Could not send Play to KaraFun. Check the connection.');
  } finally {
    breakMusicPlayRequestRef.current = false;
  }
}

function karaFunSkipTargetReady() {
 if (!current || !upNext || !karafunConnected || !karafunPlayerOnline || ![3,4,5].includes(karafunPlaybackState ?? -1)) return false;
 const normalize=(value:string|null|undefined)=>(value||'').trim().toLowerCase();
 if (normalize(karafunPlaybackSinger)!==normalize(getKaraFunSingerName(current)) ||
     normalize(karaFunCurrentTitleRef.current)!==normalize(current.song_title)) return false;
 const currentItemIndex=karafunQueueItems.findIndex((item:any)=>item.queueItemId===karaFunCurrentItemIdRef.current);
 const nextItem=currentItemIndex>=0?karafunQueueItems[currentItemIndex+1]:karafunQueueItems[0];
 return nextItem?.queueItemId && normalize(nextItem.singer)===normalize(getKaraFunSingerName(upNext)) &&
   normalize(nextItem.title)===normalize(upNext.song_title) && isTournamentPerformanceReady(upNext) ? nextItem.queueItemId : null;
}

async function controlKaraFun(kind:'pause'|'skip', alreadyConfirmed = false) {
 if (karafunControlBusyRef.current || karafunPlayPending) return;
 const ws=karafunSocketRef.current;
 if (!karafunConnected || !karafunPlayerOnline || !ws || ws.readyState!==WebSocket.OPEN) {
  setKarafunControlError('Connect KaraFun before using playback controls.');return;
 }
 if (kind==='pause' && karafunPlaybackState!==4) return;
 if (kind==='skip' && !karaFunSkipTargetReady()) {
  setKarafunControlError('Wait for KaraFun to load the matching next singer in its queue.');return;
 }
 if (kind==='skip' && !alreadyConfirmed && !window.confirm('Skip the current KaraFun song and move to the next queued song?')) return;
 karafunControlBusyRef.current=true;
 setKarafunControlPending(kind);
 setKarafunControlError('');
 try {
  if (kind==='skip' && (event as any)?.competition_mode==='tournament' && event?.judging_enabled!==false && current) {
   const [judges,cats,ballots]=await Promise.all([
    supabase.from('tournament_events').select('expected_judges').eq('id',(event as any).tournament_event_id).maybeSingle(),
    supabase.from('vote_categories').select('id').eq('event_id',eventId),
    supabase.from('scoring_votes').select('device_id,category_id').eq('event_id',eventId).eq('performance_id',current.id)
   ]);
   if(judges.error||cats.error||ballots.error)throw new Error('Unable to verify judge ballots. Please try again.');
   const expected=judges.data?.expected_judges;
   if(!expected||!cats.data?.length)throw new Error('Set the expected judges and categories before skipping.');
   const received=countCompleteJudgeBallots(ballots.data||[],cats.data.map(c=>c.id));
   if(received<expected)throw new Error(`Waiting for judge ballots: ${received} of ${expected} complete.`);
  }
  if(karafunSocketRef.current!==ws || ws.readyState!==WebSocket.OPEN)throw new Error('KaraFun disconnected. Please reconnect.');
  if(kind==='skip' && (currentPerformanceRef.current?.id!==current?.id || !karaFunSkipTargetReady()))throw new Error('The song changed while checking. Check the queue before trying again.');
  await breakMusicRef.current?.silence();
  if (karafunSocketRef.current !== ws || ws.readyState !== WebSocket.OPEN) throw new Error('KaraFun disconnected while preparing playback.');
  const expectedItemId = kind === 'skip' ? karaFunSkipTargetReady() : null;
  if (kind === 'skip' && (!expectedItemId || currentPerformanceRef.current?.id !== current?.id ||
      rotatedQueueRef.current.find(performance => performance.id !== current?.id)?.id !== upNext?.id)) {
    throw new Error('The queue changed before skipping. Check the next singer and try again.');
  }
  karafunControlRef.current={kind,previousItemId:karaFunCurrentItemIdRef.current,expectedItemId:expectedItemId || undefined};
  ws.send(JSON.stringify({id:Date.now(),type:kind==='pause'?'remote.PauseRequest':'remote.NextRequest',payload:{}}));
  karafunControlTimerRef.current=setTimeout(()=>{
   finishKaraFunControl();
   setKarafunControlError('KaraFun did not confirm the change. Check the player before trying again.');
  },6000);
 } catch(error:any) {
  finishKaraFunControl();
  setKarafunControlError(error.message||'Unable to send the command to KaraFun.');
 }
}

async function syncKaraFunQueueOrder() {
  // Queue updates can arrive before KaraFun confirms which song is now loaded.
  if (karafunControlRef.current?.kind === 'skip') return;
  const ws = karafunSocketRef.current;

  console.log(
  '🚦 KaraFun sync gate:',
  {
    recovering:
      karaFunRecoveringRef.current,
    hasSocket: !!ws,
    socketOpen:
      ws?.readyState === WebSocket.OPEN,
    connected: karafunConnected,
    playerOnline: karafunPlayerOnline,
    queueSynced: karafunQueueSynced,
    syncInFlight:
      karaFunQueueSyncInFlightRef.current,
    current:
      current?.singer_name || null,
    next:
      rotatedQueue.find(
        (performance) =>
          performance.id !== current?.id &&
          performance.status !== 'completed' &&
          performance.status !== 'skipped'
      )?.singer_name || null,
  }
);

 /*
 * Recovery safety release:
 *
 * If KaraFun is online and is clearly still
 * playing StageVotes' current singer/song,
 * recovery has enough information to resume
 * normal queue synchronization.
 */
if (
  karaFunRecoveringRef.current &&
  current &&
  karaFunCurrentItemIdRef.current &&
    karaFunCurrentSingerRef.current
    .trim()
    .toLowerCase() ===
    getKaraFunSingerName(current)
      .trim()
      .toLowerCase() &&
  karaFunCurrentTitleRef.current
    .trim()
    .toLowerCase() ===
    current.song_title
      ?.trim()
      .toLowerCase()
) {
  console.log(
    '✅ KaraFun recovery confirmed current singer — resuming queue sync:',
    current.singer_name,
    current.song_title
  );

  karaFunRecoveringRef.current = false;
  karaFunRecoveryBaselineSetRef.current = true;
  karaFunRecoveryStatusSeenRef.current = true;
}

if (
  queueOrderSavingRef.current ||
  karaFunRecoveringRef.current ||
  !ws ||
  ws.readyState !== WebSocket.OPEN ||
  !karafunConnected ||
  !karafunPlayerOnline ||
  !karafunQueueSynced ||
  karaFunQueueSyncInFlightRef.current
) {
  return;
}

const normalize = (
  value?: string | null
) =>
  (value || '')
    .trim()
    .toLowerCase()
    .replace(/[“”"']/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const desiredQueue = [
    ...(current ? [current] : []),
    ...rotatedQueue.filter(
      (performance) =>
        performance.id !== current?.id &&
        performance.status !==
          'completed' &&
        performance.status !==
          'skipped'
    ),
  ].filter((performance) =>
    performance.song_title?.trim()
  );

    const stageVotesCurrentSinger =
    normalize(
      getKaraFunSingerName(current)
    );

const stageVotesCurrentTitle =
  normalize(current?.song_title);

const karaFunIsPlayingStageVotesCurrent =
  Boolean(
    current &&
    normalize(
      karaFunCurrentSingerRef.current
    ) === stageVotesCurrentSinger &&
    normalize(
      karaFunCurrentTitleRef.current
    ) === stageVotesCurrentTitle
  );

const desiredNext =
  current && karaFunIsPlayingStageVotesCurrent
    ? desiredQueue[1] || null
    : desiredQueue[0] || null;
  /*
   * If the host just skipped the current
   * singer, the performance we need KaraFun
   * to place NEXT is the new StageVotes
   * current singer.
   */
  const pendingSkipId =
  karaFunPendingSkipAdvanceRef.current;

let pendingSkipPerformance =
  pendingSkipId
    ? performances.find(
        (performance) =>
          performance.id === pendingSkipId
      ) || null
    : null;

/*
 * The skip target may already be StageVotes'
 * current singer and already playing in KaraFun.
 *
 * If so, the skip is complete. Clear the stale
 * pending state so normal UP NEXT syncing can
 * resume.
 */
const pendingSkipIsAlreadyCurrent =
  Boolean(
    pendingSkipPerformance &&
    current?.id ===
      pendingSkipPerformance.id &&
    normalize(
      karaFunCurrentSingerRef.current
    ) ===
      normalize(
        getKaraFunSingerName(
  pendingSkipPerformance
)
      ) &&
    normalize(
      karaFunCurrentTitleRef.current
    ) ===
      normalize(
        pendingSkipPerformance.song_title
      )
  );

if (pendingSkipIsAlreadyCurrent) {
  console.log(
    '✅ KaraFun skip already complete — clearing pending target:',
    pendingSkipPerformance?.singer_name
  );

  karaFunPendingSkipAdvanceRef.current =
    null;

  karaFunSkipNextSentRef.current = false;

  karaFunSuppressNextAutoAdvanceRef.current =
    false;

  pendingSkipPerformance = null;
}

const desiredKaraFunNext =
  pendingSkipPerformance ||
  desiredNext;

 /*
 * If StageVotes has nobody waiting,
 * there is nothing for KaraFun to sync.
 *
 * Do not fall back to an old/completed
 * performance.
 */

  /*
   * What KaraFun is actually playing.
   */
  const currentKaraFunItemId =
    karaFunLoadedItemIdRef.current ?? karaFunCurrentItemIdRef.current;

  const protectedKaraFunItemId =
  currentKaraFunItemId;

  const isProtectedKaraFunItem = (
  item: any
) =>
  Boolean(
    (
      protectedKaraFunItemId &&
      item.queueItemId ===
        protectedKaraFunItemId
    ) ||
    (
      !protectedKaraFunItemId &&
      normalize(item.singer) ===
        normalize(
          karaFunCurrentSingerRef.current
        ) &&
      normalize(item.title) ===
        normalize(
          karaFunCurrentTitleRef.current
        )
    )
  );

  /*
 * Nobody is waiting in StageVotes.
 *
 * Remove stale KaraFun buffer items,
 * but NEVER remove the currently playing song.
 */
if (!desiredKaraFunNext) {
  const leftoverQueueItems =
    karafunQueueItems.filter(
      (item: any) =>
        !isProtectedKaraFunItem(item)
    );

  if (leftoverQueueItems.length > 0) {
    karaFunQueueSyncInFlightRef.current =
      true;

    leftoverQueueItems.forEach(
      (item: any) => {
        console.log(
          '🧹 Clearing leftover KaraFun buffer item:',
          item.singer,
          item.title
        );

        ws.send(
          JSON.stringify({
            id:
              Date.now() +
              Math.floor(
                Math.random() * 1000
              ),
            type:
              'remote.RemoveFromQueueRequest',
            payload: {
              queueItemId:
                item.queueItemId,
            },
          })
        );
      }
    );

    setTimeout(() => {
      karaFunQueueSyncInFlightRef.current =
        false;
    }, 750);
  }

  return;
}

const desiredNextSinger =
  normalize(
    getKaraFunSingerName(
  desiredKaraFunNext
)
  );

const desiredNextTitle =
  normalize(
    desiredKaraFunNext.song_title
  );

  /*
 * StageVotes has nobody waiting.
 *
 * Clear any leftover KaraFun buffer songs,
 * but NEVER touch the currently playing item.
 */

  const currentKaraFunItem =
  karafunQueueItems.find(
    isProtectedKaraFunItem
  ) || null;

  /*
   * Find the singer/song that StageVotes
   * wants immediately after KaraFun's
   * currently playing item.
   */
  const desiredNextKaraFunItem =
  karafunQueueItems.find(
    (item: any) =>
      !isProtectedKaraFunItem(item) &&
      normalize(item.singer) ===
        desiredNextSinger &&
      normalize(item.title) ===
        desiredNextTitle
  );

  /*
   * If the correct target already exists,
   * remove stale buffer items.
   *
   * StageVotes intentionally keeps KaraFun
   * only two songs deep.
   */
  if (
    desiredNextKaraFunItem?.queueItemId
  ) {
    const staleItems =
  karafunQueueItems.filter(
    (item: any) =>
      !isProtectedKaraFunItem(item) &&
      item.queueItemId !==
        desiredNextKaraFunItem.queueItemId
  );

    if (staleItems.length > 0) {
      karaFunQueueSyncInFlightRef.current =
        true;

      staleItems.forEach(
        (item: any) => {
          console.log(
            'Removing stale KaraFun buffer item:',
            item.singer,
            item.title
          );

          ws.send(
            JSON.stringify({
              id:
                Date.now() +
                Math.floor(
                  Math.random() * 1000
                ),
              type:
                'remote.RemoveFromQueueRequest',
              payload: {
                queueItemId:
                  item.queueItemId,
              },
            })
          );
        }
      );

     setTimeout(() => {
  karaFunQueueSyncInFlightRef.current =
    false;
}, 750);

return;
    }
  }

  /*
   * Determine KaraFun's physical next item.
   */
  /*
 * KaraFun's QueueEvent contains the songs
 * WAITING to play. The currently playing
 * song is reported separately by StatusEvent.
 *
 * Therefore StageVotes' desired UP NEXT
 * singer should always be KaraFun queue[0].
 */
const currentIndex =
  currentKaraFunItem?.index ?? -1;

const karaFunNextItem =
  currentIndex >= 0
    ? karafunQueueItems[currentIndex + 1]
    : karafunQueueItems[0];

 const karaFunNextIsCorrect =
  Boolean(
    karaFunNextItem &&
      normalize(karaFunNextItem.singer) ===
        desiredNextSinger &&
      normalize(karaFunNextItem.title) ===
        desiredNextTitle
  );

  /*
   * The queue is finally correct.
   *
   * If this correction was caused by
   * Skip Current Singer, NOW tell KaraFun
   * to advance exactly once.
   */
  if (karaFunNextIsCorrect) {
    if (
      pendingSkipId &&
      pendingSkipPerformance
    ) {
      console.log(
  '✅ KaraFun skip target is ready:',
  getKaraFunSingerName(
  pendingSkipPerformance
),
  pendingSkipPerformance.song_title,
);

      /*
       * Clear this BEFORE sending Next
       * so another QueueEvent cannot send
       * a duplicate NextRequest.
       */
      if (!karaFunSkipNextSentRef.current) {
  karaFunSkipNextSentRef.current = true;

  karaFunSuppressNextAutoAdvanceRef.current =
    true;

  ws.send(
    JSON.stringify({
      id: Date.now(),
      type: 'remote.NextRequest',
      payload: {},
    })
  );

  console.log(
    '⏭️ KaraFun advancing to skipped target:',
    getKaraFunSingerName(
  pendingSkipPerformance
)
  );
}

return;

      /*
       * KaraFun emits several StatusEvents
       * while changing songs. Ignore those
       * briefly so StageVotes does not
       * auto-advance a second time.
       */
      setTimeout(() => {
        karaFunSuppressNextAutoAdvanceRef.current =
          false;
      }, 3000);
    }

    return;
  }

  karaFunQueueSyncInFlightRef.current =
    true;

  try {
    /*
     * CASE 1:
     * The correct target already exists in
     * KaraFun, just in the wrong position.
     */
    if (
  desiredNextKaraFunItem?.queueItemId
) {
  /*
   * Never move the song KaraFun is currently
   * playing. If our desired-next calculation
   * accidentally resolves to the live song,
   * bail out and let the next sync pass correct it.
   */
  if (
    isProtectedKaraFunItem(
      desiredNextKaraFunItem
    )
  ) {
    console.log(
      '🛡️ Refusing to move KaraFun current song:',
      desiredNextKaraFunItem.singer,
      desiredNextKaraFunItem.title
    );

    return;
  }

  const targetPosition = 1;

  /*
   * If it is already physically in the correct
   * position, do nothing. This prevents a
   * Move -> QueueEvent -> Move loop.
   */
  if (
    desiredNextKaraFunItem.index ===
    targetPosition
  ) {
    return;
  }

  console.log(
    'Moving KaraFun next singer:',
    getKaraFunSingerName(
  desiredKaraFunNext
),
    desiredKaraFunNext.song_title,
    'to position',
    targetPosition
  );

  ws.send(
    JSON.stringify({
      id: Date.now(),
      type:
        'remote.MoveInQueueRequest',
      payload: {
        queueItemId:
          desiredNextKaraFunItem.queueItemId,
        to: targetPosition,
      },
    })
  );

  return;
}

    /*
     * CASE 2:
     * The correct target is not in KaraFun.
     * Remove KaraFun's incorrect next item.
     */
    if (
  karaFunNextItem?.queueItemId &&
  !isProtectedKaraFunItem(karaFunNextItem)
) {
  console.log(
    'Removing stale KaraFun next singer:',
    karaFunNextItem.singer,
    karaFunNextItem.title
  );

  ws.send(
    JSON.stringify({
      id: Date.now(),
      type:
        'remote.RemoveFromQueueRequest',
      payload: {
        queueItemId:
          karaFunNextItem.queueItemId,
      },
    })
  );
}

    /*
     * Add the exact StageVotes target
     * immediately after the currently
     * playing KaraFun song.
     */
   const targetPosition =
  karaFunCurrentItemIdRef.current
    ? 1
    : 0;

    console.log(
      'Adding correct KaraFun next singer:',
      getKaraFunSingerName(
  desiredKaraFunNext
),
      desiredKaraFunNext.song_title,
      'at position',
      targetPosition
    );

    await sendPerformanceToKaraFun(
      desiredKaraFunNext,
      targetPosition
    );
  } 
  
finally {
  setTimeout(() => {
    karaFunQueueSyncInFlightRef.current =
      false;
  }, 750);
}
}

  async function sendPerformanceToKaraFun(
  performance: PerformanceRow,
  position?: number
) {
  const normalizeKaraFunText = (
  value?: string | null
) =>
  (value || '')
    .trim()
    .toLowerCase()
    .replace(/[“”"']/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const performanceSingerName =
  getKaraFunSingerName(performance);

    const performanceAlreadyInKaraFun =
  karafunQueueItems.some(
    (item: any) =>
      normalizeKaraFunText(item.singer) ===
        normalizeKaraFunText(
  performanceSingerName
) &&
      normalizeKaraFunText(item.title) ===
        normalizeKaraFunText(
          performance.song_title
        )
  );

if (
  performanceAlreadyInKaraFun ||
  karafunSendingPerformanceIdsRef.current.has(
    performance.id
  )
) {
  return;
}

  const ws = karafunSocketRef.current;

  if (
    !ws ||
    ws.readyState !== WebSocket.OPEN ||
    !karafunConnected
  ) {
    alert('Connect KaraFun first.');
    return;
  }

    const singer = performanceSingerName;
  const title = performance.song_title?.trim();
  const performanceArtist =
    performance.artist?.trim() || '';

  if (!singer || !title) {
    alert('This performance is missing a singer or song.');
    return;
  }

  karafunSendingPerformanceIdsRef.current.add(
    performance.id
  );

  let requestSent = false;

  try {
  /*
   * If StageVotes already knows the exact
   * KaraFun catalog ID, use it directly.
   *
   * Older/manual performances fall back to
   * the existing KaraFun text search.
   */
  const savedKaraFunSongId =
    Number(
      (performance as any).karafun_song_id
    ) || null;

  let selectedSong: any = null;

  if (savedKaraFunSongId) {
    selectedSong = {
      songId: savedKaraFunSongId,
      title:
        (performance as any).karafun_title ||
        title,
      artist:
        (performance as any).karafun_artist ||
        performanceArtist,
    };

    console.log(
      '🎯 Using saved KaraFun catalog song:',
      selectedSong
    );
  } else {
    /*
     * Legacy/manual fallback:
     * search KaraFun using the StageVotes
     * title and artist.
     */
    const searchQuery = performanceArtist
      ? `${title} ${performanceArtist}`
      : title;

    const response = await fetch(
      `https://www.karafun.com/${karafunChannel}/` +
        `?type=search` +
        `&q=${encodeURIComponent(searchQuery)}` +
        `&types=karaoke`
    );

    if (!response.ok) {
      throw new Error(
        `KaraFun search failed: ${response.status}`
      );
    }

    const songs = await response.json();

    if (
      !Array.isArray(songs) ||
      songs.length === 0
    ) {
      alert(
        `KaraFun could not find "${title}".`
      );
      return;
    }

    const normalize = (value: string) =>
      value
        .trim()
        .toLowerCase()
        .replace(/[’']/g, "'");

    /*
     * Prefer exact title + artist.
     * Then exact title.
     * Finally use KaraFun's first result.
     */
    const exactMatch = songs.find(
      (song: any) =>
        normalize(song.title || '') ===
          normalize(title) &&
        (
          !performanceArtist ||
          normalize(song.artist || '') ===
            normalize(performanceArtist)
        )
    );

    const titleMatch = songs.find(
      (song: any) =>
        normalize(song.title || '') ===
        normalize(title)
    );

    selectedSong =
      exactMatch || titleMatch || songs[0];
  }

    if (!selectedSong?.songId) {
      alert(
        'KaraFun returned a song without a valid song ID.'
      );
      return;
    }

    /*
     * Send the KaraFun song while attaching the
     * StageVotes singer directly to the song.
     */
    const requestId = Date.now();

    ws.send(
      JSON.stringify({
        id: requestId,
        type: 'remote.AddToQueueRequest',
        payload: {
  song: {
    type: 1,
    id: Number(selectedSong.songId),
  },

  ...(typeof position === 'number'
    ? { position }
    : {}),

  options: {
    singer,
  },
},
      })
    );

    requestSent = true;

    console.log(
      'Sent performance to KaraFun:',
      {
        singer,
        stageVotesSong: title,
        stageVotesArtist: performanceArtist,
        karaFunSong: selectedSong.title,
        karaFunArtist: selectedSong.artist,
        karaFunSongId: selectedSong.songId,
      }
    );

  } catch (error) {
    console.error(
      'Unable to send performance to KaraFun:',
      error
    );

    alert(
      'StageVotes could not send this song to KaraFun.'
    );
  } finally {
  if (requestSent) {
    // Queue events can lag behind the add response. Keep
    // this performance locked long enough that repeated
    // sync passes cannot enqueue it again in that window.
    setTimeout(() => {
      karafunSendingPerformanceIdsRef.current.delete(
        performance.id
      );
    }, 5000);
  } else {
    karafunSendingPerformanceIdsRef.current.delete(
      performance.id
    );
  }
}
}

  async function startShow() {
  const firstSinger =
  rotatedQueue.find(
    (performance) =>
      performance.status !==
        'completed' &&
      performance.status !==
        'skipped' &&
      isTournamentPerformanceReady(
        performance
      )
  );

 if (!firstSinger) {
  const isTournament =
    (event as any)?.competition_mode ===
    'tournament';

  alert(
    isTournament
      ? 'No competitors are ready yet. Check that at least one singer is checked in and has selected a song.'
      : 'No singers in the queue yet.'
  );

  return;
}

  const { error } = await supabase
    .from('events')
.update({
  current_performance_id: firstSinger.id,
  current_performance_started_at:
    null,
  is_voting_open: true,
})
    .eq('id', eventId);

  if (error) {
    alert(error.message);
    return false;
  }

  await loadAll();
}

async function toggleCheckinRequired(required: boolean) {
  const { error } = await supabase
    .from('events')
    .update({ checkin_required: required })
    .eq('id', eventId);

  if (error) {
    alert(error.message);
    return false;
  }

  await loadEvent();
}
  
  function startEditing(p: PerformanceRow) {
  setEditingId(p.id);
    setEditSingerName(p.singer_name);

  setEditDuetPartnerName(
    p.duet_partner_name || ''
  );

  setEditSongTitle(p.song_title);
  setEditArtist(p.artist || '');
  setEditPerformanceNote(
    p.performance_note || ''
  );
}

function cancelEditing() {
  setEditingId(null);
  setEditSingerName('');
  setEditDuetPartnerName('');
  setEditSongTitle('');
  setEditArtist('');
  setEditPerformanceNote('');
}

function useCurrentLocationForCheckin() {
  if (!navigator.geolocation) {
    alert('Geolocation is not supported by this browser.');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords;

      const { error } = await supabase
        .from('events')
        .update({
          venue_lat: latitude,
          venue_lng: longitude,
          checkin_radius_meters: event?.checkin_radius_meters || 150
        })
        .eq('id', eventId);

      if (error) {
        alert(error.message);
        return false;
      }

      alert('Venue location saved.');
      await loadEvent();
    },
    () => {
      alert('Unable to get your location.');
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    }
  );
}
  
async function moveSingerSong(
  performanceId: string,
  direction: 'earlier' | 'later'
) {
  const selectedPerformance =
    rotatedQueue.find(
      (performance) =>
        performance.id === performanceId
    );

  if (!selectedPerformance) {
    alert('Performance not found.');
    return;
  }

  const singerIdentity =
    getRotationIdentity(
      selectedPerformance
    );

  const singerSongs =
    rotatedQueue.filter(
      (performance) =>
        getRotationIdentity(
          performance
        ) === singerIdentity
    );

  const selectedIndex =
    singerSongs.findIndex(
      (performance) =>
        performance.id === performanceId
    );

  const targetIndex =
    direction === 'earlier'
      ? selectedIndex - 1
      : selectedIndex + 1;

  const targetPerformance =
    singerSongs[targetIndex];

  if (!targetPerformance) {
    return;
  }

  if (
    performanceId ===
      event?.current_performance_id ||
    targetPerformance.id ===
      event?.current_performance_id
  ) {
    alert(
      'The currently performing song cannot be reordered.'
    );
    return;
  }

  const accountId = await getMyAccountId();

  if (!accountId) return;

    const { error: swapError } =
    await supabase.rpc(
      'swap_singer_performance_rounds',
      {
        p_event_id: eventId,
        p_first_id:
          selectedPerformance.id,
        p_second_id:
          targetPerformance.id,
      }
    );

  if (swapError) {
    alert(
      swapError.message ||
        'Unable to reorder these songs.'
    );
    return;
  }

  await loadAll();
}

async function saveEdit(
  performanceId: string
) {
  const correctedSingerName =
    editSingerName.trim();

  if (
    !correctedSingerName ||
    !editSongTitle.trim()
  ) {
    alert(
      'Singer name and song title are required.'
    );
    return;
  }

  const accountId = await getMyAccountId();

  if (!accountId) return;

  const {
    data: targetPerformance,
    error: targetError,
  } = await supabase
    .from('performances')
    .select(`
      id,
      singer_name,
      singer_profile_id,
      device_id
    `)
    .eq('id', performanceId)
    .eq('event_id', eventId)
    .eq('account_id', accountId)
    .single();

  if (targetError || !targetPerformance) {
    alert(
      targetError?.message ||
        'Performance not found.'
    );
    return;
  }

  /*
   * Find every song belonging to this singer
   * during the current show. Profile ID is the
   * strongest identity, followed by device ID,
   * with the original name as the legacy fallback.
   */
  const {
    data: eventPerformances,
    error: eventPerformancesError,
  } = await supabase
    .from('performances')
    .select(`
      id,
      singer_name,
      singer_profile_id,
      device_id
    `)
    .eq('event_id', eventId)
    .eq('account_id', accountId);

  if (eventPerformancesError) {
    alert(eventPerformancesError.message);
    return;
  }

  const targetIdentity =
    getRotationIdentity(targetPerformance);

  const singerPerformanceIds =
    (eventPerformances || [])
      .filter(
        (performance) =>
          getRotationIdentity(performance) ===
          targetIdentity
      )
      .map((performance) => performance.id);

  if (singerPerformanceIds.length === 0) {
    singerPerformanceIds.push(performanceId);
  }

  const { error: renameError } =
    await supabase
      .from('performances')
      .update({
        singer_name: correctedSingerName,
      })
      .in('id', singerPerformanceIds)
      .eq('event_id', eventId)
      .eq('account_id', accountId);

  if (renameError) {
    alert(renameError.message);
    return;
  }

  /*
   * The singer rename applies to every one of
   * their songs. Song and artist edits apply only
   * to the selected performance.
   */
  const { error: songError } =
    await supabase
      .from('performances')
            .update({
        duet_partner_name:
          editDuetPartnerName.trim() ||
          null,

        singa_song_id: selectedEditSingaVersion?.title === editSongTitle && selectedEditSingaVersion?.artist === editArtist ? selectedEditSingaVersion.singaSongId : null,
        singa_variant_id: selectedEditSingaVersion?.title === editSongTitle && selectedEditSingaVersion?.artist === editArtist ? selectedEditSingaVersion.singaVariantId : null,
        song_title: editSongTitle.trim(),
        artist: editArtist.trim(),
        performance_note:
          editPerformanceNote.trim() ||
          null,

        // A free-text host edit is no longer tied to the
        // previously selected KaraFun catalog result.
        // Clear the complete catalog identity atomically so
        // sync cannot replay the old song ID under a new title.
        karafun_song_id: null,
        karafun_title: null,
        karafun_artist: null,
      })
      .eq('id', performanceId)
      .eq('event_id', eventId)
      .eq('account_id', accountId);

  if (songError) {
    alert(
      `The singer was renamed, but the song could not be updated: ${songError.message}`
    );
    return;
  }

  karafunSendingPerformanceIdsRef.current.delete(
    performanceId
  );

  setKarafunSentPerformanceIds((currentIds) => {
    const nextIds = new Set(currentIds);
    nextIds.delete(performanceId);
    return nextIds;
  });

  cancelEditing();
  await loadAll();
}
  
 async function removeSinger(
  performanceId: string
) {
  if (
    performanceId ===
    event?.current_performance_id
  ) {
    alert(
      'The currently performing song cannot be removed.'
    );
    return;
  }

  if (
    !confirm(
      'Remove this song from the queue?'
    )
  ) {
    return;
  }

  const accountId = await getMyAccountId();

  if (!accountId) return;

  const { data: targetPerformance, error: targetError } =
    await supabase
      .from('performances')
      .select(`
        id,
        singer_name,
        singer_profile_id,
        device_id,
        round,
        status
      `)
      .eq('id', performanceId)
      .eq('event_id', eventId)
      .eq('account_id', accountId)
      .single();

  if (targetError || !targetPerformance) {
    alert(
      targetError?.message ||
        'Performance not found.'
    );
    return;
  }

  const removedRound =
    targetPerformance.round || 1;

  const targetIdentity =
    getRotationIdentity(targetPerformance);

  const {
    data: activePerformances,
    error: activePerformancesError,
  } = await supabase
    .from('performances')
    .select(`
      id,
      singer_name,
      singer_profile_id,
      device_id,
      round,
      status
    `)
    .eq('event_id', eventId)
    .eq('account_id', accountId)
    .neq('status', 'completed')
    .neq('status', 'skipped');

  if (activePerformancesError) {
    alert(activePerformancesError.message);
    return;
  }

  const laterSingerSongs =
    (activePerformances || []).filter(
      (performance) =>
        performance.id !== performanceId &&
        getRotationIdentity(performance) ===
          targetIdentity &&
        (performance.round || 1) >
          removedRound
    );

  const { error: removeError } =
    await supabase
      .from('performances')
      .update({
        status: 'skipped',
      })
      .eq('id', performanceId)
      .eq('event_id', eventId)
      .eq('account_id', accountId);

  if (removeError) {
    alert(removeError.message);
    return;
  }

  const roundUpdates = await Promise.all(
    laterSingerSongs.map((performance) =>
      supabase
        .from('performances')
        .update({
          round: Math.max(
            1,
            (performance.round || 1) - 1
          ),
        })
        .eq('id', performance.id)
        .eq('event_id', eventId)
        .eq('account_id', accountId)
    )
  );

  const roundUpdateError =
    roundUpdates.find(
      (result) => result.error
    )?.error;

  if (roundUpdateError) {
    alert(
      `The song was removed, but we could not update every later round: ${roundUpdateError.message}`
    );
  }

  setKarafunQueueSynced(false);
  await loadAll();
}

async function skipSinger(
  performanceId: string
) {
  const accountId = await getMyAccountId();

  if (!accountId) return;

  const activeQueue = rotatedQueue.filter(
    (p) =>
      p.status !== 'completed' &&
      p.status !== 'skipped'
  );

  const currentIndex =
    activeQueue.findIndex(
      (p) => p.id === performanceId
    );

  if (currentIndex < 0) {
    alert('Performance not found.');
    return;
  }

  const performance =
    activeQueue[currentIndex];

  const skippedIdentity =
    getRotationIdentity(performance);

  /*
   * The singer immediately before this one
   * matters for fairness.
   *
   * Example:
   * Michael -> Drew -> Michael -> Jennifer
   *
   * Skipping Drew should NOT promote Michael
   * into two consecutive turns. Jennifer is
   * the next eligible singer instead.
   */
  const previousPerformance =
    currentIndex > 0
      ? activeQueue[currentIndex - 1]
      : null;

  const previousIdentity =
    previousPerformance
      ? getRotationIdentity(
          previousPerformance
        )
      : null;

  const laterPerformances =
    activeQueue.slice(currentIndex + 1);

  const targetSinger =
    laterPerformances.find(
      (candidate) => {
        const candidateIdentity =
          getRotationIdentity(candidate);

        if (
          candidateIdentity ===
          skippedIdentity
        ) {
          return false;
        }

        if (
          previousIdentity &&
          candidateIdentity ===
            previousIdentity
        ) {
          return false;
        }

        return true;
      }
    );

  if (!targetSinger) {
    alert(
      'There is no different singer available to skip behind.'
    );
    return;
  }

  const targetIndex =
    activeQueue.findIndex(
      (p) => p.id === targetSinger.id
    );

  const destinationRound =
    targetSinger.round || 1;

  /*
   * Anything between the skipped singer and
   * target singer that belongs to the target
   * round should remain AFTER the skipped singer.
   *
   * Example:
   *
   * Drew -> Michael song 2 -> Jennifer
   *
   * becomes:
   *
   * Jennifer -> Drew -> Michael song 2
   */
  const interveningPerformances =
    activeQueue
      .slice(currentIndex + 1, targetIndex)
      .filter(
        (p) =>
          (p.round || 1) ===
            destinationRound &&
          p.id !== targetSinger.id
      );

  const interveningIds =
    new Set(
      interveningPerformances.map(
        (p) => p.id
      )
    );

  const destinationRoundQueue =
    activeQueue.filter(
      (p) =>
        p.id !== performance.id &&
        (p.round || 1) ===
          destinationRound
    );

  const affectedIndexes =
    destinationRoundQueue
      .map((p, index) =>
        p.id === targetSinger.id ||
        interveningIds.has(p.id)
          ? index
          : -1
      )
      .filter((index) => index >= 0);

  const insertionIndex =
    affectedIndexes.length > 0
      ? Math.min(...affectedIndexes)
      : destinationRoundQueue.length;

  const unaffectedQueue =
    destinationRoundQueue.filter(
      (p) =>
        p.id !== targetSinger.id &&
        !interveningIds.has(p.id)
    );

  const reorderedRound = [
    ...unaffectedQueue,
  ];

  reorderedRound.splice(
    insertionIndex,
    0,
    targetSinger,
    performance,
    ...interveningPerformances
  );

  /*
   * Renumber ONLY this destination round.
   * No other round is touched.
   */
  const updates =
    reorderedRound.map(
      (p, index) => ({
        id: p.id,
        round: destinationRound,
        manual_queue_order:
          index + 1,
      })
    );

  const results =
    await Promise.all(
      updates.map((update) =>
        supabase
          .from('performances')
          .update({
            round: update.round,
            manual_queue_order:
              update.manual_queue_order,
          })
          .eq('id', update.id)
          .eq('event_id', eventId)
          .eq(
            'account_id',
            accountId
          )
      )
    );

  const failedUpdate =
    results.find(
      (result) => result.error
    );

  if (failedUpdate?.error) {
    console.error(
      'Unable to skip singer:',
      failedUpdate.error
    );

    alert(
      `Could not skip singer: ${failedUpdate.error.message}`
    );

    await loadAll();
    return;
  }

  const isCurrent =
    performance.id ===
    event?.current_performance_id;

  /*
   * If the LIVE singer was skipped,
   * targetSinger becomes current.
   */
  if (isCurrent) {
    const { error: currentError } =
      await supabase
        .from('events')
        .update({
          current_performance_id:
            targetSinger.id,
          current_performance_started_at:
            null,
          is_voting_open: false,
        })
        .eq('id', eventId)
        .eq(
          'account_id',
          accountId
        );

    if (currentError) {
      console.error(
        'Unable to advance after skip:',
        currentError
      );

      alert(
        `Singer was moved, but the next singer could not be made current: ${currentError.message}`
      );

      await loadAll();
      return;
    }

    karaFunPendingSkipAdvanceRef.current =
      targetSinger.id;

    karaFunSuppressNextAutoAdvanceRef.current =
      true;

    console.log(
      '⏭️ KaraFun skip pending for:',
      targetSinger.singer_name,
      targetSinger.song_title
    );
  }

  await loadAll();
}

async function fitIntoCurrentRound(id: string) {
  const accountId = await getMyAccountId();
  if (!accountId) return;

  const [queue, currentEvent] = await Promise.all([
    supabase.from('performances').select(rotationProgressFields).eq('event_id', eventId),
    supabase.from('events').select('current_performance_id').eq('id', eventId).single(),
  ]);
  if (queue.error || currentEvent.error) {
    alert('Could not refresh the rotation. Try again.');
    return;
  }
  const rows = queue.data || [];
  const update = getFitIntoRoundUpdates(rows, currentEvent.data?.current_performance_id).get(id);
  const song = rows.find(p => p.id === id);
  if (!song || !update) {
    alert('This song can no longer be fitted into the current round.');
    await loadAll();
    return;
  }
  const { data, error } = await supabase.from('performances').update(update)
    .eq('event_id', eventId).eq('account_id', accountId).eq('id', id)
    .eq('round', song.round).eq('status', song.status).select('id').maybeSingle();
  if (error || !data) alert('Could not move the song. The queue may have changed.');
  await loadAll();
}

async function moveSingerToNextRound(
  performanceId: string,
  requestedRound?: number
) {
  const accountId = await getMyAccountId();

  if (!accountId) return;

  const performance = performances.find(
    (p) => p.id === performanceId
  );

  if (!performance) {
    alert('Performance not found.');
    return;
  }

  // Don't allow the currently performing song
  // to be moved into another round.
  if (
    performance.id ===
    event?.current_performance_id
  ) {
    alert(
      'The current singer cannot be moved to another round.'
    );
    return;
  }

  const currentRound =
    performance.round || 1;

  const nextRound =
    requestedRound ?? currentRound + 1;

  if (!Number.isInteger(nextRound) || nextRound <= currentRound) {
    alert('Choose a later round for this song.');
    return;
  }

  const destinationRoundPerformances =
  performances.filter(
    (p) =>
      p.id !== performanceId &&
      p.status !== 'completed' &&
      p.status !== 'skipped' &&
      (p.round || 1) === nextRound
  );

const maxDestinationOrder =
  destinationRoundPerformances.reduce(
    (max, p) => {
      const order =
        p.manual_queue_order ??
        p.queue_order ??
        0;

      return Math.max(max, order);
    },
    0
  );

const nextManualOrder =
  maxDestinationOrder + 1;

  const { error } = await supabase
    .from('performances')
    .update({
  round: nextRound,
  manual_queue_order: nextManualOrder,
})
    .eq('id', performanceId)
    .eq('event_id', eventId)
    .eq('account_id', accountId);

  if (error) {
    console.error(
      'Unable to move performance to next round:',
      error
    );

    alert(
      `Could not move singer to the next round: ${error.message}`
    );

    return;
  }

  await loadAll();
}

async function moveSinger(
  performanceId: string,
  direction: 'up' | 'down'
) {
  const accountId = await getMyAccountId();
  if (!accountId) return;

  const visibleQueue = rotatedQueue.filter(
    (p) =>
      p.id !== event?.current_performance_id &&
      p.status !== 'completed' &&
      p.status !== 'skipped'
  );

  const index = visibleQueue.findIndex(
    (p) => p.id === performanceId
  );

  if (index < 0) return;

  const currentItem = visibleQueue[index];

  const sameRoundQueue = visibleQueue.filter(
    (p) =>
      (p.round || 1) ===
      (currentItem.round || 1)
  );

  const sameRoundIndex =
    sameRoundQueue.findIndex(
      (p) => p.id === performanceId
    );

  const targetIndex =
    direction === 'up'
      ? sameRoundIndex - 1
      : sameRoundIndex + 1;

  if (
    targetIndex < 0 ||
    targetIndex >= sameRoundQueue.length
  ) {
    return;
  }

  const targetItem =
    sameRoundQueue[targetIndex];

  await handleQueueReorder(currentItem.id, targetItem.id);
}

async function checkInSinger(
  performanceId: string
) {
  const accountId =
    await getMyAccountId();

  if (!accountId) return;

  const { error } = await supabase
    .from('performances')
    .update({
      checked_in_at:
        new Date().toISOString(),
      checked_in_by: 'host',
    })
    .eq(
      'id',
      performanceId
    )
    .eq(
      'account_id',
      accountId
    );

  if (error) {
    alert(error.message);
    return;
  }

  await loadAll();
}

async function loadTournamentJudgeCount() {
  const tournamentEventId =
    (event as any)?.tournament_event_id;

  if (!tournamentEventId) {
    setExpectedTournamentJudges(null);
    setOlympicScoring(false);
    return;
  }

  const { data, error } = await supabase
    .from('tournament_events')
    .select('*')
    .eq('id', tournamentEventId)
    .maybeSingle();

  if (error) {
    console.error(
      'Unable to load tournament judge count:',
      error
    );
    return;
  }

  setExpectedTournamentJudges(
    data?.expected_judges || null
  );
  setOlympicScoring(data?.olympic_scoring === true);
  setJudgeCountDraft(String(data?.expected_judges || 3));
}

async function setNoteSharing(enabled: boolean) {
  if (savingNoteSharing) return;
  setSavingNoteSharing(true);
  setNoteSharingMessage('');
  try {
    const { data, error } = await supabase.from('events')
      .update({ share_judge_notes: enabled }).eq('id', eventId)
      .eq('account_id', accountId).select('*').single();
    if (error) throw error;
    setEvent(data);
    setNoteSharingMessage(enabled ? 'Notes are shared with signed-in singers after their performance is completed.' : 'Notes are private to the host.');
  } catch (error: any) {
    setNoteSharingMessage(error.message || 'Unable to save note sharing.');
  } finally { setSavingNoteSharing(false); }
}

async function saveJudgeCount() {
  const count = Number(judgeCountDraft);
  const minimum = olympicScoring ? 5 : 1;
  if (!Number.isInteger(count) || count < minimum) {
    setJudgeCountMessage(`Enter at least ${minimum} judges.`);
    return;
  }
  if (event?.is_show_ended || !(event as any)?.tournament_event_id || savingJudgeCount) return;
  setSavingJudgeCount(true);
  setJudgeCountMessage('');
  try {
    const { data, error } = await supabase.from('tournament_events')
      .update({ expected_judges: count })
      .eq('id', (event as any).tournament_event_id)
      .select('expected_judges').single();
    if (error) throw error;
    setExpectedTournamentJudges(data.expected_judges);
    setJudgeCountMessage('Judge count saved. Ballot tracking now uses this count.');
  } catch (error: any) {
    setJudgeCountMessage(error.message || 'Unable to save judge count.');
  } finally {
    setSavingJudgeCount(false);
  }
}

function countCompleteJudgeBallots(
  rows: { device_id?: string | null; category_id?: string | null }[],
  categoryIds: string[]
) {
  if (!categoryIds.length) return 0;
  const ballots = new Map<string, Set<string>>();
  for (const vote of rows) {
    if (!vote.device_id || !vote.category_id) continue;
    const ballot = ballots.get(vote.device_id) || new Set<string>();
    ballot.add(vote.category_id);
    ballots.set(vote.device_id, ballot);
  }
  return [...ballots.values()].filter((ballot) =>
    categoryIds.every((id) => ballot.has(id))
  ).length;
}

async function toggleShowPause() {
  if (pauseBusy || !event) return;
  setPauseBusy(true); setPauseError('');
  try {
    const {error} = await supabase.rpc('set_show_paused', {p_event_id:eventId,p_paused:!event.show_paused_at});
    if (error) throw error;
    await loadEvent();
  } catch (error:any) { setPauseError(error.message || 'Unable to pause the show.'); }
  finally { setPauseBusy(false); }
}

async function nextSinger(automatic = false) {
  if (event?.show_paused_at) return;
  if (advanceInFlightRef.current) return;
  advanceInFlightRef.current = true;
  setAdvancingSinger(true);

  try {
    const completedId = event?.current_performance_id;
    const isTournament =
      (event as any)?.competition_mode === 'tournament';

    if (isTournament && completedId && (event as any)?.judging_enabled !== false) {
      if (automatic) setPendingKaraFunAdvanceId(completedId);

      // Read persisted ballots and configuration, rather than a possibly
      // stale render or the first category received over Realtime.
      const [judgeResult, categoryResult, voteResult] = await Promise.all([
        supabase.from('tournament_events').select('expected_judges')
          .eq('id', (event as any).tournament_event_id).maybeSingle(),
        supabase.from('vote_categories').select('id').eq('event_id', eventId),
        supabase.from('scoring_votes').select('device_id, category_id')
          .eq('event_id', eventId).eq('performance_id', completedId),
      ]);

      if (judgeResult.error || categoryResult.error || voteResult.error) {
        if (!automatic) alert('Unable to verify judge ballots. Please try again.');
        return;
      }

      const expected = judgeResult.data?.expected_judges;
      if (!expected || !categoryResult.data?.length) {
        if (!automatic) alert('Set the expected judge count and judging categories before advancing competitors.');
        return;
      }

      const received = countCompleteJudgeBallots(
        voteResult.data || [], categoryResult.data.map((category) => category.id)
      );
      if (received < expected) {
        if (!automatic) alert(
          `Waiting for judge ballots: ${received} of ${expected} complete. The current singer will stay open until all judges submit.`
        );
        return;
      }
    }

    setPendingKaraFunAdvanceId(null);

    if (completedId) {
      const { error: completeError } =
        await supabase
          .from('performances')
          .update({
            status: 'completed',
          })
          .eq('id', completedId);

      if (completeError) {
        alert(completeError.message);
        return;
      }
    }

    const next =
  rotatedQueue.find(
    (performance) =>
      performance.id !==
        completedId &&
      performance.status !==
        'completed' &&
      performance.status !==
        'skipped' &&
      isTournamentPerformanceReady(
        performance
      )
  );

    if (!next) {
  const isTournament =
    (event as any)?.competition_mode ===
    'tournament';

  alert(
    isTournament
      ? 'No other competitors are ready. Check in the remaining singers and make sure they have selected songs.'
      : 'No more singers in the queue.'
  );

  return;
}

    const { error } = await supabase
      .from('events')
      .update({
        current_performance_id: next.id,
        current_performance_started_at:
          null,
        is_voting_open: true,
      })
      .eq('id', eventId);

    if (error) {
      alert(error.message);
      return;
    }

    setPendingKaraFunAdvanceId(null);
    await loadAll();
  } finally {
    advanceInFlightRef.current = false;
    setAdvancingSinger(false);
  }
}

nextSingerRef.current = nextSinger;

  async function toggleVoting(open: boolean) {
    const { error } = await supabase
      .from('events')
      .update({ is_voting_open: open })
      .eq('id', eventId);

    if (error) {
      alert(error.message);
      return false;
    }

    await loadEvent();
  }

async function toggleSignups() {
  const signupsAreOpen =
    event?.signups_open !== false;

  const nextSignupsOpen =
    !signupsAreOpen;

  if (
    !nextSignupsOpen &&
    !confirm(
      'Close singer signups for tonight? Singers will no longer be able to join or add songs.'
    )
  ) {
    return;
  }

  const accountId =
    await getMyAccountId();

  if (!accountId) return;

  const { error } = await supabase
    .from('events')
    .update({
      signups_open:
        nextSignupsOpen,
    })
    .eq('id', eventId)
    .eq('account_id', accountId);

  if (error) {
    alert(error.message);
    return;
  }

  setEvent((currentEvent) =>
    currentEvent
      ? {
          ...currentEvent,
          signups_open:
            nextSignupsOpen,
        }
      : currentEvent
  );

  await loadAll();
}

async function saveBlockedSongs(blocked_songs: BlockedSong[]) {
  const hostAccountId = await getMyAccountId();
  if (!hostAccountId) throw new Error('Sign in as the host to update blocked songs.');
  const { data, error } = await supabase
    .from('events')
    .update({ blocked_songs })
    .eq('id', eventId)
    .eq('account_id', hostAccountId)
    .select('blocked_songs')
    .single();
  if (error) throw new Error(error.message);
  setEvent(current => current ? { ...current, blocked_songs: data.blocked_songs } : current);
}

async function toggleExplicitSongs() {
  if (!karafunChannel) {
    alert('Connect a KaraFun catalog before excluding explicit songs.');
    return;
  }

  const accountId = await getMyAccountId();
  if (!accountId) return;
  const exclude_explicit_songs = event?.exclude_explicit_songs !== true;
  const { error } = await supabase
    .from('events')
    .update({ exclude_explicit_songs })
    .eq('id', eventId)
    .eq('account_id', accountId);
  if (error) {
    alert(error.message);
    return;
  }
  setEvent((current) => current ? { ...current, exclude_explicit_songs } : current);
}

async function updateHostIQControls(
  updates: Partial<
    Pick<
      EventRow,
      | 'host_target_end_time'
      | 'host_iq_buffer_minutes'
      | 'signups_open'
      | 'additional_songs_open'
    >
  >
) {
  const accountId = await getMyAccountId();

  if (!accountId) return false;

  const { error } = await supabase
    .from('events')
    .update(updates)
    .eq('id', eventId)
    .eq('account_id', accountId);

  if (error) {
    alert(error.message);
    return false;
  }

  setEvent((currentEvent) =>
    currentEvent
      ? { ...currentEvent, ...updates }
      : currentEvent
  );

  return true;
}

async function saveHostIQSettings(
  targetEndTime: string,
  bufferMinutes: number
) {
  await updateHostIQControls({
    host_target_end_time: targetEndTime,
    host_iq_buffer_minutes: bufferMinutes,
  });
}

async function handleHostIQAction(
  action: Exclude<HostIQAction, null>
) {
  if (action === 'close_additional_songs') {
    await updateHostIQControls({
      additional_songs_open: false,
    });
    return;
  }

  if (action === 'close_all_signups') {
    await updateHostIQControls({
      signups_open: false,
      additional_songs_open: false,
    });
    return;
  }

  await updateHostIQControls({
    signups_open: true,
    additional_songs_open: true,
  });
}

function buildAIHostIQContext():AIHostBriefingRequest {
  return {
    eventId,
    targetEndTime: event?.host_target_end_time || '',
    bufferMinutes: event?.host_iq_buffer_minutes ?? 10,
    averageMinutes: pace.averageMinutes,
    isLiveEstimate: pace.isLiveEstimate,
    sampleSize: pace.sampleSize,
    queueMinutes: estimatedQueueMinutes,
    projectedEndTime: projectedQueueEndTime,
    remainingSongs: hostQueueItems.length,
    remainingSingers: remainingSingerCount,
    signupsOpen: event?.signups_open !== false,
    additionalSongsOpen: event?.additional_songs_open !== false,
    showStarted: Boolean(current),
    votingOpen: Boolean(event?.is_voting_open),
    karaFunConnected: karafunConnected,
    watchdogFindings: watchdogAlerts.map(({kind,title,message,suggestion})=>({kind,title,message,suggestion})),
    recommendation: {
      status: hostIQRecommendation.status,
      title: hostIQRecommendation.title,
      message: hostIQRecommendation.message,
      capacitySongs: hostIQRecommendation.capacitySongs,
    },
  };
}

async function generateAIHostBriefing(): Promise<AIHostBriefing> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error('Please sign in again to generate an AI briefing.');
  }

  const requestBody = buildAIHostIQContext();

  const response = await fetch('/api/host-iq/briefing', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(requestBody),
  });

  const data = (await response.json()) as {
    briefing?: AIHostBriefing;
    error?: string;
  };

  if (!response.ok || !data.briefing) {
    throw new Error(data.error || 'The AI briefing is temporarily unavailable.');
  }

  return data.briefing;
}

async function askAIHostIQ(question:string,history:HostIQChatMessage[]):Promise<string>{
 const {data:{session}}=await supabase.auth.getSession();
 if(!session?.access_token)throw new Error('Please sign in again to ask Host IQ.');
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),25000);
 try{
  const response=await fetch('/api/host-iq/chat',{
   method:'POST',headers:{Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},signal:controller.signal,
   body:JSON.stringify({eventId,question,history:history.slice(-8).map(m=>({...m,content:m.content.slice(0,3000)})),
    context:{...buildAIHostIQContext(),localTime:new Date().toLocaleString(),timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone}})
  });
  const data=await response.json();
  if(!response.ok||!data.answer)throw new Error(data.error||'Host IQ could not answer right now.');
  return data.answer;
 }catch(error:any){
  if(error.name==='AbortError')throw new Error('Host IQ took too long to respond. Please try again.');
  throw error;
 }finally{clearTimeout(timer);}
}

async function toggleAdditionalSongs() {
  await updateHostIQControls({
    additional_songs_open:
      event?.additional_songs_open === false,
  });
}

async function toggleQrSetting(
  field: 'show_signup_qr' | 'show_voting_qr' | 'show_peoples_choice_qr' | 'show_checkin_qr',
  value: boolean
) {
  const { error } = await supabase
    .from('events')
    .update({ [field]: value })
    .eq('id', eventId);

  if (error) {
    alert(error.message);
    return false;
  }

  await loadEvent();
}
  
  const current = performances.find((p) => p.id === event?.current_performance_id);

 const rotatedQueue = useMemo(
  () =>
    buildRotationQueue(
      performances,
      event?.current_performance_id
    ),
  [
    performances,
    event?.current_performance_id,
  ]
);

useEffect(() => {
  currentPerformanceRef.current =
    current || null;

  rotatedQueueRef.current =
    rotatedQueue;
}, [current, rotatedQueue]);

// useEffect(() => {
//   if (
//     !karafunConnected ||
//     !karafunPlayerOnline ||
//     !karafunQueueSynced
//   ) {
//     return;
//   }

//   const topTwo = rotatedQueue
//     .filter(
//       (performance) =>
//         performance.song_title?.trim()
//     )
//     .slice(0, 2);

//   topTwo.forEach((performance) => {
//     if (
//       karafunSentPerformanceIds.has(
//         performance.id
//       )
//     ) {
//       return;
//     }

//     if (
//       karafunSendingPerformanceIdsRef.current.has(
//         performance.id
//       )
//     ) {
//       return;
//     }

//     void sendPerformanceToKaraFun(
//       performance
//     );
//   });
// }, [
//   rotatedQueue,
//   karafunConnected,
//   karafunPlayerOnline,
//   karafunSentPerformanceIds,
//   karafunQueueSynced,
// ]);

useEffect(() => {
  if (
    !karafunConnected ||
    !karafunPlayerOnline ||
    !karafunQueueSynced
  ) {
    return;
  }

  syncKaraFunQueueOrder();
}, [
  rotatedQueue,
  current,
  karafunQueueItems,
  karafunConnected,
  karafunPlayerOnline,
  karafunQueueSynced,
  karafunControlPending,
]);

const completedPerformanceCount = performances.filter(
  (performance) => performance.status === 'completed'
).length;

const songHistory = useMemo(
  () => performances
    .filter((performance) => performance.status === 'completed')
    .sort((a, b) => {
      const firstTime = Date.parse(a.completed_at || a.created_at);
      const secondTime = Date.parse(b.completed_at || b.created_at);

      return firstTime - secondTime ||
        a.created_at.localeCompare(b.created_at) ||
        a.id.localeCompare(b.id);
    }),
  [performances]
);

const isBrandNewEmptyShow =
  rotatedQueue.length === 0 &&
  completedPerformanceCount === 0;

const isFinishedEmptyShow =
  rotatedQueue.length === 0 &&
  completedPerformanceCount > 0;

const hostQueueItems: SVHostQueueItem[] =
  rotatedQueue.map((performance, index) => {
    const isCurrent =
      performance.id ===
      event?.current_performance_id;

    const firstWaitingIndex =
  rotatedQueue.findIndex(
    (item) =>
      item.id !==
        event?.current_performance_id &&
      item.status !== 'completed' &&
      item.status !== 'skipped' &&
      isTournamentPerformanceReady(item)
  );

    const isNext =
      !isCurrent &&
      index === firstWaitingIndex;

    const needsSong =
      !performance.song_title?.trim();

    const isTournament =
  (event as any)?.competition_mode ===
  'tournament';

    const checkedInAt =
      (performance as any)
        .checked_in_at || null;

    const tournamentReadiness =
      !isTournament
        ? null
        : checkedInAt &&
          !needsSong
        ? 'ready'
        : checkedInAt
        ? 'song_needed'
        : 'not_checked_in';

    return {
      id: performance.id,
            singerName:
        performance.singer_name,

      duetPartnerName:
        performance.duet_partner_name ||
        undefined,

      songTitle: needsSong
        ? 'Song Needed'
        : performance.song_title,

      artist: needsSong
        ? undefined
        : performance.artist ||
          undefined,

      performanceNote:
        performance.performance_note ||
        undefined,

      photoUrl:
        performance.singer_profiles
          ?.photo_url || null,

      round: 1,

      status: isCurrent
        ? 'current'
        : isNext
        ? 'next'
        : 'waiting',

      tournamentReadiness,

      performance,
    };
  });

const pace = calculateAverageSongMinutes(
  performances.filter(
    (performance) =>
      performance.status === 'completed'
  )
);

const currentElapsedMinutes =
  current &&
  event?.current_performance_started_at
    ? Math.max(
        0,
        ((event?.show_paused_at ? new Date(event.show_paused_at).getTime() : Date.now()) -
          new Date(
            event.current_performance_started_at
          ).getTime()) /
          60_000
      )
    : 0;

const waitingSongCount = hostQueueItems.filter(
  (item) => item.status !== 'current'
).length;

const currentSongMinutes = current
  ? Math.max(
      1,
      pace.averageMinutes -
        currentElapsedMinutes
    )
  : 0;

const estimatedQueueMinutes = Math.max(
  0,
  Math.round(
    waitingSongCount * pace.averageMinutes +
      currentSongMinutes
  )
);

const projectedQueueEndTime =
  estimatedQueueMinutes > 0
    ? new Date(
        Date.now() +
          estimatedQueueMinutes * 60_000
      ).toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

const remainingSingerCount = new Set(
  hostQueueItems.map((item) =>
    item.singerName.trim().toLowerCase()
  )
).size;

const hostIQRecommendation =
  buildHostIQRecommendation({
    targetTime:
      event?.host_target_end_time || '',
    now: new Date(),
    projectedQueueMinutes:
      estimatedQueueMinutes,
    averageMinutes: pace.averageMinutes,
    bufferMinutes:
      event?.host_iq_buffer_minutes ?? 10,
    signupsOpen:
      event?.signups_open !== false,
    additionalSongsOpen:
      event?.additional_songs_open !== false,
  });

const fairQueue = useMemo(() => {
  const sorted = [...performances].sort((a, b) => a.queue_order - b.queue_order);
  const singerCounts = new Map<string, number>();
  const firstSeen = new Map<string, number>();

  return sorted
    .map((p) => {
      const singer = p.singer_name.trim().toLowerCase();

      if (!firstSeen.has(singer)) {
        firstSeen.set(singer, p.queue_order);
      }

      const round = (singerCounts.get(singer) || 0) + 1;
      singerCounts.set(singer, round);

      return {
        ...p,
        round,
        firstOrder: firstSeen.get(singer) || p.queue_order
      };
    })
    .sort((a, b) => a.round - b.round || a.firstOrder - b.firstOrder);
}, [performances]);
 const upNext = rotatedQueue.find(
  p =>
    p.id !== event?.current_performance_id &&
    p.status !== 'completed' &&
    p.status !== 'skipped'
);

const watchdogNext=rotatedQueue.find(p=>p.id!==current?.id&&p.status!=='completed'&&p.status!=='skipped'&&isTournamentPerformanceReady(p))||null;
const watchdogSignature=JSON.stringify([current?.id,watchdogNext?.id,karafunConnected,karafunPlayerOnline,karafunPlaybackState,
 karafunPlaybackSinger,karaFunCurrentTitleRef.current,karaFunCurrentItemIdRef.current,karafunQueueItems,karaFunRecoveringRef.current]);
useEffect(()=>{
 watchdogSnapshotRef.current={signature:watchdogSignature,since:Date.now()};
},[watchdogSignature]);
const watchdogAlerts=detectHostQueueIssues({
 performances,current:current?{...current,singer_name:getKaraFunSingerName(current)}:null,
 next:watchdogNext?{...watchdogNext,singer_name:getKaraFunSingerName(watchdogNext)}:null,
 startedAt:event?.current_performance_started_at||null,now:watchdogNow,averageMinutes:pace.averageMinutes,
 showEnded:event?.is_show_ended===true,tournament:(event as any)?.competition_mode==='tournament',
 karaFun:{connected:karafunConnected,online:karafunPlayerOnline,recovering:karaFunRecoveringRef.current,state:karafunPlaybackState,
  singer:karafunPlaybackSinger,title:karaFunCurrentTitleRef.current,currentItemId:karaFunCurrentItemIdRef.current,
  stableForMs:watchdogSnapshotRef.current.signature===watchdogSignature?Math.max(0,watchdogNow-watchdogSnapshotRef.current.since):0,
  queue:karafunQueueItems}
});

function reviewWatchdogAlert(issue:WatchdogAlert){
 if(issue.action==='review_karafun'){
  document.getElementById('watchdog-mission-controls')?.scrollIntoView({behavior:'smooth',block:'center'});
  return;
 }
 const performance=performances.find(p=>p.id===issue.performanceId);
 if(performance){setSingerView(false);startEditing(performance);}
 setTimeout(()=>document.getElementById('watchdog-host-queue')?.scrollIntoView({behavior:'smooth',block:'start'}),100);
}

async function fixWatchdogAlert(issue:WatchdogAlert):Promise<string>{
 if(watchdogFixBusyRef.current)return 'Another fix is already running.';
 if(!watchdogAlerts.some(a=>a.id===issue.id&&a.fixAction===issue.fixAction))return 'This alert has changed. Review the latest queue.';
 if(issue.fixAction==='advance_singer'&&!window.confirm('Confirm this performance has finished and advance to the next singer?'))return 'No changes made.';
 watchdogFixBusyRef.current=true;
 try{
  const {data:latest,error}=await supabase.from('events').select('current_performance_id,is_show_ended').eq('id',eventId).eq('account_id',accountId).single();
  if(error)throw error;
  if(latest.is_show_ended)return 'The show has ended. No changes made.';
  if(issue.fixAction==='move_next_round'){
   const p=performances.find(p=>p.id===issue.performanceId);
   if(!p||p.id===latest.current_performance_id||p.status==='completed'||p.status==='skipped')return 'This song is no longer eligible to move. Review the queue.';
   const {data:fresh,error:targetError}=await supabase.from('performances').select('round,status').eq('id',p.id).eq('event_id',eventId).eq('account_id',accountId).single();
   if(targetError)throw targetError;
   if(fresh.round!==p.round||fresh.status!==p.status)return 'The song’s round or status has changed. Refresh and review the new queue.';
   await moveSingerToNextRound(p.id,issue.fixRound);
   return 'Round move requested. The watchdog will recheck the updated queue.';
  }
  if(issue.fixAction==='sync_karafun'){
   if(!karafunConnected||!karafunPlayerOnline||karaFunRecoveringRef.current)return 'Wait for the KaraFun connection to settle before syncing.';
   if(karaFunQueueSyncInFlightRef.current||karaFunPendingSkipAdvanceRef.current)return 'KaraFun is already syncing or skipping. Wait for that operation to finish.';
   await syncKaraFunQueueOrder();
   return 'KaraFun queue sync requested. Allow a few seconds for the alignment check to update.';
  }
  if(issue.fixAction==='advance_singer'){
   if(latest.current_performance_id!==issue.performanceId)return 'The current singer has already changed. No changes made.';
   await nextSinger();
   return 'Advancement checked. Any missing tournament ballots will keep the current singer open.';
  }
  return 'Review this issue manually before making changes.';
 }finally{watchdogFixBusyRef.current=false;}
}

useEffect(() => {
  if (!event?.current_performance_id) return;

  let cancelled = false;
  const onDeckPerformanceId = upNext?.id || null;

  async function syncSingerSmsAlerts() {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token || cancelled) return;

    try {
      await fetch('/api/sms/sync-queue', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          eventId,
          onDeckPerformanceId,
        }),
      });
    } catch (error) {
      // Queue operation must never be interrupted by an optional alert failure.
      console.error('Unable to synchronize singer SMS alerts:', error);
    }
  }

  void syncSingerSmsAlerts();

  return () => {
    cancelled = true;
  };
}, [eventId, event?.current_performance_id, upNext?.id]);

useEffect(() => {
  if (!eventId) return;
  let active = true;
  async function refreshSmsStatus() {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token || !active) return;
      const response = await fetch(`/api/sms/show-status?eventId=${encodeURIComponent(eventId)}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
        cache: 'no-store',
      });
      if (!response.ok) return;
      const result = await response.json();
      if (active) setSmsShowStatus(result.alerts || []);
    } catch (error) {
      console.error('Unable to refresh singer text status:', error);
    }
  }
  void refreshSmsStatus();
  const timer = setInterval(() => void refreshSmsStatus(), 15000);
  return () => { active = false; clearInterval(timer); };
}, [eventId, performances.length, event?.current_performance_id]);
  const leaderboard = useMemo(() => {
  const singerScores = new Map<
    string,
    {
      singer_name: string;
      totalScore: number;
      totalVotes: number;
      performances: number;
      tiebreakerScore: number;
    }
  >();

  performances.forEach((p) => {
    if (p.status === 'skipped' || (p.status !== 'completed' && p.id !== event?.current_performance_id)) return;
    const pv = votes.filter((v) => v.performance_id === p.id);

    if (pv.length === 0) return;

    const olympicResult = olympicScoring && expectedTournamentJudges && expectedTournamentJudges >= 5
      ? calculateJudgeScore(pv as any[], categories.map((category) => category.id),
          { olympic: true, expectedJudges: expectedTournamentJudges })
      : null;
    if (olympicScoring && (p.status === 'skipped' || !olympicResult || olympicResult.averageScore === null)) return;
    const performanceAverage = olympicResult?.averageScore ??
      pv.reduce((sum, v) => sum + v.score, 0) / pv.length;

    const key = p.singer_name.trim().toLowerCase();

    if (!singerScores.has(key)) {
      singerScores.set(key, {
  singer_name: p.singer_name,
  totalScore: 0,
  totalVotes: 0,
  performances: 0,
  tiebreakerScore: 0
      });
    }

    const singer = singerScores.get(key)!;

    singer.totalScore += performanceAverage;

   const tiebreakerCategory = categories.find(
  (c) =>
    c.category_name.trim().toLowerCase() ===
    (event as any)?.tiebreaker_category_name?.trim().toLowerCase()
);

const tiebreakerVotes = pv.filter(
  (v) => (v as any).category_id === tiebreakerCategory?.id &&
    (!olympicResult || olympicResult.retainedJudgeIds.includes((v as any).device_id))
);
    
if (tiebreakerVotes.length > 0) {
  const tiebreakerAverage =
    tiebreakerVotes.reduce((sum, v) => sum + v.score, 0) / tiebreakerVotes.length;

  singer.tiebreakerScore += tiebreakerAverage;
}

    singer.totalVotes += pv.length;
    singer.performances += 1;
  });

  return Array.from(singerScores.values())
    .map((s) => ({
      ...s,
      averageScore: s.totalScore / s.performances
    }))
  .sort((a, b) => {
  const scoreDiff = b.averageScore - a.averageScore;

  if (Math.abs(scoreDiff) > 0.001) {
    return scoreDiff;
  }

  return (b.tiebreakerScore / b.performances || 0) - (a.tiebreakerScore / a.performances || 0);
})
}, [performances, votes, categories, event, olympicScoring, expectedTournamentJudges]);
 
  const singers = Array.from(
  new Set(
    rotatedQueue
      .filter((p) => p.status !== 'completed')
      .map((p) => p.singer_name)
  )
);
  
  const activeQueue = performances
  .filter((p) => p.status !== 'completed' && p.status !== 'skipped')
  .sort((a: any, b: any) => {
    const roundDiff = (a.round || 1) - (b.round || 1);
    if (roundDiff !== 0) return roundDiff;

    return a.queue_order - b.queue_order;
  });
  
const judgeBallotCount = new Set(
  votes.map((v: any) => `${v.performance_id}-${v.device_id}`)
).size;

const currentJudgeBallotCount =
  current ? countCompleteJudgeBallots(
    votes.filter((vote) => vote.performance_id === current.id) as any[],
    categories.map((category) => category.id)
  ) : 0;

const currentScoringComplete =
  Boolean(
    expectedTournamentJudges &&
    currentJudgeBallotCount >=
      expectedTournamentJudges
  );
  
useEffect(() => {
  if (!pendingKaraFunAdvanceId) return;
  if (pendingKaraFunAdvanceId !== event?.current_performance_id) {
    setPendingKaraFunAdvanceId(null);
    return;
  }
  // Keep checking persisted ballots even if a Realtime notification is delayed.
  const retry = () => { void nextSingerRef.current?.(true); };
  retry();
  const timer = window.setInterval(retry, 2000);
  return () => window.clearInterval(timer);
}, [pendingKaraFunAdvanceId, event?.current_performance_id]);

const currentPerformanceVotes =
  current
    ? votes.filter(
        (vote: any) =>
          vote.performance_id ===
          current.id
      )
    : [];

const currentOlympicScore = olympicScoring && expectedTournamentJudges && expectedTournamentJudges >= 5
  ? calculateJudgeScore(currentPerformanceVotes as any[], categories.map((category) => category.id),
      { olympic: true, expectedJudges: expectedTournamentJudges }) : null;
const currentAverageScore = olympicScoring ? currentOlympicScore?.averageScore ?? null
  : currentPerformanceVotes.length > 0
    ? currentPerformanceVotes.reduce((sum, vote) => sum + Number(vote.score || 0), 0) / currentPerformanceVotes.length
    : null;

const singerGroups = activeQueue.reduce((groups, p) => {
  const singer = p.singer_name.trim();

  if (!groups[singer]) {
    groups[singer] = [];
  }

  groups[singer].push(p);

  return groups;
}, {} as Record<string, typeof activeQueue>);

async function handleQueueReorder(
  draggedId: string,
  targetId: string
) {
  const accountId = await getMyAccountId();
  if (!accountId) return;

  const currentId =
    event?.current_performance_id;

  const draggedPerformance =
    rotatedQueue.find(
      (performance) =>
        performance.id === draggedId
    );

  const targetPerformance =
    rotatedQueue.find(
      (performance) =>
        performance.id === targetId
    );

  if (
    !draggedPerformance ||
    !targetPerformance
  ) {
    return;
  }

  const draggedRound =
    draggedPerformance.round || 1;

  const targetRound =
    targetPerformance.round || 1;

  // Dragging is only allowed within the
  // same round. Moving between rounds should
  // use "Move to Next Round".
  if (draggedRound !== targetRound) {
    return;
  }

  const sameRoundQueue =
    rotatedQueue.filter(
      (performance) =>
        performance.id !== currentId &&
        performance.status !== 'completed' &&
        performance.status !== 'skipped' &&
        (performance.round || 1) ===
          draggedRound
    );

  const oldIndex =
    sameRoundQueue.findIndex(
      (performance) =>
        performance.id === draggedId
    );

  const newIndex =
    sameRoundQueue.findIndex(
      (performance) =>
        performance.id === targetId
    );

  if (
    oldIndex === -1 ||
    newIndex === -1 ||
    oldIndex === newIndex
  ) {
    return;
  }

  const reordered = [...sameRoundQueue];

  const [movedPerformance] =
    reordered.splice(oldIndex, 1);

  reordered.splice(
    newIndex,
    0,
    movedPerformance
  );

  // Only establish manual ordering for
  // performances in THIS round.
  const updates = reordered.map(
    (performance, index) => ({
      id: performance.id,
      manual_queue_order: index + 1,
    })
  );

  if (queueOrderSavingRef.current) return;
  queueOrderSavingRef.current = true;
  ++performanceLoadRevisionRef.current;
  try {
  // Optimistic local update.
  setPerformances((current) =>
    current.map((performance) => {
      const update = updates.find(
        (item) =>
          item.id === performance.id
      );

      return update
        ? {
            ...performance,
            manual_queue_order:
              update.manual_queue_order,
          }
        : performance;
    })
  );

  const results = await Promise.all(
    updates.map((update) =>
      supabase
        .from('performances')
        .update({
          manual_queue_order:
            update.manual_queue_order,
        })
        .eq('id', update.id)
        .eq('event_id', eventId)
        .eq('account_id', accountId)
    )
  );

  const failedUpdate = results.find(
    (result) => result.error
  );

  if (failedUpdate?.error) {
    console.error(
      'Queue reorder failed:',
      failedUpdate.error
    );

    alert('Could not save the queue order. Please try again.');
  }
  } finally {
    queueOrderSavingRef.current = false;
    await loadPerformances();
  }
}

const hostAccessMessage = hostAccessNotice && (
  <p className="sv-card" role="status">
    {hostAccessNotice.text}{' '}
    {hostAccessNotice.signIn && <a href={hostLoginHref}>Sign in</a>}
  </p>
);

if (!accountLoaded) {
  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#020c2b',
        color: 'white',
        display: 'grid',
        placeItems: 'center',
      }}
    >
      {hostAccessMessage || "Verifying subscription…"}
    </div>
  );
}

if (!isSubscribed) {


  return (
  <div
    style={{
      minHeight: '100vh',
      background: '#020c2b',
      color: 'white',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      textAlign: 'center',
      padding: 24
    }}
  >
    
      <h1>Subscription Required</h1>

      <p style={{ maxWidth: 500 }}>
        Your StageVotes subscription is inactive.
        Please update your billing information to continue.
      </p>

      <button
        onClick={() => router.push('/account')}
        style={{
          marginTop: 20,
          background: '#38bdf8',
          color: '#0f172a',
          border: 'none',
          borderRadius: 999,
          padding: '12px 24px',
          fontWeight: 'bold',
          cursor: 'pointer'
        }}
      >
        Account
      </button>
    </div>
  );
}
  
  return (
<KaraFunVisibility.Provider value={!account?.singa_enabled}>
<SVShell
  title={event?.name || 'Host Dashboard'}
  subtitle={event?.venue || 'Live show control center'}
>
      
{hostAccessMessage}
<SVHostHero
  hasSelectedSinger={Boolean(current)}
  onStartTimer={current&&!event?.show_paused_at?()=>{void markPlaybackStarted();}:undefined}
  pausedAt={event?.show_paused_at}
  onNextSinger={current && !event?.show_paused_at ? () => { void nextSinger(); } : undefined}
  advancingSinger={advancingSinger}
  singerName={
    current?.singer_name || 'No current singer'
  }
  songTitle={
    current?.song_title || 'Waiting to begin'
  }
  artist={current?.artist || ''}
  votingOpen={!!event?.is_voting_open}
  judgeBallotCount={currentJudgeBallotCount}
  expectedJudges={expectedTournamentJudges}
  judgingEnabled={(event as any)?.judging_enabled !== false && categories.length > 0}
  showName={
    event?.name || 'Tonight’s Karaoke'
  }
  photoUrl={
  current?.singer_profiles?.photo_url || null
}
  startedAt={
    event?.current_performance_started_at ||
    null
  }
/>

{event?.show_paused_at && <div className="sv-card" role="status" style={{padding:16,marginBottom:16,border:'1px solid #f59e0b'}}>Show paused · The singer timer and automatic advancement are paused. Control music playback in your karaoke player, then select Resume Show when ready.</div>}
{pauseError && <p role="alert">{pauseError}</p>}
{performanceTimerError && <p role="alert">{performanceTimerError}</p>}
<div id="watchdog-mission-controls">
<SVMissionControl
  audienceUpdates={event && !event.is_show_ended ? <HostActivityAlerts key={eventId} eventId={eventId} /> : undefined}
  showPaused={Boolean(event?.show_paused_at)}
  pauseBusy={pauseBusy}
  onToggleShowPause={() => { void toggleShowPause(); }}
  onOpenStageDisplay={openStageDisplay}
  judgingEnabled={event?.judging_enabled === true}
  onStartShow={startShow}
  onEndShow={endShow}
  onAddSinger={() =>
    setShowSingerSignup(true)
  }
  onToggleVoting={() =>
    toggleVoting(!event?.is_voting_open)
  }
  onOpenDisplay={tvDisplay.open}
  onCloseDisplay={tvDisplay.isOpen ? tvDisplay.close : closeStageDisplay ??
    (karafunDisplayOpen || browserSidebarDisplay.isOpen ? () => {
      const desktop = (window as any).stagevotesDesktop;
      if (desktop?.toggleKarafunDisplay) desktop.toggleKarafunDisplay(eventId);
      else browserSidebarDisplay.close();
    } : undefined)}
  onCloseStageDisplay={closeStageDisplay}
  karafunDisplayOpen={karafunDisplayOpen || browserSidebarDisplay.isOpen}
  onOpenKaraFunDisplay={() => {
    const desktop = (window as any).stagevotesDesktop;
    if (desktop?.toggleKarafunDisplay) desktop.toggleKarafunDisplay(eventId);
    else if (browserSidebarDisplay.isOpen) browserSidebarDisplay.close();
    else browserSidebarDisplay.open();
  }}

  onAwards={() =>
    window.open(
      awardsPath(eventId, (event as any)?.competition_mode),
      '_blank'
    )
  }
  signupQrHref={`/audience/${eventId}`}
  karaokeSettingsHref={!karafunChannel.trim()
    ? (event?.venue_id ? `/account/venues/${event.venue_id}/settings` : '/account')
    : undefined}
  onConnectKaraFun={toggleKaraFunConnection}
  onPlayKaraFun={playKaraFunSong}
  onPauseKaraFun={() => { void controlKaraFun('pause'); }}
  onSkipKaraFun={() => { void controlKaraFun('skip'); }}
  karafunPauseReady={karafunConnected && karafunPlayerOnline && karafunPlaybackState === 4}
  karafunSkipReady={Boolean(karaFunSkipTargetReady())}
  karafunControlPending={karafunControlPending}
  karafunControlError={karafunControlError}
  karafunPlayHint={!current
    ? 'Start the show to select the first singer.'
    : karafunPlaybackSinger.trim().toLowerCase() !== getKaraFunSingerName(current).trim().toLowerCase()
      ? `${current.singer_name}’s song isn’t loaded in KaraFun yet. Check the KaraFun queue before playing.`
      : 'KaraFun isn’t ready to play yet. Check the player for the selected song.'}
  karafunPlaybackReady={
    karafunConnected &&
    karafunPlayerOnline &&
    [3, 5].includes(karafunPlaybackState ?? -1) &&
    getKaraFunSingerName(current).trim().toLowerCase() ===
      karafunPlaybackSinger.trim().toLowerCase() &&
    Boolean(karafunPlaybackSinger.trim())
  }
  karafunPlayPending={karafunPlayPending}
  karafunPlayError={karafunPlayError}
  karafunConnected={karafunConnected}
  karafunConnecting={karafunConnecting}
karafunConnectionError={karafunConnectionError}
karafunPlayerOnline={karafunPlayerOnline}
  karafunConnectionLost={!event?.is_show_ended && karaFunConnectedOnce && !(karafunConnected && karafunPlayerOnline)}
  showStarted={!!current}
  votingOpen={!!event?.is_voting_open}
  hasCurrentSinger={!!current}
  currentSingerName={current?.singer_name}
  nextSingerName={upNext?.singer_name}
  phonePlayback={event && !event.is_show_ended && !account?.singa_enabled && (
    <PhonePlaybackControls key={eventId} eventId={eventId}
      connected={karafunConnected && karafunPlayerOnline}
      currentId={current?.id} nextId={upNext?.id}
      controls={current && !event.show_paused_at && !karafunPlayPending && !karafunControlPending ? [
        ...([3, 5].includes(karafunPlaybackState ?? -1) && karafunPlaybackSinger.trim() &&
            karafunPlaybackSinger.trim().toLowerCase() === getKaraFunSingerName(current).trim().toLowerCase() ? ['play' as const] : []),
        ...(karafunPlaybackState === 4 ? ['pause' as const] : []),
        ...(karaFunSkipTargetReady() ? ['next' as const] : []),
      ] : []}
      execute={action => {
        if (action === 'play') void playKaraFunSong();
        else void controlKaraFun(action === 'next' ? 'skip' : 'pause', true);
      }}
    />)}
/>

</div>
<HostLyricsControls eventId={eventId} requested={stageControlRequested} onDisplayChange={setStageDisplay} onOpenDisplay={openStageDisplay}/>
{isBrandNewEmptyShow ? (
  <SVEmptyQueueState
    onAudienceAccess={() =>
      window.open(
        `/audience/${eventId}`,
        '_blank'
      )
    }
    onAddSinger={() =>
      setShowSingerSignup(true)
    }
  />
) : isFinishedEmptyShow ? (
  <SVFinishedQueueState
    onAddSinger={() =>
      setShowSingerSignup(true)
    }
    onOpenAwards={() =>
      window.open(
        awardsPath(eventId, (event as any)?.competition_mode),
        '_blank'
      )
    }
    onEndShow={endShow}
  />
) : (
  <div id="watchdog-host-queue">
  {event?.venue_id && <a href={`/account/venues/${event.venue_id}/badges?event=${eventId}`} target="_blank" rel="noreferrer" style={{display:'inline-block',margin:'12px 0',color:'#7dd3fc'}}>Create / award venue badges ↗</a>}
  {account?.singa_enabled && <SingaExperiment key={eventId} onPlaybackStart={()=>{requestStageLyrics();void markPlaybackStarted();}} paused={Boolean(event?.show_paused_at)} items={hostQueueItems} excludeExplicit={Boolean((event as any)?.exclude_explicit_songs)} onCompleted={(performanceId) => { if (performanceId === event?.current_performance_id) void nextSinger(true); }} />}
  <SVHostQueue
    items={hostQueueItems}
    completedCount={completedPerformanceCount}
    estimatedQueueMinutes={estimatedQueueMinutes}
    projectedEndTime={projectedQueueEndTime}
    singerView={singerView}
    editingId={editingId}
    editSingerName={editSingerName}
    editSongTitle={editSongTitle}
    editArtist={editArtist}
    editPerformanceNote={editPerformanceNote}
    onToggleSingerView={() =>
      setSingerView((current) => !current)
    }
    onEditSingerName={setEditSingerName}
    onEditSongTitle={setEditSongTitle}
    onEditArtist={setEditArtist}
    onEditPerformanceNote={setEditPerformanceNote}
    onStartEdit={(item) =>
      startEditing(item.performance)
    }
        onSaveEdit={saveEdit}

    onMoveSongEarlier={(performanceId) =>
      moveSingerSong(
        performanceId,
        'earlier'
      )
    }

    onMoveSongLater={(performanceId) =>
      moveSingerSong(
        performanceId,
        'later'
      )
    }

    onCancelEdit={cancelEditing}
    onChooseEditSong={() => {
    setPickerSongs([]);
    setShowEditSongPicker(true);
    }}
    onSkip={skipSinger}
    fitIntoRoundIds={getFitIntoRoundUpdates(performances, event?.current_performance_id)}
    onFitIntoRound={fitIntoCurrentRound}
    onMoveToNextRound={
    moveSingerToNextRound
    }
    onRemove={removeSinger}
    onCheckIn={checkInSinger}
    onReorder={handleQueueReorder}
    onSendToKaraFun={(item) =>
    sendPerformanceToKaraFun(item.performance)
    }
    karafunSentPerformanceIds={
    karafunSentPerformanceIds
    }
    karafunConnected={
    karafunConnected && karafunPlayerOnline
    }
/>
  </div>
)}




{(event as any)?.competition_mode ===
  'tournament' &&
  current &&
  expectedTournamentJudges && (
    <div className="sv-card sv-tournament-scoring-status">
      <div>
        <div className="sv-mobile-kicker">
          {olympicScoring ? 'Olympic Scoring · High and low judge totals excluded' : 'Competition Scoring'}
        </div>

        <strong>
          {current.singer_name}
        </strong>

        <div
          style={{
            marginTop: 4,
            color: '#94a3b8',
            fontSize: 13,
          }}
        >
          Judge ballots received
        </div>
        {!account?.singa_enabled && pendingKaraFunAdvanceId === current.id && (
          <p role="status" style={{ color: '#fdba74', marginTop: 8 }}>
            KaraFun changed songs. Waiting for all judge ballots before advancing.
          </p>
        )}
      </div>

      <div
        style={{
          textAlign: 'right',
        }}
      >
        <div
  style={{
    fontSize: 26,
    fontWeight: 900,
  }}
>
  {currentJudgeBallotCount}
  {' / '}
  {expectedTournamentJudges}
</div>

<div
  style={{
    marginTop: 4,
    color: '#94a3b8',
    fontSize: 13,
  }}
>
  Judges submitted
</div>
{currentOlympicScore?.excludedTotals.length === 2 && (
  <p style={{ color: '#94a3b8', fontSize: 13 }}>
    Excluded judge totals: {currentOlympicScore.excludedTotals.map((total) => total.toFixed(2)).join(' and ')}
  </p>
)}

{currentAverageScore !== null && (
  <div
    style={{
      marginTop: 10,
      fontSize: 16,
      fontWeight: 800,
    }}
  >
    {currentScoringComplete
      ? 'Final Score'
      : 'Current Average'}
    {': '}
    {(currentAverageScore * (event?.scoring_mode==='points'?20:1)).toFixed(2)} / {event?.scoring_mode==='points'?100:5}
  </div>
)}

<div
  style={{
    marginTop: 6,
    fontWeight: 800,
  }}
>
  {currentScoringComplete
    ? '✓ Scoring Complete'
    : `Waiting for ${
        expectedTournamentJudges -
        currentJudgeBallotCount
      } ${
        expectedTournamentJudges -
          currentJudgeBallotCount ===
        1
          ? 'judge'
          : 'judges'
      }`}
</div>
      </div>
    </div>
)}

{showFirstWelcome && (
  <SVFirstShowWelcome
    onDismiss={dismissFirstWelcome}

    onOpenDisplay={() => {
      setWelcomeDisplayOpened(true);

      tvDisplay.open();
    }}

    onShareSignupQr={() => {
      setWelcomeAudienceOpened(true);

      window.open(
        `/audience/${eventId}`,
        '_blank'
      );
    }}

    onAddSinger={() =>
      setShowSingerSignup(true)
    }

    displayComplete={welcomeDisplayOpened}
    audienceComplete={welcomeAudienceOpened}
    singerComplete={welcomeSingerAdded}
  />
)}

<section
  className="sv-card"
  style={{
    marginBottom: 16,
    border:
      event?.signups_open === false
        ? '1px solid rgba(239, 68, 68, 0.45)'
        : '1px solid rgba(56, 189, 248, 0.4)',
    background:
      event?.signups_open === false
        ? 'rgba(127, 29, 29, 0.16)'
        : 'rgba(14, 116, 144, 0.12)',
  }}
>
  <div
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 16,
      flexWrap: 'wrap',
    }}
  >
    <div>
      <strong style={{ fontSize:14 }}>{event?.signups_open === false ? 'Signups closed' : event?.additional_songs_open === false ? 'Signups open · Extra songs paused' : 'Signups open'}</strong>

    </div>

    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
      {event?.signups_open !== false && (
        <button
          type="button"
          onClick={toggleAdditionalSongs}
          style={{
            padding: '11px 16px',
            borderRadius: 10,
            border: '1px solid rgba(245, 158, 11, 0.55)',
            background: 'rgba(120, 53, 15, 0.22)',
            color: '#fde68a',
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          {event?.additional_songs_open === false
            ? 'Allow Additional Songs'
            : 'Pause Additional Songs'}
        </button>
      )}

      <button
        type="button"
        onClick={toggleSignups}
        style={{
          padding: '11px 16px',
          borderRadius: 10,
          border:
            event?.signups_open === false
              ? '1px solid rgba(56, 189, 248, 0.55)'
              : '1px solid rgba(239, 68, 68, 0.55)',
          background:
            event?.signups_open === false
              ? 'rgba(14, 116, 144, 0.25)'
              : 'rgba(127, 29, 29, 0.25)',
          color:
            event?.signups_open === false
              ? '#7dd3fc'
              : '#fca5a5',
          fontWeight: 800,
          cursor: 'pointer',
        }}
      >
        {event?.signups_open === false
          ? 'Reopen Signups'
          : 'Close Signups'}
      </button>
    </div>
  </div>

</section>

{singerRecoveryRequests.length > 0 && (
  <section
    className="sv-card"
    style={{
      marginBottom: 18,
      border:
        '1px solid rgba(249, 115, 22, 0.45)',
      background:
        'linear-gradient(145deg, rgba(124,45,18,.22), rgba(15,23,42,.96))',
    }}
  >
    <div className="sv-mobile-kicker">
      Singer Access Requests
    </div>

    <h2 style={{ margin: '6px 0 12px' }}>
      {singerRecoveryRequests.length}{' '}
      {singerRecoveryRequests.length === 1
        ? 'singer needs'
        : 'singers need'}{' '}
      help reconnecting
    </h2>

    <div style={{ display: 'grid', gap: 10 }}>
      {singerRecoveryRequests.map((request) => (
        <div
          key={request.id}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            padding: 12,
            borderRadius: 12,
            background: 'rgba(2, 8, 23, .5)',
          }}
        >
          <div>
            <strong>{request.requested_name}</strong>
            <div
              style={{
                marginTop: 3,
                color: '#94a3b8',
                fontSize: 13,
              }}
            >
              New browser wants access to this singer’s songs
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn-small"
              onClick={() =>
                resolveSingerRecovery(request, false)
              }
            >
              Deny
            </button>

            <button
              type="button"
              className="btn-small primary"
              onClick={() =>
                resolveSingerRecovery(request, true)
              }
            >
              Approve & Restore
            </button>
          </div>
        </div>
      ))}
    </div>
  </section>
)}

{(event as any)?.tournament_event_id && event?.judging_enabled === true && !event?.is_show_ended && (
  <details className="sv-host-song-history">
    <summary><span>⚙️ Show options</span><span className="sv-host-song-history-count">{expectedTournamentJudges || '—'} judges</span></summary>
    <div style={{ padding: 20 }}>
      <label htmlFor="show-judge-count"><strong>Judges scoring tonight</strong></label>
      <p>Update the number of judges expected to submit a complete ballot. This applies to every competitor in this show. Existing votes are kept.</p>
      {olympicScoring && <p>Olympic scoring requires at least five judges.</p>}
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <input id="show-judge-count" type="number" min={olympicScoring ? 5 : 1} step={1}
          value={judgeCountDraft} disabled={savingJudgeCount}
          onChange={(e) => { setJudgeCountDraft(e.target.value); setJudgeCountMessage(''); }}
          style={{ width: 100, padding: 12 }} />
        <button type="button" className="btn" disabled={savingJudgeCount} onClick={saveJudgeCount}>
          {savingJudgeCount ? 'Saving…' : 'Save judge count'}
        </button>
      </div>
      {judgeCountMessage && <p role="status">{judgeCountMessage}</p>}
    </div>
  </details>
)}

{judgePanelAvailable && event?.judging_enabled === true && (
  <section className="sv-card" style={{ margin: '20px 0', padding: 20 }}>
    <h2 style={{ marginTop: 0 }}>Judge readiness</h2>
    <p role="status">
      {current && expectedTournamentJudges && currentJudgeBallotCount >= expectedTournamentJudges
        ? '✓ All ballots received—ready to advance'
        : current ? `Waiting for ballots: ${currentJudgeBallotCount}${expectedTournamentJudges ? ' of ' + expectedTournamentJudges : ''} complete`
        : 'Judges can check in before the first singer.'}
    </p>
    <p style={{ color: '#94a3b8' }}>Connection status reflects activity within the last 60 seconds. A complete ballot counts even if the judge disconnects.</p>
    {judgeSessions.length === 0 && <p>No named judges have checked in yet.</p>}
    <div style={{ display: 'grid', gap: 12 }}>
      {judgeSessions.map(judge => {
        const rows = current ? votes.filter((v: any) => v.performance_id === current.id && v.device_id === judge.device_id) : [];
        const complete = categories.length > 0 && countCompleteJudgeBallots(rows as any[], categories.map(c => c.id)) > 0;
        const recent = judgePanelTime - new Date(judge.last_seen_at).getTime() < 60000;
        const note = judgeNotes.find(n => n.performance_id === current?.id && n.device_id === judge.device_id);
        return <div key={judge.device_id} style={{ padding: 14, border: '1px solid #334155', borderRadius: 12 }}>
          <strong>{judge.judge_name}</strong>
          <div style={{ color: complete ? '#4ade80' : '#fbbf24', marginTop: 4 }}>
            {complete ? '✓ Complete ballot submitted' : current ? 'Awaiting ballot' : 'Ready for the first singer'}
            {' · '}{recent ? 'Recently connected' : 'Connection not recently seen'}
          </div>
          {note?.note && <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>Notes: {note.note}</p>}
        </div>;
      })}
    </div>
    {!!expectedTournamentJudges && judgeSessions.length < expectedTournamentJudges && (
      <p>{expectedTournamentJudges - judgeSessions.length} expected judge slot(s) have not checked in with a name.</p>
    )}
    {current && votes.some((v: any) => v.performance_id === current.id && v.device_id && !judgeSessions.some(j => j.device_id === v.device_id)) && (
      <p>Some ballots were submitted before named check-in. They still count toward the ballot total.</p>
    )}
  </section>
)}

{judgePanelAvailable && event?.judging_enabled === true && (
  <details className="sv-host-song-history">
    <summary><span>📝 Judge note sharing</span><span className="sv-host-song-history-count">{(event as any)?.share_judge_notes ? 'Shared' : 'Private'}</span></summary>
    <div className={noteSharingStyles.content}>
      <label className={noteSharingStyles.setting}>
        <span className={noteSharingStyles.copy}>
          <strong>Share feedback with singers</strong>
          <span>Let singers see their own judge notes after their performance.</span>
        </span>
        <input
          className={noteSharingStyles.toggle}
          type="checkbox"
          role="switch"
          aria-label="Share judge notes with singers"
          checked={(event as any)?.share_judge_notes === true}
          disabled={savingNoteSharing}
          onChange={(e) => setNoteSharing(e.target.checked)}
        />
      </label>
      <p className={noteSharingStyles.hint}>
        Includes the judge’s name. Only signed-in singers can view their own feedback.
        Turning sharing off also hides previously shared notes.
      </p>
      {noteSharingMessage && <p className={noteSharingStyles.status} role="status">{noteSharingMessage}</p>}
    </div>
  </details>
)}

{(event?.show_peoples_choice_qr === true || Number((event as any)?.peoples_choice_weight) > 0 || peoplesChoiceResults.length > 0) && (
  <details className="sv-host-song-history">
    <summary>
      <span>👏 Singer People’s Choice</span>
      <span className="sv-host-song-history-count">{peoplesChoiceResults.reduce((sum, singer) => sum + singer.votes, 0)} votes</span>
    </summary>
    <div style={{ padding: '16px 20px' }}>
      <p style={{ marginTop: 0, color: '#94a3b8', fontSize: 14 }}>Audience votes for karaoke singers. Updates as votes arrive.</p>
      {peoplesChoiceResults.length === 0 ? <p>No audience votes yet.</p> : <>
        <p style={{ color: '#7dd3fc', fontWeight: 700 }}>
          {peoplesChoiceResults.filter(singer => singer.votes === peoplesChoiceResults[0].votes).length > 1 ? 'Tied leaders: ' : 'Current leader: '}
          {peoplesChoiceResults.filter(singer => singer.votes === peoplesChoiceResults[0].votes).map(singer => singer.singer_name).join(', ')}
        </p>
        <ol className="sv-host-song-history-list" aria-label="Singer audience vote totals">
          {peoplesChoiceResults.map(singer => <li key={singer.singer_name}>
            <div><strong>{singer.singer_name}</strong></div>
            <strong>{singer.votes} {singer.votes === 1 ? 'vote' : 'votes'}</strong>
          </li>)}
        </ol>
      </>}
    </div>
  </details>
)}
{(event as any)?.show_side_contest_controls === true && (
<details className="sv-host-song-history" style={{ margin: '20px 0' }}>
  <summary>
    <span>🏆 Separate audience contest</span>
    <span className="sv-host-song-history-count">Enabled</span>
  </summary>
  <div style={{ padding: 20 }}>
    <p style={{ marginTop: 0 }}>Run a costume contest or another audience vote alongside karaoke, with its own contestants and QR code.</p>
    <button type="button" onClick={() => setContestOpen(true)} className="btn">Manage contest →</button>
  </div>
</details>
)}

{event?.judging_enabled && <SVAIRecap eventId={eventId} kind="judge" audience="host" />}
{event?.is_show_ended && <SVAIRecap eventId={eventId} kind="show" audience="host" />}

{contestOpen && <div role="dialog" aria-modal="true" aria-label="Manage separate contest" style={{position:'fixed',inset:0,zIndex:10000,display:'flex',flexDirection:'column',background:'#07111f'}}>
  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',gap:12,padding:'10px 18px',background:'#101b2d',borderBottom:'1px solid #334155'}}>
    <span style={{color:'#e2e8f0',fontWeight:700}}>Separate contest · Karaoke and break music continue</span>
    <button type="button" className="btn" onClick={() => setContestOpen(false)}>← Back to show</button>
  </div>
  <iframe ref={contestFrameRef} title="Separate contest controls" src={`/host/${eventId}/contest?embedded=1`} style={{border:0,width:'100%',flex:1,minHeight:0,background:'#07111f'}} />
</div>}
{!account?.singa_enabled && <SVBreakMusic
  ref={breakMusicRef}
  connected={karafunConnected}
  online={karafunPlayerOnline}
  playbackState={karafunPlaybackState}
  commandPending={karafunPlayPending || Boolean(karafunControlPending)}
  ended={Boolean(event?.is_show_ended)}
/>}
<SVHostIQ
  eventId={eventId}
  watchdogAlerts={event?.show_paused_at ? [] : account?.singa_enabled ? watchdogAlerts.filter(alert => alert.action !== 'review_karafun') : watchdogAlerts}
  karaFunWatchdogAvailable={karafunConnected && karafunPlayerOnline}
  onReviewWatchdog={reviewWatchdogAlert}
  onFixWatchdog={fixWatchdogAlert}
  targetEndTime={
    event?.host_target_end_time || ''
  }
  bufferMinutes={
    event?.host_iq_buffer_minutes ?? 10
  }
  averageMinutes={pace.averageMinutes}
  isLiveEstimate={pace.isLiveEstimate}
  sampleSize={pace.sampleSize}
  queueMinutes={estimatedQueueMinutes}
  projectedEndTime={projectedQueueEndTime}
  remainingSongs={hostQueueItems.length}
  remainingSingers={remainingSingerCount}
  recommendation={hostIQRecommendation}
  onSaveSettings={saveHostIQSettings}
  onAction={handleHostIQAction}
  onGenerateBriefing={generateAIHostBriefing}
  onAskHostIQ={askAIHostIQ}
/>

{showEditSongPicker && (
  <div
    role="dialog"
    aria-modal="true"
    onClick={() =>
      setShowEditSongPicker(false)
    }
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 1200,
      display: 'grid',
      placeItems: 'center',
      padding: 20,
      background:
        'rgba(2, 6, 23, 0.78)',
      backdropFilter: 'blur(8px)',
    }}
  >
    <section
      className="sv-card"
      onClick={(event) =>
        event.stopPropagation()
      }
      style={{
        width: 'min(100%, 700px)',
        maxHeight:
          'calc(100vh - 40px)',
        overflowY: 'auto',
        padding: 24,
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent:
            'space-between',
          alignItems: 'center',
          marginBottom: 20,
        }}
      >
        <div>
          <div className="sv-mobile-kicker">
            Competition Song
          </div>

          <h2
            style={{
              margin: '4px 0 0',
            }}
          >
            Choose Song
          </h2>
        </div>

        <button
          type="button"
          onClick={() =>
            setShowEditSongPicker(false)
          }
        >
          ×
        </button>
      </div>

      <SVSongPicker
        songs={pickerSongs}
        loading={pickerLoading}
        onSearch={searchPickerSongs}
        onSelect={(selected) => {
          setSelectedEditSingaVersion(selected);
          setEditSongTitle(
            selected.title
          );

          setEditArtist(
            selected.artist || ''
          );

          setPickerSongs([]);
          setShowEditSongPicker(false);
        }}
      />
    </section>
  </div>
)}

<div className="sv-card" style={{ padding:'14px 18px', marginBottom:16, display:'flex', gap:18, flexWrap:'wrap', fontSize:14 }} aria-label="Show summary">
  <span><strong>{new Set(performances.map(p => p.singer_name.trim().toLowerCase())).size}</strong> singers tonight</span>
  <span><strong>{hostQueueItems.length}</strong> songs in rotation</span>
  <span><strong>{completedPerformanceCount}</strong> sung</span>
  {event?.judging_enabled === true && <><span><strong>{judgeBallotCount}</strong> judge ballots</span><span>Leader: <strong>{leaderboard[0]?.singer_name || 'No votes yet'}</strong></span></>}
</div>
<details className="sv-host-song-history"><summary><span>⚙️ Show settings</span><span className="sv-host-song-history-count">Preferences</span></summary>
<div style={{ padding:16 }}>
    {!account?.singa_enabled && <>
    <label style={{ display: 'flex', gap: 12, alignItems: 'center', fontWeight: 800, cursor: karafunChannel ? 'pointer' : 'not-allowed' }}>
      <input
        type="checkbox"
        checked={event?.exclude_explicit_songs === true}
        disabled={!karafunChannel}
        onChange={toggleExplicitSongs}
        style={{ width: 20, height: 20, accentColor: '#38bdf8' }}
      />
      Exclude explicit songs from singer choices
    </label>
    <p style={{ color: '#94a3b8', fontSize: 13, margin: '8px 0 0' }}>
      {karafunChannel
        ? 'Uses KaraFun’s explicit ratings. Unrated new songs stay hidden until the catalog is updated. Also enable KaraFun Parental Control to prevent playback outside StageVotes.'
        : 'Available when a KaraFun catalog is connected.'}
    </p>
    </>}
    <BlockedSongsSettings key={eventId} songs={event?.blocked_songs ?? []} onSave={saveBlockedSongs} />
    <div style={{ borderTop: '1px solid #334155', marginTop: 20, paddingTop: 18 }}>
      <label className={noteSharingStyles.setting}>
        <span className={noteSharingStyles.copy}>
          <strong>Show separate contest controls</strong>
          <span>For a costume contest or another audience vote alongside karaoke.</span>
        </span>
        <input className={noteSharingStyles.toggle} type="checkbox" role="switch"
          aria-label="Show separate audience contest controls"
          checked={(event as any)?.show_side_contest_controls === true}
          disabled={savingContestVisibility}
          onChange={async (e) => {
            const enabled = e.target.checked;
            setSavingContestVisibility(true);
            setContestVisibilityMessage('');
            try {
              const accountId = await getMyAccountId();
              if (!accountId) throw new Error('Please sign in again.');
              const { data, error } = await supabase.from('events')
                .update({ show_side_contest_controls: enabled })
                .eq('id', eventId).eq('account_id', accountId).select('id').single();
              if (error || !data) throw error || new Error('Unable to save show settings.');
              setEvent(previous => previous ? { ...previous, show_side_contest_controls: enabled } : previous);
              setContestVisibilityMessage(enabled ? 'Separate contest controls are visible.' : 'Separate contest controls are hidden.');
            } catch (error: any) {
              setContestVisibilityMessage(error?.code === 'PGRST204' || error?.code === '42703'
                ? 'Apply the contest visibility SQL update before changing this option.'
                : error?.message || 'Unable to save show settings.');
            } finally { setSavingContestVisibility(false); }
          }} />
      </label>
      <p style={{ color: '#94a3b8', fontSize: 13, marginBottom: 0 }}>Separate contestants and votes. Hiding these controls does not close an existing contest.</p>
      {(event as any)?.show_side_contest_controls === true && <p><button type="button" onClick={() => setContestOpen(true)} className="btn">Manage separate contest →</button></p>}
      {contestVisibilityMessage && <p role="status">{contestVisibilityMessage}</p>}
    </div>
  </div></details>

<SVLeagueShowLink eventId={eventId} />
<ShowShoutouts key={"shoutouts-" + eventId} eventId={eventId} host />
<SVEventPhotos key={eventId} eventId={eventId} host />

<details className="sv-host-song-history">
  <summary>
    <span>📱 Singer text alerts</span>
    <span className="sv-host-song-history-count">{smsShowStatus.length} opted in</span>
  </summary>
  {smsShowStatus.length === 0 ? (
    <p className="sv-host-song-history-empty">No singers have opted in to text alerts for this show.</p>
  ) : (
    <ol className="sv-host-song-history-list">
      {smsShowStatus.map((item) => (
        <li key={item.performanceId}>
          <div><strong>{item.singer}</strong><span>{item.song}</span></div>
          <div>
            On deck: {item.delivery.on_deck?.status || 'Waiting'}
            {item.delivery.on_deck?.errorCode ? ` (Twilio ${item.delivery.on_deck.errorCode})` : ''}
            {' · '}Up next: {item.delivery.you_are_up?.status || 'Waiting'}
            {item.delivery.you_are_up?.errorCode ? ` (Twilio ${item.delivery.you_are_up.errorCode})` : ''}
          </div>
        </li>
      ))}
    </ol>
  )}
</details>

<details className="sv-host-song-history">
  <summary>
    <span>🎵 Song history</span>
    <span className="sv-host-song-history-count">
      {songHistory.length} sung
    </span>
  </summary>

  {songHistory.length === 0 ? (
    <p className="sv-host-song-history-empty">No songs sung yet tonight.</p>
  ) : (
    <ol className="sv-host-song-history-list">
      {songHistory.map((performance) => (
        <li key={performance.id}>
          <div>
            <strong>{getKaraFunSingerName(performance)}</strong>
            <span>
              {performance.song_title}
              {performance.artist ? ` · ${performance.artist}` : ''}
            </span>
          </div>
        </li>
      ))}
    </ol>
  )}
</details>
  
{showSingerSignup && (
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="add-singer-title"
    onClick={() => setShowSingerSignup(false)}
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 1000,
      display: 'grid',
      placeItems: 'center',
      padding: 20,
      background: 'rgba(2, 6, 23, 0.78)',
      backdropFilter: 'blur(8px)',
    }}
  >
    <section
      className="sv-card"
      onClick={(event) =>
        event.stopPropagation()
      }
      style={{
        width: 'min(100%, 760px)',
        maxHeight: 'calc(100vh - 40px)',
        overflowY: 'auto',
        padding: 24,
        border:
          '1px solid rgba(56,189,248,0.24)',
        boxShadow:
          '0 28px 80px rgba(0,0,0,0.55)',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <div
            style={{
              color: '#38bdf8',
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              marginBottom: 6,
            }}
          >
            Manual Signup
          </div>

          <h2
            id="add-singer-title"
            style={{
              margin: 0,
              fontSize: 26,
            }}
          >
            Add Singer
          </h2>

          <p
            style={{
              margin: '7px 0 0',
              opacity: 0.65,
              fontSize: 14,
              lineHeight: 1.5,
            }}
          >
            Add a walk-up singer directly to the
            live queue.
          </p>
        </div>

        <button
          type="button"
          aria-label="Close signup"
          onClick={() => {
            setPerformanceNote('');
            setShowSingerSignup(false);
          }}
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            display: 'grid',
            placeItems: 'center',
            padding: 0,
            background:
              'rgba(255,255,255,0.06)',
            border:
              '1px solid rgba(255,255,255,0.1)',
            color: 'white',
            cursor: 'pointer',
            fontSize: 20,
          }}
        >
          ×
        </button>
      </div>

      <div
        style={{
          display: 'grid',
          gap: 18,
        }}
      >
        <div>
          <label
            htmlFor="host-singer-name"
            style={{
              display: 'block',
              marginBottom: 7,
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            Singer name
          </label>

         <div style={{ position: 'relative' }}>
  <input
    id="host-singer-name"
    value={singerName}
    onChange={(event) => {
      setSingerName(event.target.value);
      setShowSingerSuggestions(true);
    }}
    onFocus={() =>
      setShowSingerSuggestions(true)
    }
    placeholder="Search or enter singer name"
    autoComplete="off"
    autoFocus
  />

  {showSingerSuggestions &&
    singerName.trim() && (
      <div
        style={{
          position: 'absolute',
          top: 'calc(100% + 6px)',
          left: 0,
          right: 0,
          zIndex: 50,
          maxHeight: 220,
          overflowY: 'auto',
          background: '#071126',
          border:
            '1px solid rgba(148,163,184,0.25)',
          borderRadius: 12,
          boxShadow:
            '0 16px 40px rgba(0,0,0,0.4)',
        }}
      >
        {rememberedSingerNames
          .filter((name) =>
            name
              .toLowerCase()
              .includes(
                singerName
                  .trim()
                  .toLowerCase()
              )
          )
          .slice(0, 8)
          .map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                setSingerName(name);
                setShowSingerSuggestions(
                  false
                );
              }}
              style={{
                display: 'block',
                width: '100%',
                padding: '11px 13px',
                textAlign: 'left',
                background: 'transparent',
                border: 0,
                color: 'white',
                cursor: 'pointer',
              }}
            >
              {name}
            </button>
          ))}
      </div>
    )}
</div>

<div>
  <label
    htmlFor="host-duet-partner-name"
    style={{
      display: 'block',
      marginBottom: 7,
      fontSize: 13,
      fontWeight: 700,
    }}
  >
    Duet partner
    <span
      style={{
        marginLeft: 6,
        color: '#94a3b8',
        fontSize: 11,
        fontWeight: 500,
      }}
    >
      Optional
    </span>
  </label>

  <input
    id="host-duet-partner-name"
    value={duetPartnerName}
    onChange={(event) =>
      setDuetPartnerName(
        event.target.value
      )
    }
    placeholder="Enter partner’s name"
    autoComplete="off"
  />
</div>

  <label
    style={{
      display: 'block',
      marginBottom: 8,
      fontSize: 13,
      fontWeight: 700,
    }}
  >
    Find a song
  </label>

  <SVSongPicker
    songs={pickerSongs}
    onSearch={searchPickerSongs}
    loading={pickerLoading}
    onSelect={(selected) => {
  setSelectedSingaVersion(selected);
  setSongTitle(selected.title);
  setArtist(selected.artist);

  setSelectedKaraFunSongId(
    selected.karafunSongId ?? null
  );

  setSelectedKaraFunTitle(
    selected.karafunSongId
      ? selected.title
      : ''
  );

  setSelectedKaraFunArtist(
    selected.karafunSongId
      ? selected.artist
      : ''
  );

  setPickerSongs([]);
  setShowManualSongFields(false);
}}
   onSurpriseMe={async () => {
  setPickerLoading(true);

  try {
    if (!karafunChannel) {
      const hostCatalog = await searchHostCatalog(eventId, '', 100);
      if (hostCatalog.configured) {
        const queued = new Set(performances.filter(p => p.status !== 'completed').map(p => p.song_title.trim().toLowerCase()));
        const available = hostCatalog.songs.filter(song => !queued.has(song.title.trim().toLowerCase()));
        if (!available.length) { alert('No available catalog songs found. Try searching instead.'); return; }
        const song = available[Math.floor(Math.random() * available.length)];
        setSongTitle(song.title); setArtist(song.artist); setSelectedKaraFunSongId(null); setSelectedKaraFunTitle(''); setSelectedKaraFunArtist(''); setShowManualSongFields(false);
        return;
      }
    }
    /*
     * If KaraFun is configured, Surprise Me
     * should use KaraFun as the source of truth.
     */
    if (karafunChannel) {
      const surpriseTerms = [
        'love',
        'rock',
        'dance',
        'party',
        'country',
        'classic',
        'pop',
      ];

      const randomTerm =
        surpriseTerms[
          Math.floor(
            Math.random() *
              surpriseTerms.length
          )
        ];

      const response = await fetch(
        `https://www.karafun.com/${karafunChannel}/` +
          `?type=search` +
          `&q=${encodeURIComponent(randomTerm)}` +
          `&types=karaoke`
      );

      if (!response.ok) {
        throw new Error(
          `KaraFun search failed: ${response.status}`
        );
      }

      const data = await response.json();
      const eligibleSongs = await filterKaraFunSongs(
        eventId,
        (Array.isArray(data) ? data : []).slice(0, 100)
      );

      const availableSongs =
        eligibleSongs.filter(
          (result: any) =>
            !performances.some(
              (performance) =>
                performance.song_title
                  .trim()
                  .toLowerCase() ===
                  String(
                    result.title || ''
                  )
                    .trim()
                    .toLowerCase() &&
                performance.status !==
                  'completed'
            )
        );

      if (availableSongs.length === 0) {
        alert(
          'No available surprise songs were found.'
        );

        return;
      }

      const randomSong =
        availableSongs[
          Math.floor(
            Math.random() *
              availableSongs.length
          )
        ];

      setSongTitle(
        randomSong.title || ''
      );

      setArtist(
        randomSong.artist || ''
      );

      setSelectedKaraFunSongId(
        Number(randomSong.songId) || null
      );

      setSelectedKaraFunTitle(
        randomSong.title || ''
      );

      setSelectedKaraFunArtist(
        randomSong.artist || ''
      );

      setShowManualSongFields(false);

      return;
    }

    /*
     * No KaraFun configured:
     * fall back to StageVotes song catalog.
     */
    const { data, error } =
      await supabase
        .from('songs')
        .select('id, title, artist')
        .limit(100);

    if (error || !data?.length) {
      throw error ||
        new Error(
          'No StageVotes songs available.'
        );
    }

    const availableSongs =
      data.filter((result) => {
        return !performances.some(
          (performance) =>
            performance.song_title
              .trim()
              .toLowerCase() ===
              result.title
                .trim()
                .toLowerCase() &&
            performance.status !==
              'completed'
        );
      });

    if (availableSongs.length === 0) {
      alert(
        'No available surprise songs were found.'
      );

      return;
    }

    const randomSong =
      availableSongs[
        Math.floor(
          Math.random() *
            availableSongs.length
        )
      ];

    setSongTitle(randomSong.title);
    setArtist(randomSong.artist || '');

    setSelectedKaraFunSongId(null);
    setSelectedKaraFunTitle('');
    setSelectedKaraFunArtist('');

    setShowManualSongFields(false);
  } catch (error) {
    console.error(
      'Surprise song search failed:',
      error
    );

    alert(
      'We could not find a surprise song. Try again.'
    );
  } finally {
    setPickerLoading(false);
  }
}}
  />

  {songTitle && (
    <div
      style={{
        marginTop: 12,
        padding: 14,
        borderRadius: 12,
        background:
          'rgba(56,189,248,0.08)',
        border:
          '1px solid rgba(56,189,248,0.2)',
      }}
    >
      <div
        style={{
          color: '#38bdf8',
          fontSize: 11,
          fontWeight: 800,
          textTransform: 'uppercase',
          letterSpacing: '0.06em',
          marginBottom: 5,
        }}
      >
        Selected song
      </div>

      <strong>{songTitle}</strong>

      {artist && (
        <div
          style={{
            marginTop: 4,
            opacity: 0.65,
            fontSize: 13,
          }}
        >
          {artist}
        </div>
      )}
    </div>
  )}

  <button
    type="button"
    className="secondary"
    onClick={() =>
      setShowManualSongFields(
        (current) => !current
      )
    }
    style={{
      marginTop: 12,
      width: '100%',
    }}
  >
    {showManualSongFields
      ? 'Hide Manual Entry'
      : 'Can’t Find It? Enter Manually'}
  </button>

  {showManualSongFields && (
    <div
      style={{
        display: 'grid',
        gap: 14,
        marginTop: 14,
      }}
    >
      <div>
        <label
          htmlFor="host-song-title"
          style={{
            display: 'block',
            marginBottom: 7,
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          Song title
        </label>

        <input
          id="host-song-title"
          value={songTitle}
          onChange={(event) =>
            setSongTitle(
              event.target.value
            )
          }
          placeholder="Enter song title"
        />
      </div>

      <div>
        <label
          htmlFor="host-song-artist"
          style={{
            display: 'block',
            marginBottom: 7,
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          Artist
        </label>

        <input
          id="host-song-artist"
          value={artist}
          onChange={(event) =>
            setArtist(
              event.target.value
            )
          }
          placeholder="Enter artist"
        />
      </div>
    </div>
  )}

  <div style={{ marginTop: 16 }}>
    <label
      htmlFor="host-performance-note"
      style={{
        display: 'block',
        marginBottom: 7,
        fontSize: 13,
        fontWeight: 700,
      }}
    >
      Performance note
      <span
        style={{
          marginLeft: 6,
          color: '#94a3b8',
          fontSize: 11,
          fontWeight: 500,
        }}
      >
        Optional
      </span>
    </label>

    <textarea
      id="host-performance-note"
      value={performanceNote}
      onChange={(event) =>
        setPerformanceNote(
          event.target.value.slice(0, 500)
        )
      }
      rows={3}
      maxLength={500}
      placeholder="Example: Lower key, +2 semitones, or start after the intro"
      style={{
        width: '100%',
        resize: 'vertical',
      }}
    />

    <div
      style={{
        marginTop: 6,
        color: '#94a3b8',
        fontSize: 12,
        lineHeight: 1.45,
      }}
    >
      Visible to the host and saved with this queued song.
    </div>
  </div>
</div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 10,
          marginTop: 24,
          paddingTop: 20,
          borderTop:
            '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <button
          type="button"
          className="secondary"
          onClick={() => {
            setPerformanceNote('');
            setShowSingerSignup(false);
          }}
        >
          Cancel
        </button>

<button
  type="button"
  onClick={async () => {
    const added = await addPerformance();

if (added) {
  setWelcomeSingerAdded(true);
  setShowSingerSignup(false);
}
  }}
  style={{
    background: '#f97316',
    color: 'white',
    border: 'none',
    borderRadius: 10,
    padding: '12px 16px',
    fontWeight: 800,
    cursor: 'pointer',
  }}
>
  Add to Queue
</button>

      </div>
    </section>
  </div>
)}

</SVShell>
</KaraFunVisibility.Provider>
  );
    }



