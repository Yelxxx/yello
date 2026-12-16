export type BoardItemType = 'doodle' | 'note' | 'polaroid' | 'voice';

export interface DoodleStroke {
  color: string;
  width: number;
  points: { x: number; y: number }[];
}

export interface BoardItem {
  id: string;
  coupleId: string;
  authorId: string;
  authorName: string;
  type: BoardItemType;
  noteText?: string;
  paperColor: string;
  strokes?: DoodleStroke[];
  canvasHeight?: number;
  mediaUri?: string;
  caption?: string;
  durationSeconds?: number;
  pinnedToWidget: boolean;
  createdAt: string; // ISO timestamp
}

export interface CoupleSession {
  mode: 'local' | 'supabase';
  userId: string;
  email: string;
  nickname: string;
  partnerNickname: string | null;
  coupleId: string | null;
  inviteCode: string | null;
  isPaired: boolean;
}

export interface WidgetSnapshot {
  itemId: string;
  authorName: string;
  paperColor: string;
  strokes: DoodleStroke[];
  canvasHeight?: number;
  updatedAt: string;
}
