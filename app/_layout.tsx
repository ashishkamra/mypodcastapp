// Root layout — wraps all screens in providers and configures global nav
import { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { View } from 'react-native';
import { PlayerProvider } from '../src/contexts/PlayerContext';
import { Colors } from '../src/theme/tokens';
import MiniPlayer from '../src/components/MiniPlayer';
import { voiceService } from '../src/services/voiceService';

export default function RootLayout() {
  useEffect(() => {
    voiceService.init().catch(console.error);
  }, []);

  return (
    <SafeAreaProvider>
      <PlayerProvider>
        <StatusBar style="light" />
        <View style={{ flex: 1 }}>
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: Colors.background },
              animation: 'slide_from_right',
            }}
          />
          <MiniPlayer />
        </View>
      </PlayerProvider>
    </SafeAreaProvider>
  );
}
