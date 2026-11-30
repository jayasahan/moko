import { defineConfig } from "wxt";

export default defineConfig({
  modules: ["@wxt-dev/module-react"],
  manifest: {
    name: "moko?",
    description: "A private-by-design multilingual AI reading companion.",
    version: "0.1.0",
    minimum_chrome_version: "116",
    permissions: ["sidePanel", "storage"],
    action: {
      default_title: "Open moko?",
    },
    icons: {
      16: "icon-16.png",
      32: "icon-32.png",
      48: "icon-48.png",
      128: "icon-128.png",
    },
    content_security_policy: {
      extension_pages:
        "default-src 'self'; connect-src 'none'; img-src 'self' data:; style-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'",
    },
  },
});
