import React from 'react';
import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';
import type { ColorProp } from 'react-native-android-widget';
import { WidgetSnapshot } from '../types/yello';
import { buildDoodleSvgMarkup } from '../utils/doodleSvg';

interface YelloDoodleWidgetProps {
  snapshot: WidgetSnapshot | null;
}

function asColorProp(hex: string | undefined, fallback: ColorProp): ColorProp {
  if (hex && /^#[0-9a-fA-F]{6}$/.test(hex)) {
    return hex as ColorProp;
  }
  return fallback;
}

/**
 * Real Android Home Screen Widget.
 * Matches the in-app drawing canvas proportions (300:220) and displays ONLY the doodle
 * plus a neat subtle author tag along the bottom edge.
 */
export function YelloDoodleWidget({ snapshot }: YelloDoodleWidgetProps) {
  const bg = asColorProp(snapshot?.paperColor, '#FFF7CC');
  const hasStrokes = Boolean(snapshot && snapshot.strokes && snapshot.strokes.length > 0);
  const svgMarkup = hasStrokes && snapshot ? buildDoodleSvgMarkup(snapshot.strokes) : null;

  return (
    <FlexWidget
      clickAction="OPEN_APP"
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: bg,
        borderRadius: 22,
        padding: 12,
        flexDirection: 'column',
        justifyContent: 'space-between',
        borderWidth: 1,
        borderColor: '#E2D5B8',
      }}
    >
      {/* Full-bleed doodle canvas area matching the in-app drawing box */}
      <FlexWidget
        style={{
          flex: 1,
          width: 'match_parent',
          backgroundColor: '#FFFFFF80',
          borderRadius: 14,
          borderWidth: 1,
          borderColor: '#E2D5B899',
          justifyContent: 'center',
          alignItems: 'center',
          padding: 4,
        }}
      >
        {svgMarkup ? (
          <SvgWidget
            svg={svgMarkup}
            style={{
              width: 'match_parent',
              height: 'match_parent',
            }}
          />
        ) : (
          <TextWidget
            text="Draw a doodle in Yello!"
            style={{
              fontSize: 13,
              color: '#665C4E',
              fontWeight: '500',
            }}
          />
        )}
      </FlexWidget>

      {/* Subtle minimalist author tag */}
      <FlexWidget
        style={{
          width: 'match_parent',
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          paddingTop: 8,
          paddingHorizontal: 4,
        }}
      >
        <TextWidget
          text={snapshot ? `From ${snapshot.authorName}` : 'No doodle yet'}
          style={{
            fontSize: 11,
            fontWeight: '600',
            color: '#665C4E',
          }}
        />
        <TextWidget
          text="Yello!"
          style={{
            fontSize: 11,
            fontWeight: '700',
            color: '#26211A',
          }}
        />
      </FlexWidget>
    </FlexWidget>
  );
}
