import { GoogleGenAI, Type } from '@google/genai';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface AgriAnswerResult {
  summary: string;
  verifiedGuidance: string[];
  aiSuggestions: string[];
  disclaimer: string;
}

export async function askAgriAssistant(params: {
  question: string;
  cropContext?: string;
  district?: string;
  language: 'en' | 'ta';
}): Promise<AgriAnswerResult> {
  const ai = getAiClient();
  const langLabel = params.language === 'ta' ? 'Tamil (தமிழ்)' : 'English';

  const systemInstruction = `You are an agricultural extension assistant for Farmer Friend – FreshGuard supporting farmers in India (especially Tamil Nadu).
Respond in ${langLabel}.
Be practical, concise, and accessible for farmers.
CRITICAL RULES:
1. Clearly separate "verifiedGuidance" (well-established ICAR / TNAU / standard agronomic best practices) from "aiSuggestions" (contextual AI-generated recommendations that require local KVK or agronomist confirmation).
2. Never guarantee yields, chemical dosages without label checks, or spoilage absence.
3. Keep bullet points concrete and actionable.`;

  const prompt = `Farmer District: ${params.district || 'Coimbatore, Tamil Nadu'}
Selected Crop Context: ${params.cropContext || 'General mixed crops'}
Farmer Question: ${params.question}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: {
            type: Type.STRING,
            description: 'Direct 2-sentence practical answer in the requested language.',
          },
          verifiedGuidance: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Established agronomic guidance points.',
          },
          aiSuggestions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Adaptive AI-generated suggestions for local consideration.',
          },
          disclaimer: {
            type: Type.STRING,
            description: 'Short verification note reminding the farmer to verify chemical dosages/local conditions with an agricultural officer.',
          },
        },
        required: ['summary', 'verifiedGuidance', 'aiSuggestions', 'disclaimer'],
      },
    },
  });

  const raw = (response.text || '{}').trim();
  const parsed = JSON.parse(raw) as AgriAnswerResult;
  return parsed;
}

export interface AiWeatherPrecautionResult {
  cropSpecificAdvisories: Array<{
    crop: string;
    precaution: string;
    reasoning: string;
  }>;
  sourceLabel: string;
}

export async function generateWeatherPrecautions(params: {
  district: string;
  crops: string[];
  weatherSummary: string;
  sensorSummary: string;
  language: 'en' | 'ta';
}): Promise<AiWeatherPrecautionResult> {
  const ai = getAiClient();
  const langLabel = params.language === 'ta' ? 'Tamil (தமிழ்)' : 'English';

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `District: ${params.district}
Farmer Crops: ${params.crops.length > 0 ? params.crops.join(', ') : 'Paddy, Tomato, Onion'}
Official Weather Data: ${params.weatherSummary}
Local ESP32 Field Sensor Readings: ${params.sensorSummary}

Generate crop-specific precautions in ${langLabel}. Distinguish clearly that these are AI-generated advisory suggestions synthesized from the forecast and sensor observations.`,
    config: {
      systemInstruction:
        'You are an agricultural weather advisory AI. Provide practical crop-specific precautions in the requested language. Do not invent sensor or forecast numbers beyond what is supplied.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          cropSpecificAdvisories: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                crop: { type: Type.STRING },
                precaution: { type: Type.STRING },
                reasoning: { type: Type.STRING },
              },
              required: ['crop', 'precaution', 'reasoning'],
            },
          },
          sourceLabel: { type: Type.STRING },
        },
        required: ['cropSpecificAdvisories', 'sourceLabel'],
      },
    },
  });

  const raw = (response.text || '{}').trim();
  return JSON.parse(raw) as AiWeatherPrecautionResult;
}
