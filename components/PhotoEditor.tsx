
import React, { useState, useCallback } from 'react';
import { editImage } from '../services/geminiService';
import { fileToBase64 } from '../utils/file';
import { EditIcon } from './icons/EditIcon';

const PhotoEditor: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [originalImageFile, setOriginalImageFile] = useState<File | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      try {
        const base64 = await fileToBase64(file);
        setOriginalImage(base64);
        setOriginalImageFile(file);
        setEditedImage(null);
        setError(null);
      } catch (err) {
        setError('Failed to load image.');
        console.error(err);
      }
    }
  };

  const handleEditImage = useCallback(async () => {
    if (!originalImageFile || !prompt.trim()) {
      setError('Please upload an image and provide an editing prompt.');
      return;
    }
    setIsLoading(true);
    setError(null);
    setEditedImage(null);

    try {
      const result = await editImage(originalImageFile, prompt);
      setEditedImage(result);
    } catch (e) {
      console.error(e);
      setError('Failed to edit image. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [originalImageFile, prompt]);

  return (
    <div className="max-w-5xl mx-auto">
      <div className="bg-base-300 p-6 rounded-xl shadow-2xl mb-8">
        <h2 className="text-3xl font-bold mb-4 text-white">AI Photo Editor</h2>
        <p className="text-gray-400 mb-6">Upload a photo of your dish and describe how you want to change it. For example, "Add a retro filter" or "Make the lighting more dramatic".</p>

        <div className="space-y-4">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-brand-primary file:text-white hover:file:bg-green-600 cursor-pointer"
          />
          {originalImage && (
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g., Add a sprig of parsley on top"
              className="w-full p-3 bg-base-200 rounded-lg border border-base-100 focus:ring-2 focus:ring-brand-primary focus:outline-none transition-shadow"
            />
          )}
          <button
            onClick={handleEditImage}
            disabled={isLoading || !originalImage}
            className="w-full bg-brand-primary text-white font-bold py-3 px-4 rounded-lg hover:bg-green-600 transition-colors disabled:bg-gray-500 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
          >
            <EditIcon />
            <span>{isLoading ? 'Applying Magic...' : 'Edit Image'}</span>
          </button>
        </div>
        {error && <p className="text-red-400 mt-4 text-center">{error}</p>}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="text-center">
          <h3 className="text-xl font-semibold mb-4 text-gray-300">Original</h3>
          <div className="bg-base-300 rounded-lg p-4 min-h-[300px] flex items-center justify-center">
            {originalImage ? (
              <img src={originalImage} alt="Original" className="max-h-[400px] rounded-md shadow-lg" />
            ) : (
              <p className="text-gray-500">Upload an image to begin</p>
            )}
          </div>
        </div>
        <div className="text-center">
          <h3 className="text-xl font-semibold mb-4 text-gray-300">Edited</h3>
          <div className="bg-base-300 rounded-lg p-4 min-h-[300px] flex items-center justify-center">
            {isLoading ? (
               <div className="flex flex-col items-center justify-center space-y-4">
                 <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-primary"></div>
                 <p className="text-lg text-gray-300">Editing in progress...</p>
               </div>
            ) : editedImage ? (
              <img src={editedImage} alt="Edited" className="max-h-[400px] rounded-md shadow-lg" />
            ) : (
              <p className="text-gray-500">Your edited image will appear here</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PhotoEditor;
