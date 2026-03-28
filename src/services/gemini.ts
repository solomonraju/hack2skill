import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface TriageResult {
  severity: "Low" | "Medium" | "High" | "Critical";
  condition: string;
  actions: string[];
  callEmergency: {
    required: boolean;
    reason: string;
  };
  timeWindow: string;
  explanation: string;
}

export async function triageInjury(input: string, imageData?: string): Promise<TriageResult> {
  const model = "gemini-2.0-flash";
  
  const systemInstruction = `You are an emergency medical triage assistant.
Your job is to analyze messy, unstructured input (text, voice transcription, or image description of injuries) and convert it into:
1. Immediate life-saving first aid steps
2. Severity level (Low / Medium / High / Critical)
3. Clear explanation of what might be happening
4. Whether emergency services must be called

RULES:
- Use simple, panic-friendly language
- No medical jargon unless explained
- Assume user is not a doctor
- Prioritize saving life over completeness
- If uncertain, err on the side of caution
- NEVER give harmful or risky advice`;

  const prompt = `INPUT:
Analyze this injury/symptom description: "${input}"
${imageData ? "Also consider the provided image." : ""}

Provide the triage result in JSON format.`;

  const response = await ai.models.generateContent({
    model,
    contents: imageData 
      ? [{ parts: [{ text: prompt }, { inlineData: { mimeType: "image/jpeg", data: imageData.split(',')[1] } }] }]
      : [{ parts: [{ text: prompt }] }],
    config: {
      systemInstruction,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          severity: { type: Type.STRING, enum: ["Low", "Medium", "High", "Critical"] },
          condition: { type: Type.STRING },
          actions: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Immediate Actions (step-by-step, simple language)"
          },
          callEmergency: {
            type: Type.OBJECT,
            properties: {
              required: { type: Type.BOOLEAN },
              reason: { type: Type.STRING }
            },
            required: ["required", "reason"]
          },
          timeWindow: { type: Type.STRING },
          explanation: { type: Type.STRING }
        },
        required: ["severity", "condition", "actions", "callEmergency", "timeWindow", "explanation"]
      }
    }
  });

  return JSON.parse(response.text || "{}") as TriageResult;
}

export async function generateInstructionImage(prompt: string): Promise<string | null> {
  try {
    const response = await ai.models.generateImages({
      model: "imagen-3.0-generate-002",
      prompt: `Hyper-realistic, 4K resolution, medical instructional illustration of: ${prompt}. 
      Clear, educational, professional medical style. 
      Focus on the correct first aid technique. 
      No gore, clean clinical environment or realistic emergency setting. 
      High detail, cinematic lighting.`,
      config: {
        numberOfImages: 1,
        aspectRatio: "16:9",
        outputMimeType: "image/jpeg"
      }
    });

    if (response.generatedImages && response.generatedImages.length > 0) {
      const base64Image = response.generatedImages[0].image.imageBytes;
      return `data:image/jpeg;base64,${base64Image}`;
    }
  } catch (error) {
    console.error("Image generation failed:", error);
  }
  return null;
}
