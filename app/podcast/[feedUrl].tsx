// Podcast detail screen — shows podcast info + episode list
import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Pressable,
} from 'react-native';
import { useLocalSearchParams, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/theme/tokens';
import { usePlayer } from '../../src/contexts/PlayerContext';
import { parsePodcastFeed } from '../../src/services/rssParser';
import { formatDuration, formatRelativeDate } from '../../src/utils/formatTime';
import type { Podcast, Episode } from '../../src/types';

export default function PodcastDetailScreen() {
  const { feedUrl: rawFeedUrl } = useLocalSearchParams<{ feedUrl: string }>();
  const feedUrl = decodeURIComponent(rawFeedUrl ?? '');

  const player = usePlayer();
  const [podcast, setPodcast] = useState<Podcast | null>(null);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

  useEffect(() => {
    if (!feedUrl) return;
    let cancelled = false;

    (async () => {
      try {
        setLoading(true);
        setError(null);
        const feed = await parsePodcastFeed(feedUrl);
        if (!cancelled) {
          setPodcast(feed.podcast);
          setEpisodes(feed.episodes);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load podcast');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [feedUrl]);

  const handlePlayEpisode = useCallback(
    (episode: Episode) => {
      if (!podcast) return;
      // If tapping the currently playing episode, toggle play/pause
      if (player.currentEpisode?.id === episode.id) {
        player.togglePlayPause();
      } else {
        player.play(episode, podcast);
      }
    },
    [podcast, player]
  );

  const isCurrentEpisode = useCallback(
    (episodeId: string) => player.currentEpisode?.id === episodeId,
    [player.currentEpisode?.id]
  );

  const renderEpisode = useCallback(
    ({ item }: { item: Episode }) => {
      const isCurrent = isCurrentEpisode(item.id);
      const isPlaying = isCurrent && player.isPlaying;

      return (
        <Pressable
          style={[styles.episodeRow, isCurrent && styles.episodeRowActive]}
          onPress={() => handlePlayEpisode(item)}
          android_ripple={{ color: Colors.accentMuted }}
        >
          <View style={styles.episodeInfo}>
            <Text
              style={[styles.episodeTitle, isCurrent && styles.episodeTitleActive]}
              numberOfLines={2}
            >
              {item.title}
            </Text>
            <View style={styles.episodeMeta}>
              <Text style={styles.episodeDate}>
                {formatRelativeDate(item.publishDate)}
              </Text>
              {item.duration > 0 && (
                <>
                  <Text style={styles.metaDot}>·</Text>
                  <Text style={styles.episodeDuration}>
                    {formatDuration(item.duration)}
                  </Text>
                </>
              )}
            </View>
          </View>
          <TouchableOpacity
            style={[styles.playButton, isCurrent && styles.playButtonActive]}
            onPress={() => handlePlayEpisode(item)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={18}
              color={isCurrent ? Colors.background : Colors.accent}
            />
          </TouchableOpacity>
        </Pressable>
      );
    },
    [isCurrentEpisode, player.isPlaying, handlePlayEpisode]
  );

  const keyExtractor = useCallback((item: Episode) => item.id, []);

  // ─── Loading State ───
  if (loading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Loading…', headerShown: true, headerStyle: { backgroundColor: Colors.background }, headerTintColor: Colors.textPrimary }} />
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.accent} />
          <Text style={styles.loadingText}>Loading podcast…</Text>
        </View>
      </>
    );
  }

  // ─── Error State ───
  if (error || !podcast) {
    return (
      <>
        <Stack.Screen options={{ title: 'Error', headerShown: true, headerStyle: { backgroundColor: Colors.background }, headerTintColor: Colors.textPrimary }} />
        <View style={styles.center}>
          <Ionicons name="warning-outline" size={48} color={Colors.error} />
          <Text style={styles.errorText}>{error || 'Could not load podcast'}</Text>
        </View>
      </>
    );
  }

  // ─── Header Component (rendered above FlatList) ───
  const ListHeader = (
    <View style={styles.header}>
      <Image source={{ uri: podcast.artworkUrl }} style={styles.artwork} />
      <Text style={styles.podcastTitle}>{podcast.title}</Text>
      <Text style={styles.podcastAuthor}>{podcast.author}</Text>

      {podcast.description.length > 0 && (
        <TouchableOpacity
          onPress={() => setDescriptionExpanded((prev) => !prev)}
          activeOpacity={0.7}
        >
          <Text
            style={styles.podcastDescription}
            numberOfLines={descriptionExpanded ? undefined : 3}
          >
            {podcast.description}
          </Text>
          <Text style={styles.expandToggle}>
            {descriptionExpanded ? 'Show less' : 'Show more'}
          </Text>
        </TouchableOpacity>
      )}

      <View style={styles.episodeCountRow}>
        <Ionicons name="list-outline" size={16} color={Colors.textTertiary} />
        <Text style={styles.episodeCount}>
          {episodes.length} episode{episodes.length !== 1 ? 's' : ''}
        </Text>
      </View>
    </View>
  );

  return (
    <>
      <Stack.Screen
        options={{
          title: podcast.title,
          headerShown: true,
          headerStyle: { backgroundColor: Colors.background },
          headerTintColor: Colors.textPrimary,
          headerTitleStyle: { fontSize: FontSize.lg, fontWeight: '600' },
        }}
      />
      <View style={styles.container}>
        <FlatList
          data={episodes}
          renderItem={renderEpisode}
          keyExtractor={keyExtractor}
          ListHeaderComponent={ListHeader}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      </View>
    </>
  );
}

const ARTWORK_SIZE = 200;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  center: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    marginTop: Spacing.lg,
  },
  errorText: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    marginTop: Spacing.lg,
    textAlign: 'center',
  },
  listContent: {
    paddingBottom: 120, // space for MiniPlayer + tab bar
  },

  // ─── Header ───
  header: {
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.lg,
  },
  artwork: {
    width: ARTWORK_SIZE,
    height: ARTWORK_SIZE,
    borderRadius: BorderRadius.xl,
    backgroundColor: Colors.surfaceElevated,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 12,
    marginBottom: Spacing.xl,
  },
  podcastTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.xxl,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  podcastAuthor: {
    color: Colors.accent,
    fontSize: FontSize.md,
    fontWeight: '500',
    marginBottom: Spacing.md,
  },
  podcastDescription: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    lineHeight: 20,
    textAlign: 'center',
  },
  expandToggle: {
    color: Colors.accent,
    fontSize: FontSize.sm,
    fontWeight: '600',
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  episodeCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.xl,
    alignSelf: 'flex-start',
    marginLeft: Spacing.xs,
  },
  episodeCount: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
    fontWeight: '500',
    marginLeft: Spacing.sm,
  },

  // ─── Episode Row ───
  episodeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.lg,
  },
  episodeRowActive: {
    backgroundColor: Colors.accentMuted,
  },
  episodeInfo: {
    flex: 1,
    marginRight: Spacing.md,
  },
  episodeTitle: {
    color: Colors.textPrimary,
    fontSize: FontSize.md,
    fontWeight: '500',
    lineHeight: 20,
  },
  episodeTitleActive: {
    color: Colors.accent,
  },
  episodeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: Spacing.xs,
  },
  episodeDate: {
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
  },
  metaDot: {
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
    marginHorizontal: Spacing.sm,
  },
  episodeDuration: {
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
  },
  playButton: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.round,
    borderWidth: 1.5,
    borderColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playButtonActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.border,
    marginLeft: Spacing.xxl,
  },
});
