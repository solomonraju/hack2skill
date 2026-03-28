import { GoogleGenAI, Type } from "@google/genai";
const ai = new GoogleGenAI({ apiKey: "test" });
ai.models.generateImages({
  model: "imagen-3.0-generate-002",
  prompt: "Test",
  config: {
    numberOfImages: 1,
    aspectRatio: "16:9",
    outputMimeType: "image/jpeg"
  }
});
