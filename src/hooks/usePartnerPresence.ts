import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';
import * as Battery from 'expo-battery';
import { useYello } from '../context/YelloContext';
import { supabase } from '../services/supabase';
import { showInstantWebNotification } from '../services/webPush';
import {
  clearSpotifyTokens,
  fetchSpotifyCurrentlyPlaying,
  getStoredSpotifyTokens,
  SPOTIFY_CLIENT_ID,
} from '../services/spotify';

export interface LivePresenceState {
  isOnline: boolean;
  batteryLevel: number | null; // 0..100
  isCharging: boolean;
  timezone: string;
  lastSeenAt: string | null;
  spotifyTrack: string | null;
  spotifyArtist: string | null;
  spotifyAlbumArt: string | null;
  spotifyIsPlaying: boolean;
}

interface PresenceContextValue {
  myPresence: {
    batteryLevel: number | null;
    isCharging: boolean;
    timezone: string;
    spotify: {
      track: string | null;
      artist: string | null;
      albumArt: string | null;
      isPlaying: boolean;
    };
  };
  partnerPresence: LivePresenceState;
  refreshPresence: () => Promise<void>;
  sendBeeBuzz: () => Promise<void>;
  spotifyLinked: boolean;
  syncSpotifyNowPlaying: () => Promise<void>;
  disconnectSpotify: () => Promise<void>;
  isSpotifyConfigured: boolean;
}

const DEFAULT_TZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

const PresenceContext = createContext<PresenceContextValue | undefined>(undefined);

