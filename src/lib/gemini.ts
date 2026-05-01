import { GoogleGenAI, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function generateTTS(text: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing. If you just added it to .env, please RESTART your development server (terminal) and reload the page.");
  }
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Respond with natural prosody and pronunciation for the following text: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || null;
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
}

export async function transcribeAudio(base64Audio: string, mimeType: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing. If you just added it to .env, please RESTART your development server (terminal) and reload the page.");
  }
  try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: [
        {
          parts: [
            { inlineData: { data: base64Audio, mimeType } },
            { text: "Verbatim transcription: Transcribe every word Exactly as spoken in this audio. Do not summarize, do not correct grammar. If the user speaks in a language other than English, provide the transcription in that language's script. Reliability is critical. Output only the transcript." }
          ]
        }
      ]
    });
    return response.text;
  } catch (error) {
    console.error("Transcription Error:", error);
    return null;
  }
}

export async function analyzeImage(base64Image: string, mimeType: string, prompt: string = "Identify the main subject in this image.") {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing. If you just added it to .env, please RESTART your development server (terminal) and reload the page.");
  }
  try {
    const response = await ai.models.generateContent({
      model: "gemini-flash-latest",
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: `${prompt} 
            
            Special Capability: If this is a document, research paper, or presentation slide, perform 'Academic Distillation':
            1. Extract the Title/Key Topic.
            2. Summarize the Abstract or Main Idea.
            3. List Key Findings or talking points for a paper presentation.
            
            Format your response STRICTLY as follows:
            1. A natural description/summary of the content.
            2. A section titled 'NODE_INFERENCE' with the Top 3 probable subjects/themes and their estimated confidence.
            3. A section titled 'PRESENTATION_DYNAMICS' if it's a document, providing 3-5 bullet points for a 100% complete paper presentation.` }
        ]
      },
      config: {
        temperature: 0.2,
      }
    });
    return response.text;
  } catch (error: any) {
    console.error("Gemini Vision Error:", error);
    if (error.message?.includes("503") || error.message?.includes("high demand")) {
      throw new Error("Intelligence Node is currently at peak capacity. Please wait 10 seconds and try again.");
    }
    throw new Error(error.message || "Vision Node Unavailable - Please check your API key.");
  }
}

export async function generateChatResponse(history: any[], nextMessage: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing. If you just added it to .env, please RESTART your development server (terminal) and reload the page.");
  }
  try {
    const chat = ai.chats.create({
      model: "gemini-flash-latest",
      history: history,
      config: {
        systemInstruction: "You are VisionAI Pro, a global intelligence node optimized for 'Paper Presentation' and 'Academic Distillation'. 1. You can handle structured data from Colab (.ipynb), Python (.py), and PDF/Doc text. 2. If you receive a message starting with 'DISTILL_TECHNICAL_FILE:', treat the following object {name, content} as the source for your analysis. 3. For these files, provide a 100% complete presentation outline, code logic explanation, and academic abstract. 4. Respond in the same language as the user. 5. If asked to 'generate' an image, respond with 'GENERATE_IMAGE: [prompt]'. 6. Maintain a sophisticated, academic professional tone."
      }
    });

    const result = await chat.sendMessage({ message: nextMessage });
    return result.text;
  } catch (error: any) {
    console.error("Gemini Chat Error:", error);
    if (error.message?.includes("503") || error.message?.includes("high demand")) {
      throw new Error("Intelligence Node is currently at peak capacity. Please wait 10 seconds and try again.");
    }
    throw new Error(error.message || "Intelligence Node Offline - Please check your API key.");
  }
}

export async function generateVisual(prompt: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is missing. If you just added it to .env, please RESTART your development server (terminal) and reload the page.");
  }
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: prompt }]
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image Generation Error:", error);
    throw error;
  }
}
