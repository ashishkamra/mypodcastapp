// Types for the Podu podcast app

export interface Podcast {
  id: string;
  title: string;
  author: string;
  description: string;
  artworkUrl: string;
  feedUrl: string;
  categories?: string[];
}

export interface Episode {
  id: string;
  podcastId: string;
  title: string;
  description: string;
  audioUrl: string;
  duration: number; // in seconds
  publishDate: string;
  artworkUrl?: string;
}

export interface PodcastFeed {
  podcast: Podcast;
  episodes: Episode[];
}

export interface PlayerState {
  currentEpisode: Episode | null;
  currentPodcast: Podcast | null;
  isPlaying: boolean;
  positionMs: number;
  durationMs: number;
  isLoading: boolean;
}

export interface FeedbackComment {
  id: string;
  episodeId: string;
  timestampMs: number;
  audioUri?: string;
  transcription?: string;
  createdAt: string;
}
