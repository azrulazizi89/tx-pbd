import { GoogleGenAI, Type } from "@google/genai";
import { DSKPItem } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function parseStudentList(fileData: string, mimeType: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          { text: "Extract a list of student names from this file. Return as a JSON array of strings." },
          { inlineData: { data: fileData, mimeType } }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: { type: Type.STRING }
      }
    }
  });
  return JSON.parse(response.text || "[]");
}

export async function parseDSKP(fileData: string, mimeType: string) {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          { text: "Extract Standard Kandungan (SK) and Standard Pembelajaran (SP) from this DSKP document. Return as a JSON array of objects with 'sk' and 'sp' fields." },
          { inlineData: { data: fileData, mimeType } }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            sk: { type: Type.STRING },
            sp: { type: Type.STRING }
          },
          required: ["sk", "sp"]
        }
      }
    }
  });
  return JSON.parse(response.text || "[]");
}

export async function suggestDSKP(subjectName: string, activityDescription: string, availableDSKP: DSKPItem[]) {
  if (availableDSKP.length === 0) return { suggestedId: null };

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [
      {
        parts: [
          { 
            text: `As an expert in the Malaysian DSKP curriculum, analyze the following assessment activity for the subject "${subjectName}".
            
            Activity: "${activityDescription}"
            
            From the list of available Standard Kandungan (SK) and Standard Pembelajaran (SP) below, identify the single most relevant item that matches this activity.
            
            Available DSKP Items:
            ${JSON.stringify(availableDSKP.map(d => ({ id: d.id, sk: d.sk, sp: d.sp })))}
            
            Return the 'id' of the most relevant item. If no item is a good match, return null.
            Return the result as a JSON object with the key 'suggestedId'.` 
          }
        ]
      }
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggestedId: { 
            type: Type.INTEGER,
            description: "The ID of the most relevant DSKP item from the provided list."
          }
        },
        required: ["suggestedId"]
      }
    }
  });
  
  try {
    return JSON.parse(response.text || '{"suggestedId": null}');
  } catch (e) {
    console.error("Error parsing Gemini response:", e);
    return { suggestedId: null };
  }
}
