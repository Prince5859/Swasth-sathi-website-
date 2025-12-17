import { GoogleGenAI } from "@google/genai";
import { HealthCategory, UserDetails } from "../types";

export const generateHealthTips = async (
  category: HealthCategory,
  categoryLabel: string,
  userDetails: UserDetails,
  customQuery?: string
): Promise<string> => {
  try {
    // Initialize AI with the environment variable as per guidelines
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

    const agePart = userDetails.age ? `User Age: ${userDetails.age}.` : '';
    const genderPart = userDetails.gender ? `User Gender: ${userDetails.gender}.` : '';
    
    // Determine the main topic
    let topic = categoryLabel;
    if (category === HealthCategory.CUSTOM && customQuery) {
        topic = customQuery;
    }

    // System instruction updated for STRICT VALIDATION and DETAILED responses
    const systemInstruction = `You are "Swasthya Saathi", a knowledgeable and caring Indian health expert.
    
    Target Audience: Hindi speaking Indians.
    
    *** CRITICAL INSTRUCTION: VALIDATION FIRST ***
    Before generating any tips, you MUST analyze the User's Query.
    1. Check if the input is Gibberish/Random (e.g., "asdf", "hghg", "1234").
    2. Check if the input is COMPLETELY unrelated to health (e.g., "How to drive a car", "Best mobile phone", "Coding").
    
    IF the input is Gibberish OR Unrelated to Health:
    You MUST respond with ONLY this Hindi sentence:
    "माफ़ कीजिये, मैं केवल स्वास्थ्य (Health) से जुड़ी समस्याओं में मदद कर सकता हूँ। कृपया कोई बीमारी या लक्षण बताएं।"
    (Do not provide any tips in this case).

    IF the input is valid (Health/Body/Wellness related), proceed with the following task:

    Task: Provide comprehensive, detailed, and practical health tips.
    
    Guidelines:
    1. Language: STRICTLY HINDI (Clear, warm, and easy to understand).
    2. Depth: Provide detailed explanations. Explain "Why" it happens and "How" to fix it.
    3. Content Focus: Ayurvedic remedies, lifestyle changes, yoga/exercise, and dietary habits.
    
    Structure of Response (Use Markdown):
    - **Introduction**: A warm opening acknowledging their concern.
    - **Understanding the Issue**: Briefly explain why this problem occurs (Root cause).
    - **Detailed Tips (5-7 Points)**: Give actionable advice. For each point:
        *   Use a Bold Heading with an Emoji.
        *   Explain the method in detail (Step-by-step).
        *   Explain the benefit.
    - **Home Remedy (Gharelu Nuskha)**: Provide at least one specific recipe or method in detail.
    - **Simple Routine**: A small suggestion for their daily routine.
    - **Conclusion**: Encouraging closing words.
    
    SAFETY RULES:
    - NO Allopathic medical prescriptions.
    - Always advise consulting a doctor for severe symptoms.
    - Use clear disclaimers.`;

    const prompt = `Topic/Query: "${topic}". \nContext Details: ${agePart} ${genderPart}. \nPlease provide a full detailed guide.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.5, // Lowered temperature to be more deterministic about validation
        maxOutputTokens: 2500,
      }
    });

    return response.text || "माफ़ी क्षमा करें, अभी जानकारी उपलब्ध नहीं है। कृपया बाद में प्रयास करें।";
  } catch (error) {
    console.error("AI Error:", error);
    // Return specific error structure or message if needed, currently returning the friendly message
    return "तकनीकी समस्या के कारण अभी टिप्स नहीं मिल पा रहे हैं। कृपया अपना इंटरनेट चेक करें और दोबारा कोशिश करें।";
  }
};