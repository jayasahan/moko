import { z } from "zod";

const requestId = z.string().uuid();
const boundedText = z.string().trim().min(1).max(8_000);
const language = z
  .string()
  .regex(/^[a-z]{2,3}(?:-[A-Z]{2})?$/)
  .max(16);

export const runtimeRequestSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("panel/open"), requestId }).strict(),
  z
    .object({
      kind: z.literal("chat/mock.start"),
      requestId,
      prompt: boundedText,
      language,
    })
    .strict(),
  z.object({ kind: z.literal("chat/cancel"), requestId }).strict(),
]);

export type RuntimeRequest = z.infer<typeof runtimeRequestSchema>;

export type PublicError = Readonly<{
  code: "invalid_request" | "cancelled" | "unavailable";
  message: string;
  action: string;
}>;

export function parseRuntimeRequest(input: unknown): RuntimeRequest | null {
  const result = runtimeRequestSchema.safeParse(input);
  return result.success ? result.data : null;
}
