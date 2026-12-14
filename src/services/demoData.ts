import { BoardItem, DoodleStroke } from '../types/yello';

/**
 * Minimalist starter sunflower sketch displayed when a brand-new local board is created
 * before the couple draws their first real doodle.
 */
export const STARTER_SUNFLOWER_STROKES: DoodleStroke[] = [
  {
    color: '#4A3520',
    width: 3.5,
    points: [
      { x: 150, y: 82 },
      { x: 164, y: 88 },
      { x: 168, y: 102 },
      { x: 160, y: 115 },
      { x: 146, y: 117 },
      { x: 134, y: 108 },
      { x: 134, y: 92 },
      { x: 148, y: 82 },
    ],
  },
  {
    color: '#D99B00',
    width: 4,
    points: [
      { x: 150, y: 76 },
      { x: 148, y: 54 },
      { x: 156, y: 56 },
      { x: 154, y: 76 },
    ],
  },
  {
    color: '#D99B00',
    width: 4,
    points: [
      { x: 170, y: 88 },
      { x: 190, y: 74 },
      { x: 194, y: 84 },
      { x: 173, y: 96 },
    ],
  },
  {
    color: '#D99B00',
    width: 4,
    points: [
      { x: 172, y: 108 },
      { x: 192, y: 118 },
      { x: 186, y: 127 },
      { x: 168, y: 116 },
    ],
  },
  {
    color: '#D99B00',
    width: 4,
    points: [
      { x: 150, y: 122 },
      { x: 152, y: 144 },
      { x: 143, y: 142 },
      { x: 145, y: 122 },
    ],
  },
  {
    color: '#D99B00',
    width: 4,
    points: [
      { x: 131, y: 110 },
      { x: 110, y: 120 },
      { x: 108, y: 110 },
      { x: 128, y: 101 },
    ],
  },
  {
    color: '#D99B00',
    width: 4,
    points: [
      { x: 131, y: 88 },
      { x: 112, y: 76 },
      { x: 118, y: 68 },
      { x: 136, y: 81 },
    ],
  },
  {
    color: '#5D7F49',
    width: 3.5,
    points: [
      { x: 150, y: 146 },
      { x: 149, y: 178 },
      { x: 147, y: 198 },
    ],
  },
  {
    color: '#5D7F49',
    width: 3.5,
    points: [
      { x: 149, y: 174 },
      { x: 168, y: 164 },
      { x: 172, y: 174 },
      { x: 150, y: 180 },
    ],
  },
];

export function createStarterItems(
  coupleId: string,
  userId: string,
  authorName: string
): BoardItem[] {
  const now = Date.now();
  return [
    {
      id: `starter-${now}`,
      coupleId,
      authorId: userId,
      authorName,
      type: 'doodle',
      paperColor: '#FFF7CC',
      strokes: STARTER_SUNFLOWER_STROKES,
      pinnedToWidget: true,
      createdAt: new Date(now).toISOString(),
    },
  ];
}
