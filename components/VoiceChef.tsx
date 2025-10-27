
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { connectToVoiceChef } from '../services/geminiService';
import { MicrophoneIcon } from './icons/MicrophoneIcon';
import { StopIcon } from './icons/StopIcon';
import type { LiveSession } from '@google/genai';

type ConnectionState = 'disconnected' | 'connecting' | 'connected';
interface TranscriptionEntry {
  speaker: 'user' | 'model';
  text: string;
}

const VoiceChef: React.FC = () => {
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [transcription, setTranscription] = useState<TranscriptionEntry[]>([]);
  const [error, setError] = useState<string | null>(null);

  const sessionPromiseRef = useRef<Promise<LiveSession> | null>(null);
  const currentInputTranscriptionRef = useRef('');
  const currentOutputTranscriptionRef = useRef('');
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const stopConversation = useCallback(async () => {
    if (sessionPromiseRef.current) {
      try {
        const session = await sessionPromiseRef.current;
        session.close();
      } catch (e) {
        console.error("Error closing session:", e);
      }
    }
    
    if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
    }
    if (mediaStreamSourceRef.current) {
        mediaStreamSourceRef.current.disconnect();
        mediaStreamSourceRef.current = null;
    }
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
        audioContextRef.current = null;
    }
    
    setConnectionState('disconnected');
    sessionPromiseRef.current = null;
  }, []);

  const startConversation = useCallback(async () => {
    setConnectionState('connecting');
    setError(null);
    setTranscription([]);
    currentInputTranscriptionRef.current = '';
    currentOutputTranscriptionRef.current = '';

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      sessionPromiseRef.current = connectToVoiceChef({
        onMessage: (message) => {
          if (message.serverContent?.inputTranscription) {
            currentInputTranscriptionRef.current += message.serverContent.inputTranscription.text;
          }
          if (message.serverContent?.outputTranscription) {
            currentOutputTranscriptionRef.current += message.serverContent.outputTranscription.text;
          }
          if (message.serverContent?.turnComplete) {
              const fullInput = currentInputTranscriptionRef.current;
              const fullOutput = currentOutputTranscriptionRef.current;
              setTranscription(prev => [
                  ...prev,
                  { speaker: 'user', text: fullInput },
                  { speaker: 'model', text: fullOutput }
              ]);
              currentInputTranscriptionRef.current = '';
              currentOutputTranscriptionRef.current = '';
          }
        },
        onError: (err) => {
          console.error("Session Error:", err);
          setError("A connection error occurred.");
          stopConversation();
        },
        onClose: () => {
          stopConversation();
        },
        getStream: () => stream,
      });

      await sessionPromiseRef.current;
      setConnectionState('connected');

    } catch (err) {
      console.error("Failed to start conversation", err);
      setError("Could not access microphone. Please grant permission and try again.");
      setConnectionState('disconnected');
    }
  }, [stopConversation]);

  useEffect(() => {
    return () => {
      stopConversation();
    };
  }, [stopConversation]);

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-base-300 p-6 rounded-xl shadow-2xl">
        <h2 className="text-3xl font-bold mb-4 text-white text-center">AI Voice Chef</h2>
        <p className="text-gray-400 mb-6 text-center">Tap the microphone to start a conversation. Ask for recipe ideas, cooking steps, or ingredient substitutions.</p>

        <div className="flex justify-center my-8">
          <button
            onClick={connectionState === 'disconnected' ? startConversation : stopConversation}
            className={`rounded-full w-24 h-24 flex items-center justify-center transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-opacity-50
              ${connectionState === 'connected' ? 'bg-red-600 hover:bg-red-700 focus:ring-red-400 animate-pulse' : ''}
              ${connectionState === 'connecting' ? 'bg-yellow-500 cursor-not-allowed' : ''}
              ${connectionState === 'disconnected' ? 'bg-brand-primary hover:bg-green-600 focus:ring-green-400' : ''}`}
          >
            {connectionState !== 'connected' ? <MicrophoneIcon /> : <StopIcon />}
          </button>
        </div>
        {error && <p className="text-red-400 mt-4 text-center">{error}</p>}

        <div className="bg-base-200 p-4 rounded-lg min-h-[200px] max-h-[400px] overflow-y-auto space-y-4">
          {transcription.length === 0 && connectionState === 'disconnected' && (
              <p className="text-gray-500 text-center pt-16">Conversation will appear here...</p>
          )}
          {connectionState === 'connecting' && (
              <p className="text-gray-400 text-center pt-16">Connecting...</p>
          )}
          {transcription.map((entry, index) => (
            <div key={index} className={`flex ${entry.speaker === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-xs md:max-w-md p-3 rounded-xl ${entry.speaker === 'user' ? 'bg-brand-primary text-white' : 'bg-base-300 text-gray-200'}`}>
                <p>{entry.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default VoiceChef;
