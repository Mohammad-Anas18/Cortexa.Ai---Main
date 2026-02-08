
import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from 'dotenv';
dotenv.config();

const API_KEY = process.env.GEMINI_API_KEY;

export class GeminiService {
    private static genAI = new GoogleGenerativeAI(API_KEY || '');
    private static model = GeminiService.genAI.getGenerativeModel({ model: "gemini-pro" });

    static async generateResponse(message: string, history: Array<{ role: 'user' | 'model', parts: string }> = []) {
        if (!API_KEY) {
            return "Error: GEMINI_API_KEY is not set in the environment.";
        }

        try {
            const chat = this.model.startChat({
                history: history.map(h => ({
                    role: h.role,
                    parts: [{ text: h.parts }]
                })),
                generationConfig: {
                    maxOutputTokens: 1000,
                },
            });

            const result = await chat.sendMessage(message);
            const response = await result.response;
            return response.text();
        } catch (error) {
            console.error("Gemini API Error:", error);
            return "I'm sorry, I encountered an error connecting to my brain. Please try again later.";
        }
    }
}
