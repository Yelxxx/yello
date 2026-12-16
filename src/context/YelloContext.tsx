import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BoardItem, BoardItemType, CoupleSession, DoodleStroke } from '../types/yello';
import { createStarterItems } from '../services/demoData';
import { isSupabaseConfigured, supabase } from '../services/supabase';
import { uploadMediaToSupabase } from '../services/mediaUpload';
import { saveActiveCoupleIdForWidget, syncWidgetSnapshot } from '../services/widgetSync';
import { showInstantWebNotification } from '../services/webPush';
import { BeeDeliveryEvent } from '../components/BeeDeliveryOverlay';

const SESSION_STORAGE_KEY = '@yello/session_v2';
const LOCAL_ACCOUNTS_KEY = '@yello/local_accounts_v2';
const LOCAL_ITEMS_PREFIX = '@yello/board_items_v2:';
const SEEN_PARTNER_NOTES_KEY = '@yello/seen_partner_notes_v1';

interface LocalAccountRecord {
  userId: string;
  email: string;
  password: string;
  nickname: string;
  partnerNickname: string | null;
  coupleId: string | null;
  inviteCode: string | null;
  isPaired: boolean;
}

interface CreateBoardItemInput {
  type: BoardItemType;
  noteText?: string;
  paperColor: string;
  strokes?: DoodleStroke[];
  canvasHeight?: number;
  mediaUri?: string;
  mediaBase64?: string;
  caption?: string;
  durationSeconds?: number;
  pinToWidget?: boolean;
}

interface YelloContextValue {
  session: CoupleSession | null;
  items: BoardItem[];
  pinnedWidgetItem: BoardItem | null;
  pendingBeeDelivery: BeeDeliveryEvent | null;
  clearPendingBeeDelivery: () => void;
  previewReceiverBeeDelivery: () => void;
  isLoading: boolean;
  isSupabaseReady: boolean;
  signUp: (nickname: string, email: string, password: string) => Promise<string | null>;
  signIn: (email: string, password: string) => Promise<string | null>;
  createCoupleBoard: (partnerName?: string) => Promise<string | null>;
  joinCoupleBoard: (inviteCode: string, partnerName?: string) => Promise<string | null>;
  updatePartnerNicknameLocal: (partnerName: string) => Promise<void>;
  addBoardItem: (input: CreateBoardItemInput) => Promise<BoardItem | null>;
  pinItemToWidget: (itemId: string) => Promise<void>;
  deleteItem: (itemId: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const YelloContext = createContext<YelloContextValue | undefined>(undefined);

function generateId(prefix = 'yello'): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function parseDoodlePayload(raw: unknown): {
  strokes?: DoodleStroke[];
  canvasHeight?: number;
} {
  if (!raw) return {};
  if (Array.isArray(raw)) {
    return { strokes: raw as DoodleStroke[] };
  }
  if (typeof raw === 'object' && raw !== null && 'strokes' in raw) {
    const obj = raw as { strokes?: DoodleStroke[]; canvasHeight?: number };
    return {
      strokes: Array.isArray(obj.strokes) ? obj.strokes : undefined,
      canvasHeight: typeof obj.canvasHeight === 'number' ? obj.canvasHeight : undefined,
    };
  }
  return {};
}

function generateInviteCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

async function readLocalAccounts(): Promise<Record<string, LocalAccountRecord>> {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalAccountRecord>) : {};
  } catch {
    return {};
  }
}

async function saveLocalAccounts(map: Record<string, LocalAccountRecord>): Promise<void> {
  await AsyncStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(map));
}

