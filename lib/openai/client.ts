"use server";

import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function callGPT4o(
  systemPrompt: string,
  userPrompt: string
): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) throw new Error("Empty response from GPT-4o");
    return content.trim();
  } catch (err) {
    if (err instanceof OpenAI.APIError) {
      if (err.status === 429) throw new Error("rate_limit");
      if (err.status === 400) throw new Error("invalid_request");
      throw new Error(`openai_error_${err.status}`);
    }
    throw err;
  }
}
