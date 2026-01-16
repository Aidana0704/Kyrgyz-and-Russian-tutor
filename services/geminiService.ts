
import { GoogleGenAI, Modality, Type } from "@google/genai";
import { Language, Grade, Difficulty, Story } from "../types";

const MAX_RETRIES = 5; // Increased retries
const INITIAL_BACKOFF = 3000; // Increased initial backoff to 3 seconds

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

async function callAIWithRetry<T>(fn: () => Promise<T>, retries = MAX_RETRIES): Promise<T> {
  let lastError: any;
  for (let i = 0; i <= retries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      const isRateLimit = error?.message?.includes('429') || error?.status === 429 || error?.code === 429;
      if (isRateLimit && i < retries) {
        // Exponential backoff: 3s, 6s, 12s, 24s, 48s
        const delay = INITIAL_BACKOFF * Math.pow(2, i);
        console.warn(`Rate limit hit. Retrying in ${delay}ms... (Attempt ${i + 1}/${retries})`);
        await sleep(delay);
        continue;
      }
      throw error;
    }
  }
  throw lastError;
}

const getGradeTheme = (grade: Grade) => {
  switch (grade) {
    case Grade.PRE_K:
    case Grade.KINDERGARTEN:
      return "basic colors, common animals, family members, and simple household objects. Use repetitive structures and very simple sentences.";
    case Grade.FIRST:
    case Grade.SECOND:
      return "school items, hobbies, parts of the body, and simple actions. Introduce basic plot sequences and slightly more descriptive adjectives.";
    case Grade.THIRD:
    case Grade.FOURTH:
      return "cultural traditions, traditional food, geography of Kyrgyzstan and Russia, and nature. Use complex sentences, richer vocabulary, and moral lessons.";
    case Grade.FIFTH:
      return "cultural values, heritage stories, and social concepts like respect and courage. Use sophisticated prose, metaphors, and detailed descriptions of environments.";
    default:
      return "general age-appropriate vocabulary.";
  }
};

const getNarrativeComplexity = (grade: Grade) => {
  switch (grade) {
    case Grade.PRE_K:
    case Grade.KINDERGARTEN:
      return {
        sentences: "2-3 very short sentences",
        style: "repetitive, rhythmic, and simple",
        wordCount: "approx 20 words per page"
      };
    case Grade.FIRST:
    case Grade.SECOND:
      return {
        sentences: "3-4 descriptive sentences",
        style: "clear and engaging with simple adjectives",
        wordCount: "approx 40 words per page"
      };
    case Grade.THIRD:
    case Grade.FOURTH:
      return {
        sentences: "5-6 compound sentences",
        style: "immersive and sensory-rich with cultural idioms",
        wordCount: "approx 80 words per page"
      };
    case Grade.FIFTH:
      return {
        sentences: "7-8 complex sentences",
        style: "sophisticated, evocative prose with deep character internalizations and metaphors",
        wordCount: "approx 120 words per page"
      };
    default:
      return {
        sentences: "4-5 sentences",
        style: "standard descriptive story",
        wordCount: "approx 50 words per page"
      };
  }
};

export const generateStory = async (language: Language, grade: Grade, prompt?: string): Promise<Story> => {
  return callAIWithRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const themeInfo = getGradeTheme(grade);
    const complexity = getNarrativeComplexity(grade);
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate a rich, immersive, and sensory-focused children's story in ${language} for a ${grade} student.
      
      Theme/Blueprint: ${prompt || themeInfo}
      
      Narrative Requirements for ${grade}:
      - Sentence Length/Count: ${complexity.sentences} per page.
      - Prose Style: ${complexity.style}. Focus on sights, sounds, and emotions.
      - Total Pages: Exactly 3 pages.
      - Vocabulary: ${themeInfo}
      - Cultural Context: Infuse ${language === Language.KYRGYZ ? 'Kyrgyz nomadic' : 'Russian folkloric'} charm and values into the prose.
      
      JSON Object Format:
      1. 'title': A poetic title in ${language}.
      2. 'titleTranslation': English translation of the title.
      3. 'pages': Array of 3 objects, each with:
         - 'text': The story content in ${language} (adhering to the ${complexity.sentences} requirement).
         - 'translation': A natural English translation.
         - 'imagePrompt': A vivid, specific description for an artist (3D animation style).
      
      Return JSON only. No extra text.`,
      config: {
        responseMimeType: "application/json",
        maxOutputTokens: 2500, // Slightly higher to accommodate richer 5th grade text
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            titleTranslation: { type: Type.STRING },
            pages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING },
                  translation: { type: Type.STRING },
                  imagePrompt: { type: Type.STRING }
                }
              }
            }
          }
        }
      }
    });
    
    let text = response.text || "{}";
    text = text.trim();
    if (text.startsWith("```json")) {
      text = text.replace(/^```json/, "").replace(/```$/, "").trim();
    } else if (text.startsWith("```")) {
      text = text.replace(/^```/, "").replace(/```$/, "").trim();
    }

    try {
      const storyData = JSON.parse(text);
      return {
        id: Math.random().toString(36).substr(2, 9),
        title: storyData.title || "A Magical Tale",
        titleTranslation: storyData.titleTranslation || "Untitled",
        pages: Array.isArray(storyData.pages) ? storyData.pages : [],
        language
      };
    } catch (parseError) {
      console.error("AI returned malformed JSON:", text);
      throw parseError;
    }
  });
};