export function PresenceProvider({ children }: { children: React.ReactNode }) {
  const { session } = useYello();

  const [myBattery, setMyBattery] = useState<number | null>(null);
  const [myCharging, setMyCharging] = useState(false);
  const [spotifyLinked, setSpotifyLinked] = useState(false);
  const [mySpotify, setMySpotify] = useState<{
    track: string | null;
    artist: string | null;
    albumArt: string | null;
    isPlaying: boolean;
  }>({
    track: null,
    artist: null,
    albumArt: null,
    isPlaying: false,
  });

  const [partner, setPartner] = useState<LivePresenceState>({
    isOnline: false,
    batteryLevel: null,
    isCharging: false,
    timezone: DEFAULT_TZ,
    lastSeenAt: null,
    spotifyTrack: null,
    spotifyArtist: null,
    spotifyAlbumArt: null,
    spotifyIsPlaying: false,
  });

  const readDeviceBattery = useCallback(async () => {
    if (Platform.OS === 'web') {
      return { level: null as number | null, charging: false };
    }
    try {
      const [rawLevel, state] = await Promise.all([
        Battery.getBatteryLevelAsync(),
        Battery.getBatteryStateAsync(),
      ]);
      const level = rawLevel >= 0 ? Math.round(rawLevel * 100) : null;
      const charging =
        state === Battery.BatteryState.CHARGING || state === Battery.BatteryState.FULL;
      setMyBattery(level);
      setMyCharging(charging);
      return { level, charging };
    } catch {
      return { level: null as number | null, charging: false };
    }
  }, []);

  const pushMyPresenceToProfile = useCallback(
    async (overrides?: {
      spotifyTrack?: string | null;
      spotifyArtist?: string | null;
      spotifyAlbumArt?: string | null;
      spotifyIsPlaying?: boolean;
    }) => {
      if (!session || session.mode !== 'supabase' || !supabase) return;
      const { level, charging } = await readDeviceBattery();

      const payload: Record<string, unknown> = {
        id: session.userId,
        nickname: session.nickname,
        battery_level: level,
        is_charging: charging,
        timezone: DEFAULT_TZ,
        last_seen_at: new Date().toISOString(),
      };

      if (overrides) {
        if ('spotifyTrack' in overrides) payload.spotify_track = overrides.spotifyTrack;
        if ('spotifyArtist' in overrides) payload.spotify_artist = overrides.spotifyArtist;
        if ('spotifyAlbumArt' in overrides) payload.spotify_album_art = overrides.spotifyAlbumArt;
        if ('spotifyIsPlaying' in overrides) {
          payload.spotify_is_playing = overrides.spotifyIsPlaying;
          payload.spotify_updated_at = new Date().toISOString();
        }
      }

      await supabase.from('profiles').upsert(payload);
    },
    [session, readDeviceBattery]
  );

  const fetchPartnerProfile = useCallback(async () => {
    if (!session || session.mode !== 'supabase' || !session.coupleId || !supabase) return;

    const { data: couple } = await supabase
      .from('couples')
      .select('partner_a, partner_b')
      .eq('id', session.coupleId)
      .maybeSingle();

    if (!couple) return;
    const partnerId =
      couple.partner_a === session.userId ? couple.partner_b : couple.partner_a;
    if (!partnerId) return;

    const { data: prof } = await supabase
      .from('profiles')
      .select(
        'battery_level, is_charging, timezone, last_seen_at, spotify_track, spotify_artist, spotify_album_art, spotify_is_playing'
      )
      .eq('id', partnerId)
      .maybeSingle();

    if (!prof) return;

    setPartner((prev) => ({
      ...prev,
      batteryLevel: (prof.battery_level as number | null) ?? prev.batteryLevel,
      isCharging: Boolean(prof.is_charging),
      timezone: (prof.timezone as string) || prev.timezone,
      lastSeenAt: (prof.last_seen_at as string | null) ?? prev.lastSeenAt,
      spotifyTrack: (prof.spotify_track as string | null) ?? null,
      spotifyArtist: (prof.spotify_artist as string | null) ?? null,
      spotifyAlbumArt: (prof.spotify_album_art as string | null) ?? null,
      spotifyIsPlaying: Boolean(prof.spotify_is_playing),
    }));
  }, [session]);

  useEffect(() => {
    void (async () => {
      await readDeviceBattery();
    })();
  }, [readDeviceBattery]);

  // Single shared Realtime Presence channel for the entire app
  useEffect(() => {
    if (!session || session.mode !== 'supabase' || !session.coupleId || !supabase) return;

    void (async () => {
      await pushMyPresenceToProfile();
      await fetchPartnerProfile();
    })();

    const channel = supabase.channel(`yello-presence-${session.coupleId}`, {
      config: { presence: { key: session.userId } },
    });

    channel
      .on('broadcast', { event: 'bee_buzz' }, ({ payload }) => {
        if (!payload || payload.userId === session.userId) return;
        const senderName = (payload.nickname as string) || 'Your partner';
        void showInstantWebNotification('Yello!', `${senderName} is thinking of you.`);
      })
      .on('broadcast', { event: 'spotify_update' }, ({ payload }) => {
        if (!payload || payload.userId === session.userId) return;
        setPartner((prev) => ({
          ...prev,
          spotifyTrack: (payload.track as string | null) ?? null,
          spotifyArtist: (payload.artist as string | null) ?? null,
          spotifyAlbumArt: (payload.albumArt as string | null) ?? null,
          spotifyIsPlaying: Boolean(payload.isPlaying),
        }));
      })
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<Record<string, unknown>>();
        const otherKeys = Object.keys(state).filter((k) => k !== session.userId);
        const partnerOnline = otherKeys.length > 0;

        if (partnerOnline) {
          const latest = state[otherKeys[0]]?.[0];
          setPartner((prev) => ({
            ...prev,
            isOnline: true,
            batteryLevel:
              typeof latest?.batteryLevel === 'number'
                ? latest.batteryLevel
                : prev.batteryLevel,
            isCharging:
              typeof latest?.isCharging === 'boolean' ? latest.isCharging : prev.isCharging,
            timezone:
              typeof latest?.timezone === 'string' ? latest.timezone : prev.timezone,
            lastSeenAt: new Date().toISOString(),
          }));
        } else {
          setPartner((prev) => ({ ...prev, isOnline: false }));
          void fetchPartnerProfile();
        }
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          const { level, charging } = await readDeviceBattery();
          await channel.track({
            userId: session.userId,
            nickname: session.nickname,
            batteryLevel: level,
            isCharging: charging,
            timezone: DEFAULT_TZ,
          });
        }
      });

    const heartbeat = setInterval(() => {
      void pushMyPresenceToProfile();
      void fetchPartnerProfile();
    }, 30000);

    return () => {
      clearInterval(heartbeat);
      supabase?.removeChannel(channel);
    };
  }, [session, pushMyPresenceToProfile, fetchPartnerProfile, readDeviceBattery]);

  const broadcastSpotify = useCallback(
    async (
      track: string | null,
      artist: string | null,
      albumArt: string | null,
      isPlaying: boolean
    ) => {
      setMySpotify({ track, artist, albumArt, isPlaying });

      await pushMyPresenceToProfile({
        spotifyTrack: track,
        spotifyArtist: artist,
        spotifyAlbumArt: albumArt,
        spotifyIsPlaying: isPlaying,
      });

      if (session && session.mode === 'supabase' && session.coupleId && supabase) {
        const ch = supabase.channel(`yello-presence-${session.coupleId}`);
        await ch.send({
          type: 'broadcast',
          event: 'spotify_update',
          payload: {
            userId: session.userId,
            track,
            artist,
            albumArt,
            isPlaying,
          },
        });
      }
    },
    [pushMyPresenceToProfile, session]
  );

  const syncSpotifyNowPlaying = useCallback(async () => {
    const tokens = await getStoredSpotifyTokens();
    const linked = Boolean(tokens);
    setSpotifyLinked(linked);
    if (!linked) return;

    const current = await fetchSpotifyCurrentlyPlaying();
    if (current && current.isPlaying) {
      await broadcastSpotify(current.track, current.artist, current.albumArt, true);
    } else {
      await broadcastSpotify(null, null, null, false);
    }
  }, [broadcastSpotify]);

  useEffect(() => {
    let active = true;
    void (async () => {
      if (active) await syncSpotifyNowPlaying();
    })();

    const poller = setInterval(() => {
      if (active) void syncSpotifyNowPlaying();
    }, 8000);

    return () => {
      active = false;
      clearInterval(poller);
    };
  }, [syncSpotifyNowPlaying]);

  const disconnectSpotify = useCallback(async () => {
    await clearSpotifyTokens();
    setSpotifyLinked(false);
    await broadcastSpotify(null, null, null, false);
  }, [broadcastSpotify]);

  const sendBeeBuzz = useCallback(async () => {
    if (!session || session.mode !== 'supabase' || !session.coupleId || !supabase) return;

    // 1. Live Realtime broadcast (instant when partner's app is open)
    const ch = supabase.channel(`yello-presence-${session.coupleId}`);
    await ch.send({
      type: 'broadcast',
      event: 'bee_buzz',
      payload: {
        userId: session.userId,
        nickname: session.nickname,
      },
    });

    // 2. Server-side Web Push / Expo Push (notifies partner even when app is closed)
    try {
      await supabase.functions.invoke('push-doodle-widget', {
        body: {
          event: 'bee_buzz',
          coupleId: session.coupleId,
          authorId: session.userId,
          authorName: session.nickname,
        },
      });
    } catch {
      // Non-fatal if Edge Function is not deployed yet
    }
  }, [session]);

  const value = useMemo<PresenceContextValue>(
    () => ({
      myPresence: {
        batteryLevel: myBattery,
        isCharging: myCharging,
        timezone: DEFAULT_TZ,
        spotify: mySpotify,
      },
      partnerPresence: partner,
      refreshPresence: fetchPartnerProfile,
      sendBeeBuzz,
      spotifyLinked,
      syncSpotifyNowPlaying,
      disconnectSpotify,
      isSpotifyConfigured: Boolean(SPOTIFY_CLIENT_ID),
    }),
    [
      myBattery,
      myCharging,
      mySpotify,
      partner,
      fetchPartnerProfile,
      sendBeeBuzz,
      spotifyLinked,
      syncSpotifyNowPlaying,
      disconnectSpotify,
    ]
  );

  return React.createElement(PresenceContext.Provider, { value }, children);
}

export function usePartnerPresence(): PresenceContextValue {
  const ctx = useContext(PresenceContext);
  if (!ctx) {
    throw new Error('usePartnerPresence must be used within a PresenceProvider');
  }
  return ctx;
}
