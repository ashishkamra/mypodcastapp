import * as FileSystem from 'expo-file-system';
import { unzip } from 'react-native-zip-archive';
import { loadModel, start, stop, onResult } from 'react-native-vosk';

// The URL for the small English model (about 40MB)
// For best performance and offline use, this is downloaded once and stored locally.
const MODEL_URL = 'https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip';
const MODEL_DIR_NAME = 'vosk-model-small-en-us-0.15';
const ZIP_FILE_PATH = `${FileSystem.documentDirectory}model.zip`;
const MODEL_DIR_PATH = `${FileSystem.documentDirectory}${MODEL_DIR_NAME}`;

export type VoiceEvent = 'thamba' | 'vamos' | 'unknown';

class VoiceService {
  private isLoaded: boolean = false;
  private isListening: boolean = false;
  private onResultCallback?: (action: VoiceEvent) => void;
  private resultEventSubscriber?: any;

  constructor() {
  }

  /**
   * Downloads and extracts the Vosk model if it doesn't exist locally.
   */
  private async ensureModelExists(): Promise<string> {
    try {
      const dirInfo = await FileSystem.getInfoAsync(MODEL_DIR_PATH);
      if (dirInfo.exists) {
        console.log('Voice model already exists at:', MODEL_DIR_PATH);
        return MODEL_DIR_PATH;
      }

      console.log('Downloading voice model...');
      const downloadRes = await FileSystem.downloadAsync(MODEL_URL, ZIP_FILE_PATH);
      console.log('Downloaded model to:', downloadRes.uri);

      console.log('Unzipping model...');
      const targetPath = FileSystem.documentDirectory || '';
      await unzip(downloadRes.uri, targetPath);
      console.log('Model unzipped successfully!');

      // Cleanup zip file
      await FileSystem.deleteAsync(downloadRes.uri, { idempotent: true });

      return MODEL_DIR_PATH;
    } catch (error) {
      console.error('Failed to ensure model exists:', error);
      throw error;
    }
  }

  /**
   * Initializes the voice service by loading the model.
   */
  async init(): Promise<void> {
    if (this.isLoaded) return;
    try {
      const modelPath = await this.ensureModelExists();
      // react-native-vosk requires the path without the file:// prefix on iOS, 
      // but Expo FileSystem URIs contain it.
      const cleanPath = modelPath.replace('file://', '');
      
      console.log('Loading Vosk model from:', cleanPath);
      await loadModel(cleanPath);
      this.isLoaded = true;
      console.log('Vosk model loaded successfully!');
    } catch (error) {
      console.error('Failed to initialize VoiceService:', error);
      throw error;
    }
  }

  /**
   * Starts listening for specific keywords.
   */
  async startListening(callback: (action: VoiceEvent) => void): Promise<void> {
    if (!this.isLoaded) {
      console.warn('Cannot start listening: Model not loaded yet.');
      return;
    }
    if (this.isListening) return;

    this.onResultCallback = callback;

    try {
      // Start recognizer with specific grammar
      await start({
        grammar: ['thamba', 'vamos', '[unk]'],
      });
      
      this.isListening = true;
      console.log('Voice recognition started. Listening for "thamba" and "vamos"...');

      this.resultEventSubscriber = onResult((res: string) => {
        console.log('Vosk heard:', res);
        try {
          const parsed = JSON.parse(res);
          const text = parsed.text || '';
          
          if (text.includes('thamba')) {
            this.onResultCallback?.('thamba');
          } else if (text.includes('vamos')) {
            this.onResultCallback?.('vamos');
          }
        } catch (e) {
          // Fallback if res is just a string and not JSON
          if (res.includes('thamba')) {
            this.onResultCallback?.('thamba');
          } else if (res.includes('vamos')) {
            this.onResultCallback?.('vamos');
          }
        }
      });
    } catch (error) {
      console.error('Failed to start listening:', error);
    }
  }

  /**
   * Stops listening.
   */
  stopListening() {
    if (!this.isListening) return;
    
    try {
      stop();
      if (this.resultEventSubscriber) {
        this.resultEventSubscriber.remove();
        this.resultEventSubscriber = undefined;
      }
      this.isListening = false;
      console.log('Voice recognition stopped.');
    } catch (error) {
      console.error('Error stopping VoiceService:', error);
    }
  }
}

export const voiceService = new VoiceService();
