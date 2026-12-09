import {
  generateText,
  Output,
  streamText,
  createUIMessageStream,
  createUIMessageStreamResponse,
  toUIMessageStream,
  isStepCount,
  type ModelMessage,
  type ToolSet,
  type UIMessage,
  type InferUIMessageChunk,
} from "ai";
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

// Separate primary ordering so Co-pilot chats don't exhaust Stage 2 extraction quota
export const CHAT_MODEL_CHAIN = [
  "gemini-2.5-flash",
  "gemini-3.5-flash",
  "gemini-3.6-flash",
  "gemini-3.5-flash-lite",
  "gemini-3-flash-preview",
] as const;

export const CHAT_MODEL = CHAT_MODEL_CHAIN[0];

export function createChatStreamWithFallback<TOOLS extends ToolSet>({
  instructions,
  messages,
  tools,
  maxSteps,
}: {
  instructions: string;
  messages: ModelMessage[];
  tools: TOOLS;
  maxSteps: number;
}): Response {
  const stream = createUIMessageStream<UIMessage>({
    execute: async ({ writer }) => {
      const errors: string[] = [];

      for (const modelName of CHAT_MODEL_CHAIN) {
        let emittedContent = false;
        const bufferedMeta: Array<InferUIMessageChunk<UIMessage>> = [];

        try {
          const result = streamText({
            model: google(modelName),
            maxRetries: 0,
            instructions,
            messages,
            stopWhen: isStepCount(maxSteps),
            tools,
          });

          const uiStream = toUIMessageStream({ stream: result.stream });
          const reader = uiStream.getReader();
          let hitModelError = false;

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;

            if (value.type === "error") {
              const errMsg = value.errorText || `Model ${modelName} stream error`;
              if (!emittedContent) {
                errors.push(`${modelName}: ${errMsg}`);
                console.warn(`Chat model ${modelName} failed before output, trying fallback:`, errMsg);
                hitModelError = true;
                await reader.cancel().catch(() => {});
                break;
              }
              writer.write(value);
              continue;
            }

            if (!emittedContent && (value.type === "start" || value.type === "start-step")) {
              bufferedMeta.push(value);
              continue;
            }

            if (!emittedContent) {
              for (const meta of bufferedMeta) {
                writer.write(meta);
              }
              emittedContent = true;
            }

            writer.write(value);
          }

          if (!hitModelError && emittedContent) {
            return;
          }
          if (!hitModelError && !emittedContent) {
            errors.push(`${modelName}: Empty stream returned`);
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          errors.push(`${modelName}: ${msg}`);
          console.warn(`Chat model ${modelName} threw, trying fallback:`, msg);
          if (emittedContent) {
            throw err;
          }
        }
      }

      throw new Error(
        `Gemini chat quota/availability exhausted across fallback models. Details: ${errors.join(" | ")}`
      );
    },
    onError: (err) =>
      err instanceof Error
        ? err.message
        : "Gemini Co-pilot hit a temporary API limit. Please retry in a moment.",
  });

  return createUIMessageStreamResponse({ stream });
}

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
