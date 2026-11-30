export type ModelDescriptor = Readonly<{
  id: string;
  label: string;
  contextWindow?: number;
}>;

export type AiRequest = Readonly<{
  requestId: string;
  prompt: string;
  language: string;
}>;

export type AiStreamEvent =
  | Readonly<{ type: "start"; requestId: string }>
  | Readonly<{ type: "delta"; text: string }>
  | Readonly<{ type: "complete" }>;

export interface AiProvider {
  readonly id: string;
  readonly label: string;
  listModels(signal: AbortSignal): Promise<readonly ModelDescriptor[]>;
  stream(request: AiRequest, signal: AbortSignal): AsyncIterable<AiStreamEvent>;
}
