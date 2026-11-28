import { generateText, Output } from "ai";
import { google } from "@ai-sdk/google";
import type { z } from "zod";

// Verified active 200-OK Gemini models on the configured API key
export const EXTRACTION_MODEL_CHAIN = [
  "gemini-3-flash-preview",
  "gemini-3.5-flash",
  "gemini-3.6-flash",
  "gemini-2.5-flash",
  "gemini-3.5-flash-lite",
] as const;

export const CHAT_MODEL = "gemini-3-flash-preview";

export async function generateStructuredWithFallback<SCHEMA extends z.ZodTypeAny>({
  schema,
  instructions,
  userContent,
}: {
  schema: SCHEMA;
  instructions: string;
  userContent: Array<
    | { type: "text"; text: string }
    | { type: "file"; mediaType: string; data: Buffer }
  >;
}): Promise<{ output: z.infer<SCHEMA>; modelUsed: string }> {
  const errors: string[] = [];

  for (const modelName of EXTRACTION_MODEL_CHAIN) {
    try {
      const { output } = await generateText({
        model: google(modelName),
        instructions,
        maxRetries: 0,
        output: Output.object({ schema }),
        messages: [
          {
            role: "user",
            content: userContent,
          },
        ],
      });
      return { output: output as z.infer<SCHEMA>, modelUsed: modelName };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${modelName}: ${msg}`);
      console.warn(`Gemini model ${modelName} failed, trying fallback:`, msg);
    }
  }

  throw new Error(`All Gemini extraction models failed (${errors.join(" | ")})`);
}
