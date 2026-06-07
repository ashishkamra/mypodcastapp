// Full-screen Now Playing screen
import React, { useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { Colors, Spacing, FontSize, BorderRadius } from '../src/theme/tokens';
import { usePlayer } from '../src/contexts/PlayerContext';
import { formatTime } from '../src/utils/formatTime';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ARTWORK_SIZE = SCREEN_WIDTH * 0.7;

// Attempt to import LinearGradient; fall back to plain View
let GradientBackground: React.ComponentType<{
  colors: string[];
  style: object;
  children: React.ReactNode;
}>;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const mod = require('expo-linear-gradient');
  GradientBackground = mod.LinearGradient;
} catch {
  GradientBackground = ({ style, children }: { colors: string[]; style: object; children: React.ReactNode }) => (
    <View style={[style, { backgroundColor: Colors.gradientStart }]}>{children}</View>
  );
}

export default function NowPlayingScreen() {
  const player = usePlayer();
  const router = useRouter();

  // Scale animation for play/pause button
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const animatePress = useCallback(() => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.85,
        duration: 80,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start();
  }, [scaleAnim]);

  const handleToggle = useCallback(() => {
    animatePress();
    player.togglePlayPause();
  }, [animatePress, player]);

  const handleSeek = useCallback(
    (value: number) => {
      player.seekTo(value);
    },
    [player]
  );

  // ─── No episode loaded ───
  if (!player.currentEpisode) {
    return (
      <>
        <Stack.Screen
          options={{
            title: '',
            headerShown: true,
            headerStyle: { backgroundColor: Colors.background },
            headerTintColor: Colors.textPrimary,
            presentation: 'modal',
          }}
        />
        <View style={styles.emptyContainer}>
          <Ionicons name="musical-notes-outline" size={64} color={Colors.textTertiary} />
          <Text style={styles.emptyText}>No episode playing</Text>
        </View>
      </>
    );
  }

  const artworkUri =
    player.currentEpisode.artworkUrl || player.currentPodcast?.artworkUrl;

  const elapsed = player.positionMs;
  const remaining = Math.max(player.durationMs - player.positionMs, 0);

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          headerShown: true,
          headerTransparent: true,
          headerTintColor: Colors.textPrimary,
          presentation: 'modal',
          headerLeft: () => (
            <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
              <Ionicons name="chevron-down" size={28} color={Colors.textPrimary} />
            </TouchableOpacity>
          ),
        }}
      />
      <GradientBackground
        colors={[Colors.gradientStart, Colors.gradientEnd]}
        style={styles.container}
      >
        {/* ─── Artwork ─── */}
        <View style={styles.artworkContainer}>
          {artworkUri ? (
            <Image source={{ uri: artworkUri }} style={styles.artwork} />
          ) : (
            <View style={[styles.artwork, styles.artworkPlaceholder]}>
              <Ionicons name="musical-notes" size={64} color={Colors.textTertiary} />
            </View>
          )}
          {/* Glow effect */}
          <View style={styles.artworkGlow} />
        </View>

        {/* ─── Episode Info ─── */}
        <View style={styles.infoContainer}>
          <Text style={styles.episodeTitle} numberOfLines={2}>
            {player.currentEpisode.title}
          </Text>
          <Text style={styles.podcastName} numberOfLines={1}>
            {player.currentPodcast?.title ?? ''}
          </Text>
        </View>

        {/* ─── Progress Slider ─── */}
        <View style={styles.sliderContainer}>
          <Slider
            style={styles.slider}
            minimumValue={0}
            maximumValue={player.durationMs || 1}
            value={player.positionMs}
            onSlidingComplete={handleSeek}
            minimumTrackTintColor={Colors.accent}
            maximumTrackTintColor={Colors.surfaceHighlight}
            thumbTintColor={Colors.accent}
          />
          <View style={styles.timeRow}>
            <Text style={styles.timeLabel}>{formatTime(elapsed)}</Text>
            <Text style={styles.timeLabel}>-{formatTime(remaining)}</Text>
          </View>
        </View>

        {/* ─── Controls ─── */}
        <View style={styles.controls}>
          {/* Skip Back 15s */}
          <TouchableOpacity
            style={styles.secondaryControl}
            onPress={() => player.skipBackward(15)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="play-back" size={28} color={Colors.textPrimary} />
            <Text style={styles.skipLabel}>15</Text>
          </TouchableOpacity>

          {/* Play / Pause (large, animated) */}
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity
              style={styles.playPauseButton}
              onPress={handleToggle}
              activeOpacity={0.8}
            >
              <Ionicons
                name={player.isPlaying ? 'pause' : 'play'}
                size={36}
                color={Colors.background}
                style={player.isPlaying ? undefined : { marginLeft: 3 }}
              />
            </TouchableOpacity>
          </Animated.View>

          {/* Skip Forward 30s */}
          <TouchableOpacity
            style={styles.secondaryControl}
            onPress={() => player.skipForward(30)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="play-forward" size={28} color={Colors.textPrimary} />
            <Text style={styles.skipLabel}>30</Text>
          </TouchableOpacity>
        </View>

        {/* ─── Leave Feedback (Phase 2 placeholder) ─── */}
        <TouchableOpacity style={styles.feedbackButton} activeOpacity={0.7}>
          <Ionicons name="mic-outline" size={20} color={Colors.accent} />
          <Text style={styles.feedbackText}>Leave Feedback</Text>
        </TouchableOpacity>
      </GradientBackground>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
    paddingTop: Platform.OS === 'ios' ? 60 : 80,
    paddingBottom: Spacing.huge,
  },
  emptyContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: Colors.textTertiary,
    fontSize: FontSize.lg,
    marginTop: Spacing.lg,
  },
  backButton: {
    padding: Spacing.sm,
  },

  // ─── Artwork ───
  artworkContainer: {
    position: 'relative',
    marginBottom: Spacing.xxxl,
  },
  artwork: {
    width: ARTWORK_SIZE,
    height: ARTWORK_SIZE,
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.surfaceElevated,
    zIndex: 1,
  },
  artworkPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  artworkGlow: {
    position: 'absolute',
    top: 20,
    left: 10,
    right: 10,
    bottom: -10,
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.accentDark,
    opacity: 0.25,
    zIndex: 0,
    // Blur effect simulated with shadow on iOS
    ...(Platform.OS === 'ios'
      ? {
          shadowColor: Colors.accent,
          shadowOffset: { width: 0, height: 20 },
          shadowOpacity: 0.5,
          shadowRadius: 40,
        }
      : { elevation: 20 }),
  },

  // ─── Info ───
  infoContainer: {
    width: '100%',
    marginBottom: Spacing.xxl,
  },
  episodeTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.xxl,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 30,
  },
  podcastName: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },

  // ─── Slider ───
  sliderContainer: {
    width: '100%',
    marginBottom: Spacing.xxl,
  },
  slider: {
    width: '100%',
    height: 30,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: -Spacing.xs,
    paddingHorizontal: Spacing.xs,
  },
  timeLabel: {
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
    fontVariant: ['tabular-nums'],
  },

  // ─── Controls ───
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xxxl,
    marginBottom: Spacing.xxxl,
  },
  secondaryControl: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipLabel: {
    color: Colors.textSecondary,
    fontSize: 9,
    fontWeight: '700',
    marginTop: 2,
  },
  playPauseButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },

  // ─── Feedback ───
  feedbackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderRadius: BorderRadius.round,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  feedbackText: {
    color: Colors.accent,
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
});
