
import { GoogleGenAI, Type, Modality, LiveSessionCallbacks, LiveSession, Blob, LiveServerMessage } from "@google/genai";
import { fileToBase64 } from "../utils/file";
import type { MealPlan } from "../types";
import { createBlob, decodeAudioData, decode } from '../utils/audio';

const getGenAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY as string });

// 1. Meal Planner Service
export const generateMealPlan = async (dietaryNeeds: string, ingredients: string): Promise<MealPlan> => {
  const ai = getGenAI();
  const prompt = `
    You are a professional chef and nutritionist. Create a detailed 3-day meal plan based on the following user requirements.
    Dietary Needs: "${dietaryNeeds}"
    Available Ingredients: "${ingredients || 'None specified, use common household ingredients.'}"

    For each day, provide a plan for Breakfast, Lunch, and Dinner.
    For each meal, provide a recipe with a name, a list of ingredients, a list of instructions, and an estimated prep time.
    Ensure the recipes are creative, delicious, and adhere strictly to the user's dietary needs.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-pro",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          plan: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                day: { type: Type.STRING },
                meals: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      mealType: { type: Type.STRING },
                      recipe: {
                        type: Type.OBJECT,
                        properties: {
                          recipeName: { type: Type.STRING },
                          ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
                          instructions: { type: Type.ARRAY, items: { type: Type.STRING } },
                          prepTime: { type: Type.STRING }
                        },
                        required: ["recipeName", "ingredients", "instructions", "prepTime"]
                      }
                    },
                    required: ["mealType", "recipe"]
                  }
                }
              },
              required: ["day", "meals"]
            }
          }
        },
        required: ["plan"]
      }
    }
  });

  const jsonText = response.text.trim();
  return JSON.parse(jsonText);
};

// 2. Photo Editor Service
export const editImage = async (imageFile: File, prompt: string): Promise<string> => {
  const ai = getGenAI();
  const base64Image = await fileToBase64(imageFile);

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash-image',
    contents: {
      parts: [
        { inlineData: { data: base64Image, mimeType: imageFile.type } },
        { text: prompt },
      ],
    },
    config: {
      responseModalities: [Modality.IMAGE],
    },
  });

  const firstPart = response.candidates?.[0]?.content?.parts?.[0];
  if (firstPart && firstPart.inlineData) {
    return `data:${firstPart.inlineData.mimeType};base64,${firstPart.inlineData.data}`;
  }
  throw new Error("No image was generated.");
};


// 3. Video Creator Service
export const generateVideoFromImage = async (
  imageFile: File,
  prompt: string,
  aspectRatio: '16:9' | '9:16'
): Promise<string> => {
    const ai = getGenAI();
    const base64Image = await fileToBase64(imageFile);

    let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: prompt,
        image: {
            imageBytes: base64Image,
            mimeType: imageFile.type,
        },
        config: {
            numberOfVideos: 1,
            resolution: '720p',
            aspectRatio: aspectRatio,
        }
    });

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!downloadLink) {
        throw new Error("Video generation failed, no download link found.");
    }
    
    const videoResponse = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
    if (!videoResponse.ok) {
        throw new Error("Failed to download the generated video.");
    }
    const videoBlob = await videoResponse.blob();
    return URL.createObjectURL(videoBlob);
};

// 4. Voice Chef Service
let nextStartTime = 0;
const sources = new Set<AudioBufferSourceNode>();

interface ConnectToVoiceChefParams {
    onMessage: (message: LiveServerMessage) => void;
    onError: (e: ErrorEvent) => void;
    onClose: (e: CloseEvent) => void;
    getStream: () => MediaStream;
}

export const connectToVoiceChef = async (params: ConnectToVoiceChefParams): Promise<LiveSession> => {
    const ai = getGenAI();
    // FIX: Cast window to `any` to allow access to the webkit-prefixed AudioContext for broader browser compatibility.
    const outputAudioContext = new ((window as any).AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const outputNode = outputAudioContext.createGain();
    outputNode.connect(outputAudioContext.destination);
    
    const callbacks: LiveSessionCallbacks = {
        onopen: async () => {
          const stream = params.getStream();
          // FIX: Cast window to `any` to allow access to the webkit-prefixed AudioContext for broader browser compatibility.
          const inputAudioContext = new ((window as any).AudioContext || (window as any).webkitAudioContext)({sampleRate: 16000});
          const source = inputAudioContext.createMediaStreamSource(stream);
          const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
          
          scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
              const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
              const pcmBlob: Blob = createBlob(inputData);
              sessionPromise.then((session) => {
                  session.sendRealtimeInput({ media: pcmBlob });
              });
          };
          source.connect(scriptProcessor);
          scriptProcessor.connect(inputAudioContext.destination);
        },
        onmessage: async (message) => {
            params.onMessage(message);

            const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
                nextStartTime = Math.max(nextStartTime, outputAudioContext.currentTime);
                const audioBuffer = await decodeAudioData(decode(base64Audio), outputAudioContext, 24000, 1);
                const source = outputAudioContext.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(outputNode);
                source.addEventListener('ended', () => sources.delete(source));
                source.start(nextStartTime);
                nextStartTime += audioBuffer.duration;
                sources.add(source);
            }

            if (message.serverContent?.interrupted) {
                for (const source of sources.values()) {
                    source.stop();
                    sources.delete(source);
                }
                nextStartTime = 0;
            }
        },
        onerror: params.onError,
        onclose: params.onClose,
    };
    
    const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks,
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } } },
            systemInstruction: 'You are a friendly and helpful AI chef. Keep your answers concise and conversational.',
            outputAudioTranscription: {},
            inputAudioTranscription: {},
        }
    });

    return sessionPromise;
};
