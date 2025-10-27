
import React, { useState, useCallback, useEffect } from 'react';
import { generateVideoFromImage } from '../services/geminiService';
import { fileToBase64 } from '../utils/file';
import { VideoIcon } from './icons/VideoIcon';

type AspectRatio = '16:9' | '9:16';

const loadingMessages = [
  "Preheating the virtual oven...",
  "Sourcing the freshest digital ingredients...",
  "Simmering the pixels to perfection...",
  "Plating your cinematic masterpiece...",
  "Adding a dash of AI magic...",
  "Your video is almost ready to serve!",
];

const VideoCreator: React.FC = () => {
  const [apiKeySelected, setApiKeySelected] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>('16:9');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState(loadingMessages[0]);
  const [error, setError] = useState<string | null>(null);

  const checkApiKey = useCallback(async () => {
      if (window.aistudio && typeof window.aistudio.hasSelectedApiKey === 'function') {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setApiKeySelected(hasKey);
      }
  }, []);

  useEffect(() => {
    checkApiKey();
  }, [checkApiKey]);

  useEffect(() => {
    let interval: number;
    if (isLoading) {
      interval = window.setInterval(() => {
        setLoadingMessage(prev => {
          const currentIndex = loadingMessages.indexOf(prev);
          const nextIndex = (currentIndex + 1) % loadingMessages.length;
          return loadingMessages[nextIndex];
        });
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  const handleSelectKey = async () => {
    if (window.aistudio && typeof window.aistudio.openSelectKey === 'function') {
      await window.aistudio.openSelectKey();
      // Assume success and update UI immediately to avoid race conditions
      setApiKeySelected(true);
    }
  };
  
  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        const base64 = await fileToBase64(file);
        setImage(base64);
        setImageFile(file);
        setVideoUrl(null);
        setError(null);
      } catch (err) {
        setError('Failed to load image.');
        console.error(err);
      }
    }
  };

  const handleGenerateVideo = useCallback(async () => {
    if (!imageFile || !prompt.trim()) {
      setError('Please upload an image and provide a video prompt.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setVideoUrl(null);

    try {
      const url = await generateVideoFromImage(imageFile, prompt, aspectRatio);
      setVideoUrl(url);
    } catch (e: any) {
      console.error(e);
      if (e.message && e.message.includes("Requested entity was not found.")) {
          setError("API Key not found. Please select your API key again.");
          setApiKeySelected(false);
      } else {
        setError('Failed to generate video. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [imageFile, prompt, aspectRatio]);

  if (!apiKeySelected) {
    return (
        <div className="flex flex-col items-center justify-center text-center p-8 bg-base-300 rounded-xl shadow-2xl">
            <h2 className="text-2xl font-bold mb-4">API Key Required for Video Generation</h2>
            <p className="text-gray-400 mb-6 max-w-md">The Veo video generation model requires you to select an API key. This is a mandatory step before you can create videos.</p>
            <button onClick={handleSelectKey} className="bg-brand-secondary text-white font-bold py-3 px-6 rounded-lg hover:bg-orange-500 transition-colors">
                Select API Key
            </button>
            <p className="text-xs text-gray-500 mt-4">
                For more information, please see the <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="underline hover:text-brand-secondary">billing documentation</a>.
            </p>
        </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-base-300 p-6 rounded-xl shadow-2xl mb-8">
        <h2 className="text-3xl font-bold mb-4 text-white">AI Video Creator</h2>
        <p className="text-gray-400 mb-6">Upload a starting image for your dish, describe a scene, and watch it come to life as a short video.</p>

        <div className="space-y-4">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-brand-primary file:text-white hover:file:bg-green-600 cursor-pointer"
          />
          {image && (
            <>
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="e.g., A cinematic slow pan with steam rising"
                className="w-full p-3 bg-base-200 rounded-lg border border-base-100 focus:ring-2 focus:ring-brand-primary focus:outline-none transition-shadow"
              />
              <div className="flex items-center space-x-4 text-gray-300">
                <span className="font-semibold">Aspect Ratio:</span>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input type="radio" name="aspectRatio" value="16:9" checked={aspectRatio === '16:9'} onChange={() => setAspectRatio('16:9')} className="form-radio text-brand-primary focus:ring-brand-primary" />
                  <span>16:9 (Landscape)</span>
                </label>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input type="radio" name="aspectRatio" value="9:16" checked={aspectRatio === '9:16'} onChange={() => setAspectRatio('9:16')} className="form-radio text-brand-primary focus:ring-brand-primary" />
                  <span>9:16 (Portrait)</span>
                </label>
              </div>
            </>
          )}
          <button
            onClick={handleGenerateVideo}
            disabled={isLoading || !image}
            className="w-full bg-brand-primary text-white font-bold py-3 px-4 rounded-lg hover:bg-green-600 transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
          >
            <VideoIcon />
            <span>{isLoading ? 'Generating...' : 'Generate Video'}</span>
          </button>
        </div>
        {error && <p className="text-red-400 mt-4 text-center">{error}</p>}
      </div>
      
      <div className="bg-base-300 rounded-lg p-4 min-h-[300px] flex items-center justify-center">
        {isLoading ? (
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-primary"></div>
              <p className="text-lg text-gray-300">Video generation can take a few minutes.</p>
              <p className="text-brand-secondary font-semibold">{loadingMessage}</p>
            </div>
        ) : videoUrl ? (
          <video src={videoUrl} controls autoPlay loop className="max-w-full max-h-[500px] rounded-md shadow-lg" />
        ) : image ? (
          <img src={image} alt="Starting frame" className="max-w-full max-h-[500px] rounded-md shadow-lg" />
        ) : (
          <p className="text-gray-500">Upload an image to create a video</p>
        )}
      </div>
    </div>
  );
};

export default VideoCreator;
