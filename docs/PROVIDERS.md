# Provider compatibility

v0.1.0 implements only `MockProvider`. It makes no network request and accepts no credential. This is functional test infrastructure, not evidence of live compatibility.

Planned adapters—OpenAI, Gemini, Anthropic, OpenRouter, and configurable OpenAI-compatible endpoints—must be verified separately from current first-party documentation. OpenAI, Gemini, and Anthropic guidance raises material browser-secret concerns; user-controlled gateways are the default architecture candidate. OpenRouter's OAuth/PKCE option requires a separate review. Vertex AI authentication is not interchangeable with a Gemini API key. No Vortex AI integration will be advertised without a verified first-party API.
