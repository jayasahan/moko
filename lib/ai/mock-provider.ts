import type {
  AiProvider,
  AiRequest,
  AiStreamEvent,
  ModelDescriptor,
} from "./types";

const responses: Record<string, string> = {
  en: "Here is a plain-language explanation. The selected idea describes how context changes meaning. In a real provider session, moko? will clearly show what information is about to leave your browser before anything is sent.",
  si: "මෙන්න සරල පැහැදිලි කිරීමක්. තෝරාගත් අදහසේ අර්ථය සන්දර්භය අනුව වෙනස් විය හැක. සැබෑ AI සේවාවක් භාවිත කරන විට, යැවීමට පෙර බ්‍රව්සරයෙන් පිටතට යන දත්ත moko? පැහැදිලිව පෙන්වයි.",
  ta: "இதோ எளிய விளக்கம். தேர்ந்தெடுத்த கருத்தின் பொருள் அதன் சூழலைப் பொறுத்து மாறலாம். உண்மையான AI சேவையைப் பயன்படுத்தும்போது, உலாவியிலிருந்து வெளியேறும் தகவலை அனுப்பும் முன் moko? தெளிவாகக் காட்டும்.",
};

const wait = async (
  milliseconds: number,
  signal: AbortSignal,
): Promise<void> => {
  await new Promise<void>((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Generation stopped", "AbortError"));
      return;
    }
    const onAbort = () => {
      globalThis.clearTimeout(timer);
      reject(new DOMException("Generation stopped", "AbortError"));
    };
    const timer = globalThis.setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, milliseconds);
    signal.addEventListener("abort", onAbort, { once: true });
  });
};

export class MockProvider implements AiProvider {
  readonly id = "mock";
  readonly label = "Demo mode";

  listModels(): Promise<readonly ModelDescriptor[]> {
    return Promise.resolve([{ id: "moko-demo-v1", label: "moko? demo" }]);
  }

  async *stream(
    request: AiRequest,
    signal: AbortSignal,
  ): AsyncIterable<AiStreamEvent> {
    yield { type: "start", requestId: request.requestId };
    const response = responses[request.language] ?? responses.en ?? "";
    const words = response.split(" ");
    for (const [index, word] of words.entries()) {
      await wait(28, signal);
      yield { type: "delta", text: `${index === 0 ? "" : " "}${word}` };
    }
    yield { type: "complete" };
  }
}
