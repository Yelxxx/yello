import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri, useAuthRequest } from 'expo-auth-session';
import {
  Battery,
  BatteryCharging,
  Clock,
  Disc3,
  Link2,
  Music2,
  RefreshCw,
  Unlink,
} from 'lucide-react-native';
import { useYello } from '../../context/YelloContext';
import { usePartnerPresence } from '../../hooks/usePartnerPresence';
import {
  exchangeSpotifyCode,
  SPOTIFY_CLIENT_ID,
  SPOTIFY_DISCOVERY,
  SPOTIFY_SCOPES,
} from '../../services/spotify';
import { Colors, Radius, Shadows, Spacing, Typography } from '../../theme/tokens';
import { formatRelativeTime } from '../../utils/time';
import { hapticLight, hapticSuccess } from '../../utils/haptics';
import { BeeMark, SunflowerMark } from '../../components/Motifs';

WebBrowser.maybeCompleteAuthSession();

function formatClockInTimezone(date: Date, timeZone: string): string {
  try {
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      timeZone,
    });
  } catch {
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
}

export default function ActivityScreen() {
  const { session, items } = useYello();
  const {
    myPresence,
    partnerPresence,
    refreshPresence,
    spotifyLinked,
    syncSpotifyNowPlaying,
    disconnectSpotify,
  } = usePartnerPresence();

  const [now, setNow] = useState(() => new Date());
  const [connecting, setConnecting] = useState(false);

  const redirectUri = useMemo(
    () =>
      Platform.OS === 'web'
        ? typeof window !== 'undefined'
          ? window.location.origin
          : 'http://127.0.0.1:8081'
        : makeRedirectUri({ scheme: 'yello', path: 'spotify-auth' }),
    []
  );

  const [request, response, promptAsync] = useAuthRequest(
    {
      clientId: SPOTIFY_CLIENT_ID,
      scopes: SPOTIFY_SCOPES,
      usePKCE: true,
      redirectUri,
    },
    SPOTIFY_DISCOVERY
  );

  useEffect(() => {
    if (response?.type === 'success' && response.params.code && request?.codeVerifier) {
      const code = response.params.code;
      const verifier = request.codeVerifier;
      void (async () => {
        try {
          setConnecting(true);
          await exchangeSpotifyCode(code, verifier, redirectUri);
          hapticSuccess();
          await syncSpotifyNowPlaying();
        } catch (err) {
          Alert.alert(
            'Spotify Connection Error',
            err instanceof Error ? err.message : 'Could not link Spotify.'
          );
        } finally {
          setConnecting(false);
        }
      })();
    }
  }, [response, request, redirectUri, syncSpotifyNowPlaying]);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  const inferredPartnerName = useMemo(
    () => items.find((i) => session && i.authorId !== session.userId)?.authorName ?? null,
    [items, session]
  );
  const partnerName = session?.partnerNickname ?? inferredPartnerName ?? 'Partner';

  const partnerTime = formatClockInTimezone(now, partnerPresence.timezone);
  const myTime = formatClockInTimezone(now, myPresence.timezone);

  const handleRefresh = async () => {
    hapticLight();
    await Promise.all([refreshPresence(), syncSpotifyNowPlaying()]);
  };

  const handleConnectSpotify = async () => {
    hapticLight();
    if (!SPOTIFY_CLIENT_ID) {
      Alert.alert('Spotify Not Configured', 'Add EXPO_PUBLIC_SPOTIFY_CLIENT_ID to .env first.');
      return;
    }
    await promptAsync();
  };

  const handleDisconnectSpotify = async () => {
    hapticLight();
    await disconnectSpotify();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Activity</Text>
            <Text style={styles.subtitle}>Live phone presence and Spotify listening.</Text>
          </View>
          <Pressable
            onPress={handleRefresh}
            hitSlop={10}
            style={({ pressed }) => [styles.refreshBtn, pressed && styles.pressed]}
          >
            <RefreshCw size={16} color={Colors.ink} />
          </Pressable>
        </View>

        {/* Partner Live Phone Presence Card */}
        <View style={[styles.presenceCard, Shadows.soft]}>
          <View style={styles.presenceTop}>
            <View style={styles.avatarWrap}>
              <SunflowerMark size={30} />
              <View
                style={[
                  styles.statusDot,
                  partnerPresence.isOnline ? styles.statusDotOnline : styles.statusDotOffline,
                ]}
              />
            </View>

            <View style={{ flex: 1 }}>
              <Text style={styles.partnerName}>{partnerName}</Text>
              <Text style={styles.statusText}>
                {partnerPresence.isOnline
                  ? 'Online now'
                  : partnerPresence.lastSeenAt
                  ? `Last active ${formatRelativeTime(partnerPresence.lastSeenAt)}`
                  : 'Waiting for activity'}
              </Text>
            </View>
          </View>

          <View style={styles.metricsRow}>
            <View style={styles.metricTile}>
              <Clock size={15} color={Colors.inkSecondary} />
              <Text style={styles.metricValue}>{partnerTime}</Text>
              <Text style={styles.metricLabel}>Local Time</Text>
            </View>

            <View style={styles.metricTile}>
              {partnerPresence.isCharging ? (
                <BatteryCharging size={16} color={Colors.sage} />
              ) : (
                <Battery size={16} color={Colors.inkSecondary} />
              )}
              <Text style={styles.metricValue}>
                {partnerPresence.batteryLevel !== null
                  ? `${partnerPresence.batteryLevel}%`
                  : '--'}
              </Text>
              <Text style={styles.metricLabel}>
                {partnerPresence.isCharging ? 'Charging' : 'Battery'}
              </Text>
            </View>
          </View>
        </View>

        {/* Partner Spotify Now Playing */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>SPOTIFY NOW PLAYING</Text>
          <View style={[styles.spotifyCard, Shadows.soft]}>
            <View style={styles.spotifyRow}>
              {partnerPresence.spotifyAlbumArt ? (
                <Image
                  source={{ uri: partnerPresence.spotifyAlbumArt }}
                  style={styles.albumArt}
                />
              ) : (
                <View style={styles.albumPlaceholder}>
                  <Disc3 size={24} color={Colors.primaryDeep} />
                </View>
              )}

              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.spotifyLabel}>
                  {partnerPresence.spotifyTrack
                    ? `${partnerName} is listening to`
                    : `${partnerName} · Quiet right now`}
                </Text>
                <Text style={styles.trackTitle} numberOfLines={1}>
                  {partnerPresence.spotifyTrack ?? 'No song playing'}
                </Text>
                {partnerPresence.spotifyArtist ? (
                  <Text style={styles.trackArtist} numberOfLines={1}>
                    {partnerPresence.spotifyArtist}
                  </Text>
                ) : null}
              </View>

              <Music2
                size={18}
                color={partnerPresence.spotifyTrack ? Colors.sage : Colors.inkMuted}
              />
            </View>
          </View>
        </View>

        {/* Your Automatic Spotify Connection */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>YOUR SPOTIFY CONNECTION</Text>
          <View style={[styles.shareCard, Shadows.soft]}>
            {spotifyLinked ? (
              <>
                <View style={styles.spotifyRow}>
                  {myPresence.spotify.albumArt ? (
                    <Image
                      source={{ uri: myPresence.spotify.albumArt }}
                      style={styles.albumArtSmall}
                    />
                  ) : (
                    <View style={styles.albumPlaceholderSmall}>
                      <Disc3 size={18} color={Colors.sage} />
                    </View>
                  )}
                  <View style={{ flex: 1, gap: 1 }}>
                    <Text style={styles.connectedTag}>Spotify Connected · Auto-syncing</Text>
                    <Text style={styles.trackTitleSmall} numberOfLines={1}>
                      {myPresence.spotify.track
                        ? `${myPresence.spotify.track} — ${myPresence.spotify.artist ?? ''}`
                        : 'Play a song on Spotify to share live'}
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={handleDisconnectSpotify}
                  style={({ pressed }) => [styles.disconnectBtn, pressed && styles.pressed]}
                >
                  <Unlink size={14} color={Colors.inkSecondary} />
                  <Text style={styles.disconnectText}>Disconnect Spotify</Text>
                </Pressable>
              </>
            ) : (
              <>
                <Text style={styles.shareHint}>
                  Connect your Spotify account once. Whenever you press play on Spotify, your song
                  automatically appears live on {partnerName}&apos;s Activity wall.
                </Text>
                <Pressable
                  onPress={handleConnectSpotify}
                  disabled={!request || connecting}
                  style={({ pressed }) => [
                    styles.connectBtn,
                    (!request || connecting) && { opacity: 0.5 },
                    pressed && styles.pressed,
                  ]}
                >
                  <Link2 size={16} color={Colors.surface} />
                  <Text style={styles.connectBtnText}>
                    {connecting ? 'Connecting...' : 'Connect Spotify'}
                  </Text>
                </Pressable>
                <Text style={styles.redirectHint} selectable>
                  Spotify Redirect URI: {redirectUri}
                </Text>
              </>
            )}
          </View>
        </View>

        {/* Your Own Live Phone Presence */}
        <View style={styles.myPresencePill}>
          <BeeMark size={20} />
          <Text style={styles.myPresenceText}>
            You · {myTime}
            {myPresence.batteryLevel !== null ? ` · ${myPresence.batteryLevel}%` : ''}
            {myPresence.isCharging ? ' (Charging)' : ''}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: 112,
    gap: Spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...Typography.screenTitle,
  },
  subtitle: {
    fontSize: 13,
    color: Colors.inkSecondary,
    marginTop: 2,
  },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presenceCard: {
    backgroundColor: Colors.surfaceWarm,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.primarySoft,
    gap: Spacing.md,
  },
  presenceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatarWrap: {
    width: 50,
    height: 50,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 13,
    height: 13,
    borderRadius: 99,
    borderWidth: 2,
    borderColor: Colors.surface,
  },
  statusDotOnline: {
    backgroundColor: '#4CAF50',
  },
  statusDotOffline: {
    backgroundColor: Colors.inkMuted,
  },
  partnerName: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.ink,
  },
  statusText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: Colors.inkSecondary,
    marginTop: 1,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: Spacing.sm + 2,
  },
  metricTile: {
    flex: 1,
    backgroundColor: 'rgba(255, 253, 247, 0.85)',
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    gap: 4,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.ink,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: Colors.inkSecondary,
  },
  section: {
    gap: Spacing.sm,
  },
  sectionLabel: {
    ...Typography.label,
    paddingHorizontal: 2,
  },
  spotifyCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  spotifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  albumArt: {
    width: 54,
    height: 54,
    borderRadius: Radius.md,
  },
  albumPlaceholder: {
    width: 54,
    height: 54,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceTinted,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  albumArtSmall: {
    width: 42,
    height: 42,
    borderRadius: Radius.sm,
  },
  albumPlaceholderSmall: {
    width: 42,
    height: 42,
    borderRadius: Radius.sm,
    backgroundColor: Colors.sageSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spotifyLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.inkMuted,
  },
  trackTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.ink,
  },
  trackTitleSmall: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Colors.ink,
  },
  trackArtist: {
    fontSize: 13,
    color: Colors.inkSecondary,
  },
  connectedTag: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.sage,
  },
  shareCard: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  shareHint: {
    fontSize: 13,
    lineHeight: 19,
    color: Colors.inkSecondary,
  },
  connectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.ink,
    borderRadius: Radius.pill,
    paddingVertical: 12,
  },
  connectBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.surface,
  },
  redirectHint: {
    fontSize: 11,
    color: Colors.inkMuted,
    textAlign: 'center',
  },
  disconnectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    backgroundColor: Colors.background,
  },
  disconnectText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Colors.inkSecondary,
  },
  myPresencePill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.pill,
    backgroundColor: Colors.surfaceTinted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  myPresenceText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.inkSecondary,
  },
  pressed: {
    opacity: 0.85,
  },
});
