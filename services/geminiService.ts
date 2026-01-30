import { GoogleGenAI, Type } from "@google/genai";
import { Transaction } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const extractTransactionsFromImages = async (
  base64Images: string[]
): Promise<Transaction[]> => {
  const parts = base64Images.map((b64) => ({
    inlineData: {
      mimeType: "image/jpeg",
      data: b64,
    },
  }));

  const prompt = `
    Analyze these bank statement pages. Extract all transaction line items.
    
    Rules:
    1. Extract the Date, Description, and Amount for each transaction.
    2. Normalize the 'Amount' to a number. 
       - If it is a withdrawal/debit, make it negative. 
       - If it is a deposit/credit, make it positive.
       - Ignore running balances. Only extract the transaction amount.
    3. Format Date as YYYY-MM-DD.
    4. Clean up the description (remove extra whitespace, normalize text).
    5. Return a clean JSON array of objects.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [...parts, { text: prompt }],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            transactions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  date: { type: Type.STRING, description: "Date of transaction in YYYY-MM-DD" },
                  description: { type: Type.STRING, description: "Transaction details or payee" },
                  amount: { type: Type.NUMBER, description: "Transaction amount (negative for debit, positive for credit)" },
                },
                required: ["date", "description", "amount"],
              },
            },
          },
        },
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const data = JSON.parse(text);
    
    // Add IDs for React rendering
    return data.transactions.map((t: any, index: number) => ({
      ...t,
      id: `txn-${Date.now()}-${index}`,
    }));

  } catch (error) {
    console.error("Gemini Extraction Error:", error);
    throw new Error("Failed to extract data from the statement.");
  }
};
