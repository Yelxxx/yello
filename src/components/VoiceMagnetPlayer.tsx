import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Pause, Play } from 'lucide-react-native';
import { hapticLight } from '../utils/haptics';
import { Colors, Radius, Spacing } from '../theme/tokens';
import { formatShortClock } from '../utils/time';

interface VoiceMagnetPlayerProps {
  mediaUri?: string;
  durationSeconds?: number;
}

const WAVEFORM_BARS = [10, 18, 13, 24, 16, 28, 20, 14, 25, 19, 12, 22, 16, 11, 20, 14];

function RealAudioPlayer({ uri, durationSeconds }: { uri: string; durationSeconds: number }) {
  const player = useAudioPlayer({ uri });
  const status = useAudioPlayerStatus(player);

  const total = status.duration && status.duration > 0 ? status.duration : durationSeconds;
  const current = status.currentTime ?? 0;
  const progress = total > 0 ? Math.min(1, current / total) : 0;

  const togglePlay = () => {
    hapticLight();
    if (status.playing) {
      player.pause();
    } else {
      if (progress >= 0.98) {
        player.seekTo(0);
      }
      player.play();
    }
  };

  return (
    <VoicePlayerUI
      playing={status.playing}
      progress={progress}
      displaySeconds={status.playing ? current : total}
      onToggle={togglePlay}
    />
  );
}

function SampleAudioPlayer({ durationSeconds }: { durationSeconds: number }) {
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setElapsed((prev) => {
        if (prev + 0.1 >= durationSeconds) {
          setPlaying(false);
          return 0;
        }
        return prev + 0.1;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [playing, durationSeconds]);

  const progress = durationSeconds > 0 ? Math.min(1, elapsed / durationSeconds) : 0;

  const togglePlay = () => {
    hapticLight();
    if (playing) {
      setPlaying(false);
    } else {
      setElapsed(0);
      setPlaying(true);
    }
  };

  return (
    <VoicePlayerUI
      playing={playing}
      progress={progress}
      displaySeconds={playing ? elapsed : durationSeconds}
      onToggle={togglePlay}
      isSample
    />
  );
}

function VoicePlayerUI({
  playing,
  progress,
  displaySeconds,
  onToggle,
  isSample = false,
}: {
  playing: boolean;
  progress: number;
  displaySeconds: number;
  onToggle: () => void;
  isSample?: boolean;
}) {
  return (
    <View style={styles.row}>
      <Pressable
        onPress={onToggle}
        style={({ pressed }) => [styles.playButton, pressed && styles.playButtonPressed]}
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Pause voice note' : 'Play voice note'}
      >
        {playing ? (
          <Pause size={16} color={Colors.surface} fill={Colors.surface} />
        ) : (
          <Play size={16} color={Colors.surface} fill={Colors.surface} style={{ marginLeft: 2 }} />
        )}
      </Pressable>

      <View style={styles.waveRow}>
        {WAVEFORM_BARS.map((barHeight, idx) => {
          const threshold = (idx + 1) / WAVEFORM_BARS.length;
          const active = progress >= threshold;
          return (
            <View
              key={idx}
              style={[
                styles.bar,
                {
                  height: barHeight,
                  backgroundColor: active ? Colors.ink : Colors.borderStrong,
                },
              ]}
            />
          );
        })}
      </View>

      <View style={styles.metaCol}>
        <Text style={styles.durationText}>{formatShortClock(displaySeconds)}</Text>
        {isSample ? <Text style={styles.sampleHint}>Demo</Text> : null}
      </View>
    </View>
  );
}

export function VoiceMagnetPlayer({ mediaUri, durationSeconds = 7 }: VoiceMagnetPlayerProps) {
  if (mediaUri) {
    return <RealAudioPlayer uri={mediaUri} durationSeconds={durationSeconds} />;
  }
  return <SampleAudioPlayer durationSeconds={durationSeconds} />;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: 'rgba(255, 253, 247, 0.72)',
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 2,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  playButton: {
    width: 38,
    height: 38,
    borderRadius: Radius.pill,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButtonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  waveRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 30,
  },
  bar: {
    width: 3,
    borderRadius: 99,
  },
  metaCol: {
    alignItems: 'flex-end',
    minWidth: 36,
  },
  durationText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.ink,
    fontVariant: ['tabular-nums'],
  },
  sampleHint: {
    fontSize: 10,
    fontWeight: '500',
    color: Colors.inkMuted,
  },
});
