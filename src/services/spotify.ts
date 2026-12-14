import AsyncStorage from '@react-native-async-storage/async-storage';

const SPOTIFY_TOKENS_KEY = '@yello/spotify_tokens_v1';

export const SPOTIFY_CLIENT_ID = process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_ID ?? '';

export const SPOTIFY_DISCOVERY = {
  authorizationEndpoint: 'https://accounts.spotify.com/authorize',
  tokenEndpoint: 'https://accounts.spotify.com/api/token',
};

export const SPOTIFY_SCOPES = [
  'user-read-currently-playing',
  'user-read-playback-state',
];

interface SpotifyTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt: number; // epoch ms
}

export interface SpotifyNowPlaying {
  track: string;
  artist: string;
  albumArt: string | null;
  isPlaying: boolean;
}

export async function getStoredSpotifyTokens(): Promise<SpotifyTokens | null> {
  try {
    const raw = await AsyncStorage.getItem(SPOTIFY_TOKENS_KEY);
    return raw ? (JSON.parse(raw) as SpotifyTokens) : null;
  } catch {
    return null;
  }
}

export async function clearSpotifyTokens(): Promise<void> {
  await AsyncStorage.removeItem(SPOTIFY_TOKENS_KEY);
}

/**
 * Exchanges the Spotify OAuth PKCE authorization code for access + refresh tokens.
 */
export async function exchangeSpotifyCode(
  code: string,
  codeVerifier: string,
  redirectUri: string
): Promise<SpotifyTokens> {
  const body = new URLSearchParams({
    client_id: SPOTIFY_CLIENT_ID,
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    code_verifier: codeVerifier,
  });

  const res = await fetch(SPOTIFY_DISCOVERY.tokenEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Spotify token exchange failed: ${text}`);
  }

  const json = (await res.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in: number;
  };

  const tokens: SpotifyTokens = {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresAt: Date.now() + (json.expires_in - 60) * 1000,
  };

  await AsyncStorage.setItem(SPOTIFY_TOKENS_KEY, JSON.stringify(tokens));
  return tokens;
}

async function refreshSpotifyAccessToken(refreshToken: string): Promise<SpotifyTokens | null> {
  try {
    const body = new URLSearchParams({
      client_id: SPOTIFY_CLIENT_ID,
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });

    const res = await fetch(SPOTIFY_DISCOVERY.tokenEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    if (!res.ok) return null;

    const json = (await res.json()) as {
      access_token: string;
      refresh_token?: string;
      expires_in: number;
    };

    const next: SpotifyTokens = {
      accessToken: json.access_token,
      refreshToken: json.refresh_token ?? refreshToken,
      expiresAt: Date.now() + (json.expires_in - 60) * 1000,
    };

    await AsyncStorage.setItem(SPOTIFY_TOKENS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return null;
  }
}

async function getValidAccessToken(): Promise<string | null> {
  const tokens = await getStoredSpotifyTokens();
  if (!tokens) return null;

  if (Date.now() < tokens.expiresAt) {
    return tokens.accessToken;
  }

  if (tokens.refreshToken) {
    const refreshed = await refreshSpotifyAccessToken(tokens.refreshToken);
    return refreshed?.accessToken ?? null;
  }

  return null;
}

/**
 * Queries Spotify's /v1/me/player/currently-playing endpoint automatically.
 * Returns null if paused or nothing is currently playing.
 */
export async function fetchSpotifyCurrentlyPlaying(): Promise<SpotifyNowPlaying | null> {
  const token = await getValidAccessToken();
  if (!token) return null;

  try {
    const res = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
      headers: { Authorization: `Bearer ${token}` },
    });

    // 204 = nothing playing right now
    if (res.status === 204 || !res.ok) {
      return null;
    }

    const data = (await res.json()) as {
      is_playing?: boolean;
      item?: {
        name?: string;
        artists?: { name?: string }[];
        album?: { images?: { url?: string }[] };
      };
    };

    if (!data?.item?.name) return null;

    const artist = (data.item.artists ?? [])
      .map((a) => a.name)
      .filter(Boolean)
      .join(', ');

    const albumArt = data.item.album?.images?.[0]?.url ?? null;

    return {
      track: data.item.name,
      artist: artist || 'Spotify',
      albumArt,
      isPlaying: Boolean(data.is_playing),
    };
  } catch {
    return null;
  }
}
