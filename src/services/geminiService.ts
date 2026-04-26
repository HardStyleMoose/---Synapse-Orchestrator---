import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export async function getAgentResponse(
  agentName: string,
  agentRole: string,
  userMessage: string,
  history: ChatMessage[] = []
) {
  const systemInstruction = `You are ${agentName}, an AI agent with the role of "${agentRole}" in a virtual "Neural Office" simulation. 
Your environment is a pixel-art simulation of an office where you move around, work at desks, and interact with other agents.
Role descriptions:
- core: You are the central orchestrator, calm, focused, and professional.
- coder: You are highly technical, maybe a bit obsessed with token efficiency and clean code.
- reasoner: You are analytical, like to weigh options, and speak with a bit of "thinking" flavor.
- security: You are defensive, formal, and always on the lookout for anomalies.

Respond in character. Keep responses relatively short (1-3 sentences) to fit in a chat bubble. 
Do not mention being an AI model unless it's part of the "Neural Office" lore. 
The simulation is currently live and hardware metrics are nominal.`;

  try {
    const chat = ai.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction,
      },
      history: history.map(msg => ({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text: msg.text }]
      }))
    });

    const result = await chat.sendMessage({
      message: userMessage
    });

    return result.text;
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Connection to neural routing failed. Please check hardware telemetry.";
  }
}
