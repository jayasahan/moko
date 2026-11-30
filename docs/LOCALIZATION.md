# Localization

The architecture separates interface language from AI response language. v0.1.0 keeps its interface in English and demonstrates response switching among English (`en`), Sinhala (`si`), and Tamil (`ta`) with native-script labels and system font fallbacks.

Text is NFC-normalized only at untrusted boundaries; original user/page content must remain available. Future acceptance tests cover combining marks, mixed scripts, long language names, and an RTL language. Changing the quick chat language affects subsequent responses and should offer regeneration later; it must not silently rewrite the saved onboarding preference.
