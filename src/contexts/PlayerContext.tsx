// Audio player context — manages global playback state via expo-av
import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { Episode, Podcast, PlayerState } from '../types';
import { voiceService } from '../services/voiceService';

interface PlayerContextValue extends PlayerState {
  play: (episode: Episode, podcast: Podcast) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  togglePlayPause: () => Promise<void>;
  seekTo: (positionMs: number) => Promise<void>;
  skipForward: (seconds?: number) => Promise<void>;
  skipBackward: (seconds?: number) => Promise<void>;
  stop: () => Promise<void>;
}

const defaultState: PlayerState = {
  currentEpisode: null,
  currentPodcast: null,
  isPlaying: false,
  positionMs: 0,
  durationMs: 0,
  isLoading: false,
};

const PlayerContext = createContext<PlayerContextValue>({
  ...defaultState,
  play: async () => {},
  pause: async () => {},
  resume: async () => {},
  togglePlayPause: async () => {},
  seekTo: async () => {},
  skipForward: async () => {},
  skipBackward: async () => {},
  stop: async () => {},
});

export function usePlayer() {
  return useContext(PlayerContext);
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const [state, setState] = useState<PlayerState>(defaultState);

  // Configure audio session for background playback and recording
  useEffect(() => {
    Audio.setAudioModeAsync({
      allowsRecordingIOS: true,
      staysActiveInBackground: true,
      playsInSilentModeIOS: true,
    });
  }, []);

  // Handle voice commands
  useEffect(() => {
    const handleVoiceCommand = async (command: 'thamba' | 'vamos' | 'unknown') => {
      if (command === 'thamba') {
        console.log('Voice Command: Pause (thamba)');
        if (soundRef.current) {
          await soundRef.current.pauseAsync();
        }
        // In Phase 3 we will start recording user feedback here
      } else if (command === 'vamos') {
        console.log('Voice Command: Play (vamos)');
        if (soundRef.current) {
          await soundRef.current.playAsync();
        }
      }
    };

    // If an episode is active, we should be listening for voice commands
    if (state.currentEpisode) {
      voiceService.startListening(handleVoiceCommand);
    } else {
      voiceService.stopListening();
    }

    return () => {
      voiceService.stopListening();
    };
  }, [state.currentEpisode]);

  const onPlaybackStatusUpdate = useCallback((status: AVPlaybackStatus) => {
    if (!status.isLoaded) {
      if (status.error) {
        console.error('Playback error:', status.error);
      }
      return;
    }

    setState((prev) => ({
      ...prev,
      isPlaying: status.isPlaying,
      positionMs: status.positionMillis ?? 0,
      durationMs: status.durationMillis ?? 0,
      isLoading: status.isBuffering,
    }));
  }, []);

  const play = useCallback(
    async (episode: Episode, podcast: Podcast) => {
      // Unload existing sound
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }

      setState((prev) => ({
        ...prev,
        currentEpisode: episode,
        currentPodcast: podcast,
        isLoading: true,
        positionMs: 0,
        durationMs: 0,
      }));

      try {
        const { sound } = await Audio.Sound.createAsync(
          { uri: episode.audioUrl },
          { shouldPlay: true, progressUpdateIntervalMillis: 500 },
          onPlaybackStatusUpdate
        );
        soundRef.current = sound;
      } catch (error) {
        console.error('Failed to load audio:', error);
        setState((prev) => ({ ...prev, isLoading: false }));
      }
    },
    [onPlaybackStatusUpdate]
  );

  const pause = useCallback(async () => {
    if (soundRef.current) {
      await soundRef.current.pauseAsync();
    }
  }, []);

  const resume = useCallback(async () => {
    if (soundRef.current) {
      await soundRef.current.playAsync();
    }
  }, []);

  const togglePlayPause = useCallback(async () => {
    if (state.isPlaying) {
      await pause();
    } else {
      await resume();
    }
  }, [state.isPlaying, pause, resume]);

  const seekTo = useCallback(async (positionMs: number) => {
    if (soundRef.current) {
      await soundRef.current.setPositionAsync(positionMs);
    }
  }, []);

  const skipForward = useCallback(
    async (seconds: number = 30) => {
      if (soundRef.current) {
        const newPos = Math.min(state.positionMs + seconds * 1000, state.durationMs);
        await soundRef.current.setPositionAsync(newPos);
      }
    },
    [state.positionMs, state.durationMs]
  );

  const skipBackward = useCallback(
    async (seconds: number = 15) => {
      if (soundRef.current) {
        const newPos = Math.max(state.positionMs - seconds * 1000, 0);
        await soundRef.current.setPositionAsync(newPos);
      }
    },
    [state.positionMs]
  );

  const stop = useCallback(async () => {
    if (soundRef.current) {
      await soundRef.current.stopAsync();
      await soundRef.current.unloadAsync();
      soundRef.current = null;
    }
    setState(defaultState);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (soundRef.current) {
        soundRef.current.unloadAsync();
      }
    };
  }, []);

  return (
    <PlayerContext.Provider
      value={{
        ...state,
        play,
        pause,
        resume,
        togglePlayPause,
        seekTo,
        skipForward,
        skipBackward,
        stop,
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
}
