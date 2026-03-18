import { GoogleGenAI, Modality } from "@google/genai";

export const VOICES = [
  { id: 'Kore', name: 'Kore', description: 'Balanced & Professional', gender: 'Female', sample: 'Hello, I am Kore. I provide a balanced and professional voice for your projects.' },
  { id: 'Puck', name: 'Puck', description: 'Energetic & Bright', gender: 'Male', sample: 'Hey there! I am Puck. I bring energy and brightness to every sentence I speak!' },
  { id: 'Charon', name: 'Charon', description: 'Deep & Authoritative', gender: 'Male', sample: 'Greetings. I am Charon. My voice is deep, authoritative, and commanding.' },
  { id: 'Fenrir', name: 'Fenrir', description: 'Warm & Narrative', gender: 'Male', sample: 'Welcome. I am Fenrir. I specialize in warm, narrative storytelling.' },
  { id: 'Zephyr', name: 'Zephyr', description: 'Soft & Ethereal', gender: 'Female', sample: 'Hello. I am Zephyr. My voice is soft, ethereal, and calming.' },
];

export interface TTSOptions {
  text: string;
  voiceId: string;
  speakingRate?: number;
  pitch?: number;
}

export async function synthesizeSpeech(options: TTSOptions): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const ai = new GoogleGenAI({ apiKey });
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-preview-tts",
    contents: [{ parts: [{ text: options.text }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { 
            voiceName: options.voiceId,
          },
        },
      },
    },
  });

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  
  if (!base64Audio) {
    throw new Error("Failed to generate audio content.");
  }

  // The model returns raw PCM (16-bit, 24kHz, mono). 
  // We need to wrap it in a WAV header for the browser to play it.
  return wrapInWavHeader(base64Audio, 24000);
}

function wrapInWavHeader(base64Pcm: string, sampleRate: number): string {
  const pcmData = Uint8Array.from(atob(base64Pcm), c => c.charCodeAt(0));
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * bitsPerSample / 8;
  const blockAlign = numChannels * bitsPerSample / 8;
  const dataSize = pcmData.length;
  const chunkSize = 36 + dataSize;

  const header = new ArrayBuffer(44);
  const view = new DataView(header);

  // RIFF identifier
  writeString(view, 0, 'RIFF');
  // RIFF chunk length
  view.setUint32(4, chunkSize, true);
  // RIFF type
  writeString(view, 8, 'WAVE');
  // format chunk identifier
  writeString(view, 12, 'fmt ');
  // format chunk length
  view.setUint32(16, 16, true);
  // sample format (raw PCM)
  view.setUint16(20, 1, true);
  // channel count
  view.setUint16(22, numChannels, true);
  // sample rate
  view.setUint32(24, sampleRate, true);
  // byte rate (sample rate * block align)
  view.setUint32(28, byteRate, true);
  // block align (channel count * bytes per sample)
  view.setUint16(32, blockAlign, true);
  // bits per sample
  view.setUint16(34, bitsPerSample, true);
  // data chunk identifier
  writeString(view, 36, 'data');
  // data chunk length
  view.setUint32(40, dataSize, true);

  const wavData = new Uint8Array(44 + dataSize);
  wavData.set(new Uint8Array(header), 0);
  wavData.set(pcmData, 44);

  return btoa(String.fromCharCode(...wavData));
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}
