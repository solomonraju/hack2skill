import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

async function test() {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash", // I will test if 2.5-flash exists
      contents: [{ parts: [{ text: "Hello" }] }],
    });
    console.log("Response:", response.text);
  } catch (e) {
    console.error("Error:", e);
  }
}

test();
