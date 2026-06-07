// Compact mini player bar — shown at bottom when audio is active
import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Animated,
} from 'react-native';
import { useRouter, useSegments } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '../theme/tokens';
import { usePlayer } from '../contexts/PlayerContext';

const MINI_PLAYER_HEIGHT = 64;

export default function MiniPlayer() {
  const player = usePlayer();
  const router = useRouter();
  const segments = useSegments();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const isPlayerScreen = segments[segments.length - 1] === 'player';
  const isVisible = player.currentEpisode !== null && !isPlayerScreen;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: isVisible ? 1 : 0,
      duration: 280,
      useNativeDriver: true,
    }).start();
  }, [isVisible, fadeAnim]);

  if (!isVisible || !player.currentEpisode) return null;

  const progress =
    player.durationMs > 0 ? player.positionMs / player.durationMs : 0;

  const artworkUri =
    player.currentEpisode.artworkUrl || player.currentPodcast?.artworkUrl;

  const isTabScreen = segments[0] === '(tabs)';
  const bottomOffset = isTabScreen ? 56 : 0;

  return (
    <Animated.View style={[styles.wrapper, { opacity: fadeAnim, bottom: bottomOffset }]}>
      {/* Progress bar at top */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      <TouchableOpacity
        style={styles.container}
        activeOpacity={0.85}
        onPress={() => router.push('/player')}
      >
        {/* Artwork thumbnail */}
        {artworkUri ? (
          <Image source={{ uri: artworkUri }} style={styles.artwork} />
        ) : (
          <View style={[styles.artwork, styles.artworkPlaceholder]}>
            <Ionicons name="musical-notes" size={20} color={Colors.textTertiary} />
          </View>
        )}

        {/* Episode info */}
        <View style={styles.info}>
          <Text style={styles.title} numberOfLines={1}>
            {player.currentEpisode.title}
          </Text>
          <Text style={styles.podcast} numberOfLines={1}>
            {player.currentPodcast?.title ?? ''}
          </Text>
        </View>

        {/* Play / Pause */}
        <TouchableOpacity
          style={styles.controlButton}
          onPress={() => player.togglePlayPause()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          {player.isLoading ? (
            <Ionicons name="hourglass-outline" size={22} color={Colors.textPrimary} />
          ) : (
            <Ionicons
              name={player.isPlaying ? 'pause' : 'play'}
              size={22}
              color={Colors.textPrimary}
            />
          )}
        </TouchableOpacity>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.surfaceElevated,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  progressTrack: {
    height: 2,
    backgroundColor: Colors.border,
  },
  progressFill: {
    height: 2,
    backgroundColor: Colors.accent,
  },
  container: {
    height: MINI_PLAYER_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
  },
  artwork: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.surfaceHighlight,
  },
  artworkPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
    marginLeft: Spacing.md,
    marginRight: Spacing.md,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  podcast: {
    color: Colors.textSecondary,
    fontSize: FontSize.xs,
    marginTop: 2,
  },
  controlButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