export function YelloProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<CoupleSession | null>(null);
  const [items, setItems] = useState<BoardItem[]>([]);
  const [pendingBeeDelivery, setPendingBeeDelivery] = useState<BeeDeliveryEvent | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearPendingBeeDelivery = useCallback(() => {
    setPendingBeeDelivery(null);
  }, []);

  const previewReceiverBeeDelivery = useCallback(() => {
    setPendingBeeDelivery({
      id: `preview-${Date.now()}`,
      paperColor: '#FFF7CC',
      authorName: session?.partnerNickname || 'Your partner',
      noteText: 'Thinking of you today. Remember to drink water and take a quick break.',
    });
  }, [session]);

  const persistLocalItems = useCallback(async (coupleId: string, nextItems: BoardItem[]) => {
    try {
      await AsyncStorage.setItem(`${LOCAL_ITEMS_PREFIX}${coupleId}`, JSON.stringify(nextItems));
    } catch {
      // Non-fatal
    }
  }, []);

  const loadLocalBoardItems = useCallback(async (coupleId: string): Promise<BoardItem[]> => {
    try {
      const raw = await AsyncStorage.getItem(`${LOCAL_ITEMS_PREFIX}${coupleId}`);
      return raw ? (JSON.parse(raw) as BoardItem[]) : [];
    } catch {
      return [];
    }
  }, []);

  const persistSession = useCallback(async (next: CoupleSession | null) => {
    setSession(next);
    await saveActiveCoupleIdForWidget(next?.coupleId ?? null);
    if (next) {
      await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next));
      if (next.mode === 'local') {
        const accounts = await readLocalAccounts();
        const key = next.email.toLowerCase();
        if (accounts[key]) {
          accounts[key] = {
            ...accounts[key],
            nickname: next.nickname,
            partnerNickname: next.partnerNickname,
            coupleId: next.coupleId,
            inviteCode: next.inviteCode,
            isPaired: next.isPaired,
          };
          await saveLocalAccounts(accounts);
        }
      }
    } else {
      await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
    }
  }, []);

  // Restore saved session & board on launch
  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const rawSession = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
        if (!active) return;

        if (rawSession) {
          const parsed = JSON.parse(rawSession) as CoupleSession;
          setSession(parsed);
          await saveActiveCoupleIdForWidget(parsed.coupleId);

          if (parsed.coupleId) {
            if (parsed.mode === 'supabase' && supabase) {
              const { data } = await supabase
                .from('board_items')
                .select('*')
                .eq('couple_id', parsed.coupleId)
                .order('created_at', { ascending: false });

              if (active && data) {
                const mapped: BoardItem[] = data.map((row) => {
                  const doodle = parseDoodlePayload(row.strokes_json);
                  return {
                    id: row.id as string,
                    coupleId: row.couple_id as string,
                    authorId: row.author_id as string,
                    authorName: (row.author_name as string) || 'Partner',
                    type: row.type as BoardItemType,
                    noteText: (row.note_text as string) ?? undefined,
                    paperColor: (row.paper_color as string) || '#FFF7CC',
                    strokes: doodle.strokes,
                    canvasHeight: doodle.canvasHeight,
                    mediaUri: (row.media_url as string) ?? undefined,
                    caption: (row.caption as string) ?? undefined,
                    durationSeconds: (row.duration_seconds as number) ?? undefined,
                    pinnedToWidget: Boolean(row.pinned_to_widget),
                    createdAt: row.created_at as string,
                  };
                });
                setItems(mapped);

                // Sync partner's nickname from couples/profiles (even before any items are posted)
                let resolvedPartnerName = parsed.partnerNickname;
                const { data: coupleRow } = await supabase
                  .from('couples')
                  .select('partner_a, partner_b')
                  .eq('id', parsed.coupleId)
                  .maybeSingle();

                if (coupleRow) {
                  const partnerId =
                    coupleRow.partner_a === parsed.userId
                      ? coupleRow.partner_b
                      : coupleRow.partner_a;
                  if (partnerId) {
                    const { data: pRow } = await supabase
                      .from('profiles')
                      .select('nickname')
                      .eq('id', partnerId)
                      .maybeSingle();
                    if (pRow?.nickname) {
                      resolvedPartnerName = pRow.nickname as string;
                    }
                  }
                }

                if (!resolvedPartnerName) {
                  const partnerItem = mapped.find((i) => i.authorId !== parsed.userId);
                  if (partnerItem?.authorName) {
                    resolvedPartnerName = partnerItem.authorName;
                  }
                }

                if (resolvedPartnerName && parsed.partnerNickname !== resolvedPartnerName) {
                  const syncedSession = { ...parsed, partnerNickname: resolvedPartnerName };
                  if (active) setSession(syncedSession);
                  await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(syncedSession));
                }

                // Trigger bee delivery ONLY for an unseen incoming NOTE from partner
                const newestPartnerNote = mapped.find(
                  (item) => item.type === 'note' && item.authorId !== parsed.userId
                );
                if (newestPartnerNote) {
                  const rawSeen = await AsyncStorage.getItem(SEEN_PARTNER_NOTES_KEY);
                  const seenIds: string[] = rawSeen ? (JSON.parse(rawSeen) as string[]) : [];
                  if (!seenIds.includes(newestPartnerNote.id)) {
                    await AsyncStorage.setItem(
                      SEEN_PARTNER_NOTES_KEY,
                      JSON.stringify([newestPartnerNote.id, ...seenIds].slice(0, 50))
                    );
                    if (active) {
                      setPendingBeeDelivery({
                        id: newestPartnerNote.id,
                        paperColor: newestPartnerNote.paperColor,
                        authorName: newestPartnerNote.authorName,
                        noteText: newestPartnerNote.noteText || '',
                      });
                    }
                  }
                }
              }
            } else {
              const localItems = await loadLocalBoardItems(parsed.coupleId);
              if (active) setItems(localItems);
            }
          }
        }
      } catch {
        // Start clean on storage error
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [loadLocalBoardItems]);

  // Live Supabase Realtime listener when connected
  useEffect(() => {
    if (!session || session.mode !== 'supabase' || !session.coupleId || !supabase) return;

    const channel = supabase
      .channel(`yello-board-${session.coupleId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'board_items',
          filter: `couple_id=eq.${session.coupleId}`,
        },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          const doodle = parseDoodlePayload(row.strokes_json);
          const incoming: BoardItem = {
            id: row.id as string,
            coupleId: row.couple_id as string,
            authorId: row.author_id as string,
            authorName: (row.author_name as string) || 'Partner',
            type: row.type as BoardItemType,
            noteText: (row.note_text as string) ?? undefined,
            paperColor: (row.paper_color as string) || '#FFF7CC',
            strokes: doodle.strokes,
            canvasHeight: doodle.canvasHeight,
            mediaUri: (row.media_url as string) ?? undefined,
            caption: (row.caption as string) ?? undefined,
            durationSeconds: (row.duration_seconds as number) ?? undefined,
            pinnedToWidget: Boolean(row.pinned_to_widget),
            createdAt: row.created_at as string,
          };

          setItems((prev) => {
            if (prev.some((existing) => existing.id === incoming.id)) return prev;
            return [
              incoming,
              ...prev.map((item) =>
                incoming.pinnedToWidget && incoming.type === 'doodle'
                  ? { ...item, pinnedToWidget: false }
                  : item
              ),
            ];
          });

          // Auto-sync partner's nickname & fire instant notification when partner posts
          if (incoming.authorId !== session.userId) {
            if (incoming.authorName && session.partnerNickname !== incoming.authorName) {
              persistSession({ ...session, partnerNickname: incoming.authorName });
            }
            const kindText =
              incoming.type === 'doodle'
                ? 'drew a new doodle'
                : incoming.type === 'note'
                ? 'sent you a sticky note'
                : incoming.type === 'polaroid'
                ? 'shared a polaroid'
                : 'left a voice message';
            void showInstantWebNotification('Yello!', `${incoming.authorName} ${kindText}.`);
          }

          // Bee delivery appears ONLY on the receiver's screen and ONLY for notes
          if (incoming.type === 'note' && incoming.authorId !== session.userId) {
            setPendingBeeDelivery({
              id: incoming.id,
              paperColor: incoming.paperColor,
              authorName: incoming.authorName,
              noteText: incoming.noteText || '',
            });
            AsyncStorage.getItem(SEEN_PARTNER_NOTES_KEY)
              .then((raw) => {
                const seen: string[] = raw ? (JSON.parse(raw) as string[]) : [];
                if (!seen.includes(incoming.id)) {
                  return AsyncStorage.setItem(
                    SEEN_PARTNER_NOTES_KEY,
                    JSON.stringify([incoming.id, ...seen].slice(0, 50))
                  );
                }
              })
              .catch(() => {});
          }
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  }, [session, persistSession]);

  // Strictly doodle-only for the Home Screen Widget
  const pinnedWidgetItem = useMemo(() => {
    const pinnedDoodle = items.find(
      (item) =>
        item.type === 'doodle' &&
        item.pinnedToWidget &&
        item.strokes &&
        item.strokes.length > 0
    );
    if (pinnedDoodle) return pinnedDoodle;

    return (
      items.find(
        (item) => item.type === 'doodle' && item.strokes && item.strokes.length > 0
      ) ?? null
    );
  }, [items]);

  useEffect(() => {
    syncWidgetSnapshot(pinnedWidgetItem);
  }, [pinnedWidgetItem]);

  const signUp = useCallback(
    async (nickname: string, email: string, password: string): Promise<string | null> => {
      const cleanName = nickname.trim();
      const cleanEmail = email.trim().toLowerCase();

      if (!cleanName) return 'Please enter your display name.';
      if (!cleanEmail || !cleanEmail.includes('@')) return 'Please enter a valid email address.';
      if (password.length < 6) return 'Password must be at least 6 characters.';

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { data: { nickname: cleanName } },
        });
        if (error || !data.user) {
          return error?.message ?? 'Could not create account.';
        }

        await supabase.from('profiles').upsert({
          id: data.user.id,
          nickname: cleanName,
        });

        await persistSession({
          mode: 'supabase',
          userId: data.user.id,
          email: cleanEmail,
          nickname: cleanName,
          partnerNickname: null,
          coupleId: null,
          inviteCode: null,
          isPaired: false,
        });
        setItems([]);
        return null;
      }

      // Local account creation (works before Supabase keys are added)
      const accounts = await readLocalAccounts();
      if (accounts[cleanEmail]) {
        return 'An account with this email already exists on this device. Try signing in.';
      }

      const userId = generateId('user');
      accounts[cleanEmail] = {
        userId,
        email: cleanEmail,
        password,
        nickname: cleanName,
        partnerNickname: null,
        coupleId: null,
        inviteCode: null,
        isPaired: false,
      };
      await saveLocalAccounts(accounts);

      await persistSession({
        mode: 'local',
        userId,
        email: cleanEmail,
        nickname: cleanName,
        partnerNickname: null,
        coupleId: null,
        inviteCode: null,
        isPaired: false,
      });
      setItems([]);
      return null;
    },
    [persistSession]
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<string | null> => {
      const cleanEmail = email.trim().toLowerCase();
      if (!cleanEmail || !password) return 'Enter your email and password.';

      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error || !data.user) {
          return error?.message ?? 'Invalid email or password.';
        }

        const { data: profile } = await supabase
          .from('profiles')
          .select('nickname')
          .eq('id', data.user.id)
          .maybeSingle();

        const { data: couple } = await supabase
          .from('couples')
          .select('id, invite_code, partner_a, partner_b')
          .or(`partner_a.eq.${data.user.id},partner_b.eq.${data.user.id}`)
          .maybeSingle();

        let partnerName: string | null = null;
        if (couple) {
          const partnerId =
            couple.partner_a === data.user.id ? couple.partner_b : couple.partner_a;
          if (partnerId) {
            const { data: pRow } = await supabase
              .from('profiles')
              .select('nickname')
              .eq('id', partnerId)
              .maybeSingle();
            partnerName = (pRow?.nickname as string) ?? null;
          }
        }

        const nextSession: CoupleSession = {
          mode: 'supabase',
          userId: data.user.id,
          email: cleanEmail,
          nickname:
            (profile?.nickname as string) ||
            (data.user.user_metadata?.nickname as string) ||
            'You',
          partnerNickname: partnerName,
          coupleId: (couple?.id as string) ?? null,
          inviteCode: (couple?.invite_code as string) ?? null,
          isPaired: Boolean(couple?.id),
        };
        await persistSession(nextSession);

        if (couple?.id) {
          const { data: rows } = await supabase
            .from('board_items')
            .select('*')
            .eq('couple_id', couple.id)
            .order('created_at', { ascending: false });

          if (rows) {
            setItems(
              rows.map((row) => {
                const doodle = parseDoodlePayload(row.strokes_json);
                return {
                  id: row.id as string,
                  coupleId: row.couple_id as string,
                  authorId: row.author_id as string,
                  authorName: (row.author_name as string) || 'Partner',
                  type: row.type as BoardItemType,
                  noteText: (row.note_text as string) ?? undefined,
                  paperColor: (row.paper_color as string) || '#FFF7CC',
                  strokes: doodle.strokes,
                  canvasHeight: doodle.canvasHeight,
                  mediaUri: (row.media_url as string) ?? undefined,
                  caption: (row.caption as string) ?? undefined,
                  durationSeconds: (row.duration_seconds as number) ?? undefined,
                  pinnedToWidget: Boolean(row.pinned_to_widget),
                  createdAt: row.created_at as string,
                };
              })
            );
          }
        }
        return null;
      }

      const accounts = await readLocalAccounts();
      const found = accounts[cleanEmail];
      if (!found || found.password !== password) {
        return 'No matching local account found. Create an account first or check your password.';
      }

      const nextSession: CoupleSession = {
        mode: 'local',
        userId: found.userId,
        email: found.email,
        nickname: found.nickname,
        partnerNickname: found.partnerNickname,
        coupleId: found.coupleId,
        inviteCode: found.inviteCode,
        isPaired: found.isPaired,
      };
      await persistSession(nextSession);

      if (found.coupleId) {
        const localItems = await loadLocalBoardItems(found.coupleId);
        setItems(localItems);
      } else {
        setItems([]);
      }
      return null;
    },
    [persistSession, loadLocalBoardItems]
  );

  const createCoupleBoard = useCallback(
    async (partnerName?: string): Promise<string | null> => {
      if (!session) return 'Please sign in first.';
      const code = generateInviteCode();
      const cleanPartner = partnerName?.trim() || null;

      if (session.mode === 'supabase' && supabase) {
        const { data, error } = await supabase
          .from('couples')
          .insert({ invite_code: code, partner_a: session.userId })
          .select('id, invite_code')
          .single();

        if (error || !data) {
          return error?.message ?? 'Could not create board.';
        }

        await persistSession({
          ...session,
          coupleId: data.id as string,
          inviteCode: data.invite_code as string,
          partnerNickname: cleanPartner,
          isPaired: true,
        });
        setItems([]);
        return null;
      }

      const coupleId = generateId('couple');
      const starter = createStarterItems(coupleId, session.userId, session.nickname);
      setItems(starter);
      await persistLocalItems(coupleId, starter);

      await persistSession({
        ...session,
        coupleId,
        inviteCode: code,
        partnerNickname: cleanPartner,
        isPaired: true,
      });
      return null;
    },
    [session, persistSession, persistLocalItems]
  );

  const joinCoupleBoard = useCallback(
    async (inviteCode: string, partnerName?: string): Promise<string | null> => {
      if (!session) return 'Please sign in first.';
      const cleanCode = inviteCode.trim().toUpperCase();
      if (cleanCode.length < 4) return 'Enter your partner invite code.';

      if (session.mode === 'supabase' && supabase) {
        const { data, error } = await supabase.rpc('join_couple_by_code', {
          code: cleanCode,
        });

        if (error) {
          return error.message || 'Invite code not found. Double-check the code with your partner.';
        }

        const joined = Array.isArray(data) ? data[0] : data;
        if (!joined?.couple_id) {
          return 'Invite code not found. Double-check the code with your partner.';
        }

        const joinedCoupleId = joined.couple_id as string;

        await persistSession({
          ...session,
          coupleId: joinedCoupleId,
          inviteCode: (joined.invite_code as string) || cleanCode,
          partnerNickname:
            (joined.partner_nickname as string) || partnerName?.trim() || null,
          isPaired: true,
        });

        const { data: rows } = await supabase
          .from('board_items')
          .select('*')
          .eq('couple_id', joinedCoupleId)
          .order('created_at', { ascending: false });

        if (rows) {
          setItems(
            rows.map((row) => {
              const doodle = parseDoodlePayload(row.strokes_json);
              return {
                id: row.id as string,
                coupleId: row.couple_id as string,
                authorId: row.author_id as string,
                authorName: (row.author_name as string) || 'Partner',
                type: row.type as BoardItemType,
                noteText: (row.note_text as string) ?? undefined,
                paperColor: (row.paper_color as string) || '#FFF7CC',
                strokes: doodle.strokes,
                canvasHeight: doodle.canvasHeight,
                mediaUri: (row.media_url as string) ?? undefined,
                caption: (row.caption as string) ?? undefined,
                durationSeconds: (row.duration_seconds as number) ?? undefined,
                pinnedToWidget: Boolean(row.pinned_to_widget),
                createdAt: row.created_at as string,
              };
            })
          );
        }
        return null;
      }

      const coupleId = `local-board-${cleanCode}`;
      const existing = await loadLocalBoardItems(coupleId);
      const nextItems =
        existing.length > 0
          ? existing
          : createStarterItems(coupleId, session.userId, partnerName?.trim() || session.nickname);

      setItems(nextItems);
      await persistLocalItems(coupleId, nextItems);

      await persistSession({
        ...session,
        coupleId,
        inviteCode: cleanCode,
        partnerNickname: partnerName?.trim() || null,
        isPaired: true,
      });
      return null;
    },
    [session, persistSession, loadLocalBoardItems, persistLocalItems]
  );

  const updatePartnerNicknameLocal = useCallback(
    async (partnerName: string) => {
      if (!session) return;
      await persistSession({
        ...session,
        partnerNickname: partnerName.trim() || null,
      });
    },
    [session, persistSession]
  );

  const addBoardItem = useCallback(
    async (input: CreateBoardItemInput): Promise<BoardItem | null> => {
      if (!session || !session.coupleId) return null;

      const isDoodle = input.type === 'doodle' && Boolean(input.strokes && input.strokes.length > 0);
      const shouldPin = isDoodle && (input.pinToWidget ?? true);

      let resolvedMediaUri = input.mediaUri;

      if (
        session.mode === 'supabase' &&
        supabase &&
        input.mediaUri &&
        (input.type === 'polaroid' || input.type === 'voice')
      ) {
        try {
          resolvedMediaUri = await uploadMediaToSupabase(
            input.mediaUri,
            session.coupleId,
            input.type,
            input.mediaBase64
          );
        } catch {
          // Keep local URI as fallback if upload fails
        }
      }

      const newItem: BoardItem = {
        id: generateId('item'),
        coupleId: session.coupleId,
        authorId: session.userId,
        authorName: session.nickname,
        type: input.type,
        noteText: input.noteText?.trim() || undefined,
        paperColor: input.paperColor,
        strokes: input.strokes,
        canvasHeight: input.canvasHeight,
        mediaUri: resolvedMediaUri,
        caption: input.caption?.trim() || undefined,
        durationSeconds: input.durationSeconds,
        pinnedToWidget: shouldPin,
        createdAt: new Date().toISOString(),
      };

      setItems((prev) => {
        const updated = [
          newItem,
          ...prev.map((item) => (shouldPin ? { ...item, pinnedToWidget: false } : item)),
        ];
        if (session.mode === 'local' && session.coupleId) {
          persistLocalItems(session.coupleId, updated);
        }
        return updated;
      });

      if (session.mode === 'supabase' && supabase) {
        const strokesPayload =
          newItem.strokes && newItem.canvasHeight && newItem.canvasHeight !== 220
            ? { strokes: newItem.strokes, canvasHeight: newItem.canvasHeight }
            : newItem.strokes ?? null;

        await supabase.from('board_items').insert({
          couple_id: session.coupleId,
          author_id: session.userId,
          author_name: session.nickname,
          type: newItem.type,
          note_text: newItem.noteText,
          paper_color: newItem.paperColor,
          strokes_json: strokesPayload,
          media_url: newItem.mediaUri ?? null,
          caption: newItem.caption ?? null,
          duration_seconds: newItem.durationSeconds ?? null,
          pinned_to_widget: newItem.pinnedToWidget,
        });
      }

      return newItem;
    },
    [session, persistLocalItems]
  );

  const pinItemToWidget = useCallback(
    async (itemId: string) => {
      setItems((prev) => {
        const target = prev.find((i) => i.id === itemId);
        if (!target || target.type !== 'doodle') return prev;

        const updated = prev.map((item) => ({
          ...item,
          pinnedToWidget: item.id === itemId,
        }));
        if (session?.mode === 'local' && session.coupleId) {
          persistLocalItems(session.coupleId, updated);
        }
        return updated;
      });
    },
    [session, persistLocalItems]
  );

  const deleteItem = useCallback(
    async (itemId: string) => {
      setItems((prev) => {
        const updated = prev.filter((item) => item.id !== itemId);
        if (session?.mode === 'local' && session.coupleId) {
          persistLocalItems(session.coupleId, updated);
        }
        return updated;
      });

      if (session?.mode === 'supabase' && supabase) {
        await supabase.from('board_items').delete().eq('id', itemId);
      }
    },
    [session, persistLocalItems]
  );

  const signOut = useCallback(async () => {
    if (session?.mode === 'supabase' && supabase) {
      await supabase.auth.signOut();
    }
    setItems([]);
    await persistSession(null);
  }, [session, persistSession]);

  const value = useMemo<YelloContextValue>(
    () => ({
      session,
      items,
      pinnedWidgetItem,
      pendingBeeDelivery,
      clearPendingBeeDelivery,
      previewReceiverBeeDelivery,
      isLoading,
      isSupabaseReady: isSupabaseConfigured,
      signUp,
      signIn,
      createCoupleBoard,
      joinCoupleBoard,
      updatePartnerNicknameLocal,
      addBoardItem,
      pinItemToWidget,
      deleteItem,
      signOut,
    }),
    [
      session,
      items,
      pinnedWidgetItem,
      pendingBeeDelivery,
      clearPendingBeeDelivery,
      previewReceiverBeeDelivery,
      isLoading,
      signUp,
      signIn,
      createCoupleBoard,
      joinCoupleBoard,
      updatePartnerNicknameLocal,
      addBoardItem,
      pinItemToWidget,
      deleteItem,
      signOut,
    ]
  );

  return <YelloContext.Provider value={value}>{children}</YelloContext.Provider>;
}

export function useYello() {
  const ctx = useContext(YelloContext);
  if (!ctx) {
    throw new Error('useYello must be used within a YelloProvider');
  }
  return ctx;
}
