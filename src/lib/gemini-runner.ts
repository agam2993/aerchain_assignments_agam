import { generateText, Output } from "ai";
import { google } from "@ai-sdk/google";
import type { z } from "zod";

export const EXTRACTION_MODEL_CHAIN = [
  "gemini-3-flash-preview",
  "gemini-2.5-flash",
  "gemini-2.5-pro",
  "gemini-2.5-flash-lite",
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
  let lastError: unknown;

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
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`Gemini model ${modelName} failed, trying fallback:`, msg);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All Gemini models failed during extraction.");
}