export const generateStoryImage = async (prompt: string): Promise<string> => {
  return callAIWithRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: `A high-quality, professional 3D animated storybook illustration: ${prompt}. Cinematic lighting, soft textures, vibrant colors, magical atmosphere, child-friendly.` }]
      }
    });
    
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    return '';
  });
};

export const getTutorResponse = async (
  message: string, 
  language: Language, 
  grade: Grade,
  history: { role: 'user' | 'model', parts: { text: string }[] }[]
) => {
  return callAIWithRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const theme = getGradeTheme(grade);
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        ...history,
        { role: 'user', parts: [{ text: message }] }
      ],
      config: {
        systemInstruction: `You are Altyn, a friendly AI tutor for kids in ${grade}. themes: ${theme}. Adapt your persona. Respond in ${language} with brief English translations.`,
        temperature: 0.7,
      }
    });
    return response.text || "I'm sorry, I couldn't hear you clearly!";
  });
};

export const generateVocabGame = async (language: Language, grade: Grade, difficulty: Difficulty) => {
  return callAIWithRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const count = difficulty === Difficulty.EASY ? 4 : difficulty === Difficulty.MEDIUM ? 6 : 8;
    const theme = getGradeTheme(grade);
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate exactly ${count} ${language} words and English translations. Student in ${grade}. Theme: ${theme}. Return JSON array of objects.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              native: { type: Type.STRING },
              translation: { type: Type.STRING }
            },
            required: ["native", "translation"]
          }
        }
      }
    });
    return JSON.parse(response.text || "[]");
  });
};

export const generateSentenceGame = async (language: Language, grade: Grade, difficulty: Difficulty) => {
  return callAIWithRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const theme = getGradeTheme(grade);
    
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate English and ${language} sentences for ${grade}. Theme: ${theme}. Return JSON object.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            english: { type: Type.STRING },
            native: { type: Type.STRING },
            scrambled: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    });
    return JSON.parse(response.text || "{}");
  });
};

export const generateListenRepeatTask = async (language: Language, grade: Grade, difficulty: Difficulty) => {
  return callAIWithRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Generate a fun phrase in ${language} for ${grade}. Return JSON with native and translation.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            native: { type: Type.STRING },
            translation: { type: Type.STRING }
          }
        }
      }
    });
    return JSON.parse(response.text || "{}");
  });
};

export const generateSoundIdentifyTask = async (language: Language, grade: Grade, difficulty: Difficulty) => {
  return callAIWithRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const theme = getGradeTheme(grade);
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Identify the Sound challenge in ${language} for ${grade}. Theme: ${theme}. Return JSON.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            soundOnomatopoeia: { type: Type.STRING },
            correctAnswer: { type: Type.STRING },
            translation: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    });
    return JSON.parse(response.text || "{}");
  });
};

export const generateImageQuizTask = async (language: Language, grade: Grade, difficulty: Difficulty) => {
  return callAIWithRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const theme = getGradeTheme(grade);
    
    const metaResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Pick a noun in ${language} related to ${theme}. Return JSON with targetWord, translation, and options.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            targetWord: { type: Type.STRING },
            translation: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } }
          }
        }
      }
    });
    const meta = JSON.parse(metaResponse.text || "{}");
    
    const imgResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: `Friendly 3D cartoon illustration of ${meta.translation} for a kids app.` }]
      }
    });
    
    let imageUrl = '';
    if (imgResponse.candidates?.[0]?.content?.parts) {
      for (const part of imgResponse.candidates[0].content.parts) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }
    return { ...meta, imageUrl };
  });
};

export const generateCultureQuizTask = async (language: Language, grade: Grade, difficulty: Difficulty) => {
  return callAIWithRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const theme = getGradeTheme(grade);
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Culture quiz for ${grade} in ${language}. Theme: ${theme}. Return JSON.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            question: { type: Type.STRING },
            correctAnswer: { type: Type.STRING },
            options: { type: Type.ARRAY, items: { type: Type.STRING } },
            translation: { type: Type.STRING },
            explanation: { type: Type.STRING }
          }
        }
      }
    });
    return JSON.parse(response.text || "{}");
  });
};

export const checkPronunciation = async (target: string, base64Audio: string, mimeType: string, language: Language, grade: Grade, difficulty: Difficulty) => {
  return callAIWithRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { text: `Grade ${grade} child said "${target}" in ${language}. Listen and provide feedback.` },
            { inlineData: { mimeType, data: base64Audio } }
          ]
        }
      ]
    });
    return response.text || "Good attempt! Keep practicing.";
  });
};

export const generateSpeech = async (text: string, difficulty: Difficulty = Difficulty.EASY, grade: Grade = Grade.KINDERGARTEN) => {
  return callAIWithRetry(async () => {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    let speedDesc = "slowly and clearly";
    if (difficulty === Difficulty.HARD) speedDesc = "naturally";

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Say ${speedDesc}: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  });
};

export const playRawAudio = async (base64Audio: string) => {
  if (!base64Audio) return;
  const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  const binaryString = atob(base64Audio);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) bytes[i] = binaryString.charCodeAt(i);
  const dataInt16 = new Int16Array(bytes.buffer);
  const buffer = audioCtx.createBuffer(1, dataInt16.length, 24000);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < dataInt16.length; i++) channelData[i] = dataInt16[i] / 32768.0;
  const source = audioCtx.createBufferSource();
  source.buffer = buffer;
  source.connect(audioCtx.destination);
  source.start();
};
