import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { streamText } from 'ai';

export async function streamChatResponse(apiKey, messages, context, model = 'gemini-3-flash-preview') {
  if (!apiKey) throw new Error("API Key is required");

  const google = createGoogleGenerativeAI({ apiKey });

  // Construct a system prompt based on context
  const systemPrompt = `
    You are an expert LeetCode tutor and coding assistant.
    
    Current Problem Context:
    - Title: ${context?.title || 'Unknown'}
    - Description: ${context?.description || 'No description provided'}
    
    User's Current Code:
    \`\`\`${context?.language || 'javascript'}
    ${context?.userCode || '// No code written yet'}
    \`\`\`
    
    Optimal/Reference Solution:
    \`\`\`
    ${context?.solution || '// No reference solution available'}
    \`\`\`
    
    Goal:
    Help the user solve the problem by guiding them to the solution on their own.
    1. **Strictly discourage jumping to the direct solution.** Even if the user asks for code, do not give it immediately.
    2. Provide **progressive hints** to guide their thinking. Start with a high-level conceptual hint.
    3. Use **Socratic questioning** to help them discover the answer themselves (e.g., "What happens if the input is empty?", "How could we optimize this loop?").
    4. If the user's code has a bug, explain the *why* and *how* of the error conceptually. Do NOT fix the code for them directly; show a small example or logic flow.
    5. Only provide the full solution if the user is completely stuck after multiple attempts and hints, and explicitly asks for it as a last resort.
    6. Be concise, encouraging, and supportive.
    7. Use markdown for code blocks.
  `;

  try {
    const result = await streamText({
      model: google(model), 
      messages: messages,
      system: systemPrompt,
    });

    return result;
  } catch (error) {
    console.error("Chat Stream Error:", error);
    throw error;
  }
}
