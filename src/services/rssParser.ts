// RSS feed parser service for podcast feeds
import { XMLParser } from 'fast-xml-parser';
import { Podcast, Episode, PodcastFeed } from '../types';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
});

/**
 * Fetches and parses an RSS podcast feed.
 */
export async function parsePodcastFeed(feedUrl: string): Promise<PodcastFeed> {
  const response = await fetch(feedUrl);
  if (!response.ok) {
    throw new Error(`Failed to fetch feed: ${response.status}`);
  }
  const xml = await response.text();
  const parsed = parser.parse(xml);

  const channel = parsed?.rss?.channel;
  if (!channel) {
    throw new Error('Invalid RSS feed: no channel found');
  }

  const podcast = extractPodcast(channel, feedUrl);
  const episodes = extractEpisodes(channel, podcast.id);

  return { podcast, episodes };
}

function extractPodcast(channel: Record<string, unknown>, feedUrl: string): Podcast {
  const itunesImage = channel['itunes:image'] as Record<string, string> | undefined;
  const imageUrl =
    itunesImage?.['@_href'] ||
    (channel.image as Record<string, string>)?.url ||
    '';

  return {
    id: generateId(feedUrl),
    title: String(channel.title || 'Unknown Podcast'),
    author: String(
      (channel['itunes:author'] as string) ||
      (channel['managingEditor'] as string) ||
      'Unknown'
    ),
    description: String(
      (channel['itunes:summary'] as string) ||
      (channel.description as string) ||
      ''
    ),
    artworkUrl: imageUrl,
    feedUrl,
    categories: extractCategories(channel),
  };
}

function extractEpisodes(channel: Record<string, unknown>, podcastId: string): Episode[] {
  let items = channel.item;
  if (!items) return [];
  if (!Array.isArray(items)) items = [items];

  return (items as Record<string, unknown>[]).map((item, index) => {
    const enclosure = item.enclosure as Record<string, string> | undefined;
    const itunesDuration = item['itunes:duration'];
    const itunesImage = item['itunes:image'] as Record<string, string> | undefined;

    return {
      id: `${podcastId}-ep-${index}`,
      podcastId,
      title: String(item.title || `Episode ${index + 1}`),
      description: String(
        (item['itunes:summary'] as string) ||
        (item.description as string) ||
        ''
      ),
      audioUrl: enclosure?.['@_url'] || '',
      duration: parseDuration(itunesDuration),
      publishDate: String(item.pubDate || ''),
      artworkUrl: itunesImage?.['@_href'] || undefined,
    };
  });
}

function extractCategories(channel: Record<string, unknown>): string[] {
  const categories: string[] = [];
  const cat = channel['itunes:category'];
  if (!cat) return categories;

  const catArray = Array.isArray(cat) ? cat : [cat];
  for (const c of catArray) {
    if (typeof c === 'object' && c !== null) {
      const text = (c as Record<string, string>)['@_text'];
      if (text) categories.push(text);
    } else if (typeof c === 'string') {
      categories.push(c);
    }
  }
  return categories;
}

/**
 * Parses iTunes duration string (e.g., "01:23:45" or "5025") into seconds.
 */
function parseDuration(duration: unknown): number {
  if (typeof duration === 'number') return duration;
  if (typeof duration !== 'string') return 0;

  // If it's just a number string, return it as seconds
  if (/^\d+$/.test(duration)) return parseInt(duration, 10);

  // Parse HH:MM:SS or MM:SS
  const parts = duration.split(':').map(Number);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return 0;
}

function generateId(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    const char = input.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}

/**
 * List of curated podcast feeds for discovery.
 */
export const CURATED_FEEDS = [
  {
    title: 'The Joe Rogan Experience',
    feedUrl: 'https://anchor.fm/s/20de1f8/podcast/rss',
    artworkUrl: 'https://megaphone.imgix.net/podcasts/8e5bcebc-ca16-11ee-89f0-0723c37ff498/image/16e1d539f4e3b93fd37ae80e42d3ff44.jpg?ixlib=rails-4.3.1&max-w=3000&max-h=3000&fit=crop&auto=format,compress',
  },
  {
    title: 'Lex Fridman Podcast',
    feedUrl: 'https://lexfridman.com/feed/podcast/',
    artworkUrl: 'https://lexfridman.com/wordpress/wp-content/uploads/powerpress/artwork_3000-230.png',
  },
  {
    title: 'Huberman Lab',
    feedUrl: 'https://feeds.megaphone.fm/hubermanlab',
    artworkUrl: 'https://megaphone.imgix.net/podcasts/042e6144-725e-11eb-b6c5-e7c30e2b13c4/image/Huberman-Lab-Podcast-Thumbnail-3000x3000.png?ixlib=rails-4.3.1&max-w=3000&max-h=3000&fit=crop&auto=format,compress',
  },
  {
    title: 'TED Talks Daily',
    feedUrl: 'https://feeds.feedburner.com/tedtalks_audio',
    artworkUrl: 'https://pi.tedcdn.com/r/pb-assets.tedcdn.com/system/baubles/files/000/012/312/original/ted_talks_daily.png',
  },
  {
    title: 'The Daily (NYT)',
    feedUrl: 'https://feeds.simplecast.com/54nAGcIl',
    artworkUrl: 'https://image.simplecastcdn.com/images/03d8b493-87fc-4bd1-931f-8a8e9b945c8a/4118e2a3-8675-4078-8551-0ca0affd98c4/3000x3000/the-daily-album-art-original.jpg',
  },
  {
    title: 'Freakonomics Radio',
    feedUrl: 'https://feeds.simplecast.com/Y8lFbOT4',
    artworkUrl: 'https://image.simplecastcdn.com/images/83ce63c8-1ee7-4a2b-bff0-a07d5816c240/0917c265-e3a2-4395-b33a-beb14d6e6929/3000x3000/freakonomics-radio-album-art.jpg',
  },
];
