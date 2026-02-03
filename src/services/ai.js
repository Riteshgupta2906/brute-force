
import { GoogleGenAI } from "@google/genai";

// Initialize Gemini Client Lazily
// Note: In a real extension, we should probably fetch this from storage/options
// For now, we assume it's in env or user provides it.
// Since this is a client-side app (store/modal), we need the key.
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY; 

let ai = null;

function getAiClient() {
    if (!ai && API_KEY) {
        ai = new GoogleGenAI({ apiKey: API_KEY });
    }
    return ai;
}

/**
 * Analyze the Time and Space complexity of the provided code.
 * @param {string} code - The solution code.
 * @param {string} language - The programming language.
 * @returns {Promise<{timeComplexity: string, spaceComplexity: string} | null>}
 */
export async function analyzeComplexity(code, language, model = 'gemini-3-flash-preview') {
  if (!API_KEY) {
      console.warn('[LeetCode AI] Missing VITE_GEMINI_API_KEY');
      return null;
  }

  const client = getAiClient();
  if (!client) return null;

  try {
    const prompt = `
      Analyze the Time and Space complexity of the following ${language} code.
      
      Code:
      ${code}
      
      Return ONLY a raw JSON object (no markdown formatting, no backticks) with the following structure:
      {
        "timeComplexity": "O(...)",
        "spaceComplexity": "O(...)",
        "timeComplexityExplanation": "Detailed explanation of how the time complexity was calculated (max 2 sentences).",
        "spaceComplexityExplanation": "Detailed explanation of how the space complexity was calculated (max 2 sentences).",
        "alternativeApproach": {
            "name": "Name of a better or alternate approach (e.g. 'HashMap Approach')",
            "description": "Brief description of the logic.",
            "timeComplexity": "O(...)",
            "spaceComplexity": "O(...)",
            "explanation": "Why this alternative is better (or worse)."
        }
      }
      
      Keep the complexity notation standard (Big O).
    `;

    // Use gemini-2.0-flash-exp as safer default, or user's requested model if available
    const response = await client.models.generateContent({
      model: model, 
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    // Handle different response structures from @google/genai vs google-generative-ai
    // The new SDK response might be a wrapper with data property or direct object
    console.log('[LeetCode AI] Gemini Raw Response:', response);

    let text;
    if (typeof response.text === 'function') {
        text = response.text();
    } else if (response.candidates?.[0]?.content?.parts?.[0]?.text) {
        text = response.candidates[0].content.parts[0].text;
    } else {
        throw new Error('Unexpected response format');
    }

    console.log('[LeetCode AI] Gemini Response Text:', text);
    
    // Clean up if markdown is still present despite instructions
    const jsonStr = text.replace(/```json|```/g, '').trim();
    return JSON.parse(jsonStr);

  } catch (error) {
    console.error('[LeetCode AI] Complexity analysis failed:', error);
    return null;
  }
}
