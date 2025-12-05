import { GoogleGenAI } from "@google/genai";

const apiKey = process.env.API_KEY || '';

// Initialize client safely (assuming environment is set up correctly as per instructions)
let ai: GoogleGenAI | null = null;
try {
    if (apiKey) {
        ai = new GoogleGenAI({ apiKey });
    }
} catch (error) {
    console.error("Failed to initialize Gemini Client", error);
}

export const generateCaption = async (imageBase64: string, mood: string): Promise<string> => {
  if (!ai) {
    return "API Key missing. Cannot generate caption.";
  }

  try {
    const model = 'gemini-2.5-flash';
    const prompt = `Act as a social media manager. Create a short, catchy, and engaging caption for a music video with a "${mood}" vibe. Keep it under 20 words. Add 3 relevant hashtags.`;

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
            {
                inlineData: {
                    mimeType: 'image/jpeg',
                    data: imageBase64
                }
            },
            {
                text: prompt
            }
        ]
      },
    });

    return response.text || "Could not generate caption.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Error generating caption. Please try again.";
  }
};
