import { defineHandler } from "nitro";
import { useRuntimeConfig } from "nitro/runtime-config";
import { createError, getRequestIP, readBody } from "nitro/h3";

const imagePattern = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const requestBuckets = new Map<string, { count: number; resetAt: number }>();
const reportSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    grade_low: { type: "integer", minimum: 1, maximum: 10 },
    grade_high: { type: "integer", minimum: 1, maximum: 10 },
    condition_score: { type: "integer", minimum: 0, maximum: 100 },
    summary: { type: "string" },
    categories: {
      type: "object",
      additionalProperties: false,
      properties: {
        corners: { $ref: "#/$defs/category" },
        edges: { $ref: "#/$defs/category" },
        surface: { $ref: "#/$defs/category" },
        centering: { $ref: "#/$defs/category" },
      },
      required: ["corners", "edges", "surface", "centering"],
    },
  },
  required: ["grade_low", "grade_high", "condition_score", "summary", "categories"],
  $defs: {
    category: {
      type: "object",
      additionalProperties: false,
      properties: {
        rating: { type: "string", enum: ["clean", "minor", "moderate", "heavy", "uncertain"] },
        observations: { type: "array", items: { type: "string" } },
      },
      required: ["rating", "observations"],
    },
  },
};

export default defineHandler(async (event) => {
  const { openaiApiKey } = useRuntimeConfig() as { openaiApiKey?: string };
  if (!openaiApiKey) {
    throw createError({ statusCode: 503, statusMessage: "Card photo analysis is not configured yet. Ask the app owner to add the OpenAI API key in the server environment." });
  }

  const now = Date.now();
  for (const [ip, bucket] of requestBuckets) if (bucket.resetAt <= now) requestBuckets.delete(ip);
  const ip = getRequestIP(event, { xForwardedFor: true }) || "unknown";
  const bucket = requestBuckets.get(ip);
  if (bucket && bucket.count >= 5) {
    throw createError({ statusCode: 429, statusMessage: "Too many card analyses from this connection. Please try again in 15 minutes." });
  }
  requestBuckets.set(ip, bucket ? { ...bucket, count: bucket.count + 1 } : { count: 1, resetAt: now + 15 * 60 * 1000 });

  const body = await readBody<{ frontImage?: unknown; backImage?: unknown }>(event);
  const frontImage = body?.frontImage;
  const backImage = body?.backImage;
  if (typeof frontImage !== "string" || typeof backImage !== "string" || frontImage.length > 7_000_000 || backImage.length > 7_000_000 || !imagePattern.test(frontImage) || !imagePattern.test(backImage)) {
    throw createError({ statusCode: 400, statusMessage: "Upload a front and back image in JPEG, PNG, or WebP format." });
  }

  const prompt = "Inspect these two images of the same Pokémon trading card. Image 1 is the front and image 2 is the back. Provide a cautious visual condition estimate, not authentication or an official grade. Examine corners, edges (especially white spots/whitening), surface, and centering. Only report flaws actually visible; do not infer hidden or unphotographed defects. If glare, blur, sleeve, crop, or image quality prevents assessment, mark that category uncertain and say why. Centering is approximate from visible borders. Use a realistic range rather than claiming certainty; a single significant flaw should lower the range. Return concise, plain-language observations. The condition score is a rough 0-100 summary, not a market value.";

  let apiResponse: Response;
  try {
    apiResponse = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${openaiApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        input: [{ role: "user", content: [{ type: "input_text", text: prompt }, { type: "input_image", image_url: frontImage, detail: "high" }, { type: "input_image", image_url: backImage, detail: "high" }] }],
        text: { format: { type: "json_schema", name: "pokemon_card_condition", strict: true, schema: reportSchema } },
      }),
    });
  } catch {
    throw createError({ statusCode: 502, statusMessage: "Could not reach the image analysis service. Try again shortly." });
  }

  if (!apiResponse.ok) {
    throw createError({ statusCode: 502, statusMessage: "The image analysis service could not complete this inspection. Check its API setup and try again." });
  }

  const response = await apiResponse.json() as { output?: { content?: { type?: string; text?: string }[] }[] };
  const output = response.output?.flatMap((item) => item.content ?? []).find((item) => item.type === "output_text")?.text;
  if (!output) throw createError({ statusCode: 502, statusMessage: "The analysis service returned no grading report. Please try again." });

  try {
    const report = JSON.parse(output) as Record<string, unknown>;
    return report;
  } catch {
    throw createError({ statusCode: 502, statusMessage: "The analysis service returned an unreadable report. Please try again." });
  }
});
