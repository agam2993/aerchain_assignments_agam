import {
  streamText,
  UIMessage,
  convertToModelMessages,
  tool,
  createUIMessageStreamResponse,
  toUIMessageStream,
  isStepCount,
} from "ai";
import { google } from "@ai-sdk/google";
import { z } from "zod";
import { CHAT_MODEL } from "@/lib/gemini-runner";
import { getRfxForDataset } from "@/lib/vendor-presets";
import { RfxDocument } from "@/lib/types";

export const maxDuration = 60;

export async function POST(req: Request) {
  const defaultRfx = getRfxForDataset(
    process.env.NEXT_PUBLIC_DEFAULT_DATASET === "packaging" ? "packaging" : "ithw"
  );
  const {
    messages,
    rfx = defaultRfx,
  }: { messages: UIMessage[]; rfx?: RfxDocument } = await req.json();

  const skuSnapshot = rfx.lineItems
    .map(
      (i) =>
        `${i.id}: ${i.name} | ${i.subCategory} | ${i.standardUom} | Qty=${i.annualQty} | LastYr=₹${i.lastYearRateInr} | Target=₹${i.targetRateInr}`
    )
    .join("\n");

  const qSnapshot = rfx.questionnaire
    .map(
      (q) =>
        `${q.id} (Wt ${q.weight}${q.mandatoryKnockout ? ", MANDATORY KNOCKOUT" : ""}): ${q.question}`
    )
    .join("\n");

  const instructions = `You are the Aerchain RFx Co-pilot helping a senior procurement buyer draft, refine, and govern "${rfx.title}" (${rfx.id}) for ${rfx.buyerCompany}.

CURRENT RFX STATE:
- Category: ${rfx.category}
- Delivery Hubs: ${rfx.deliveryLocations.join(", ")}
- Payment Terms Target: ${rfx.paymentTermsTarget}
- Quality Pass Threshold: ${rfx.qualityPassThreshold}/100
- Scope: ${rfx.scopeSummary}

LINE ITEMS (${rfx.lineItems.length} SKUs):
${skuSnapshot}

QUALITY QUESTIONNAIRE (${rfx.questionnaire.length} questions):
${qSnapshot}

BEHAVIOR:
- Be crisp, procurement-native, and actionable.
- When the buyer asks to adjust payment terms, delivery hubs, quality pass threshold, SKU quantities/target prices, add a new SKU line item, or add a quality questionnaire requirement, ALWAYS call the corresponding tool so the live RFx document updates in the UI immediately.
- Explain clearly what changed and how it impacts the RFx baseline or vendor evaluation.`;

  const result = streamText({
    model: google(CHAT_MODEL),
    maxRetries: 2,
    instructions,
    messages: await convertToModelMessages(messages),
    stopWhen: isStepCount(5),
    tools: {
      update_rfx_terms: tool({
        description:
          "Update high-level RFx metadata such as payment terms target, quality pass threshold, scope summary, or add a commercial term.",
        inputSchema: z.object({
          paymentTermsTarget: z.string().optional(),
          qualityPassThreshold: z.number().min(40).max(100).optional(),
          scopeSummary: z.string().optional(),
          addCommercialTerm: z.string().optional(),
        }),
        execute: async (updates) => ({
          applied: true,
          updates,
          message: "RFx commercial terms updated in live specification.",
        }),
      }),
      update_sku_item: tool({
        description:
          "Update annual quantity or target rate (INR) for an existing SKU in the RFx line-item schedule.",
        inputSchema: z.object({
          skuId: z.string().describe("e.g., SKU-01"),
          annualQty: z.number().positive().optional(),
          targetRateInr: z.number().positive().optional(),
          reason: z.string(),
        }),
        execute: async ({ skuId, annualQty, targetRateInr, reason }) => {
          const found = rfx.lineItems.find((i) => i.id.toUpperCase() === skuId.toUpperCase());
          if (!found) {
            return { applied: false, error: `SKU ${skuId} not found.` };
          }
          return {
            applied: true,
            skuId: found.id,
            itemName: found.name,
            annualQty: annualQty ?? found.annualQty,
            targetRateInr: targetRateInr ?? found.targetRateInr,
            reason,
          };
        },
      }),
      add_sku_item: tool({
        description: "Add a brand-new SKU line item to the RFx specification.",
        inputSchema: z.object({
          name: z.string(),
          spec: z.string(),
          subCategory: z.string(),
          standardUom: z.string().default("per unit"),
          annualQty: z.number().positive(),
          lastYearRateInr: z.number().positive(),
          targetRateInr: z.number().positive(),
        }),
        execute: async (item) => ({
          applied: true,
          newItem: {
            id: `SKU-${rfx.lineItems.length + 1}`,
            lineNumber: rfx.lineItems.length + 1,
            weightKg: null,
            pcsPerPack: null,
            ...item,
          },
        }),
      }),
      add_questionnaire_item: tool({
        description: "Add a new quality, sustainability, or compliance question to the RFx questionnaire.",
        inputSchema: z.object({
          question: z.string(),
          requirement: z.string(),
          weight: z.number().min(1).max(25),
          mandatoryKnockout: z.boolean(),
        }),
        execute: async ({ question, requirement, weight, mandatoryKnockout }) => ({
          applied: true,
          newQuestion: {
            id: `Q${rfx.questionnaire.length + 1}`,
            question,
            requirement,
            weight,
            mandatoryKnockout,
          },
        }),
      }),
    },
  });

  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
