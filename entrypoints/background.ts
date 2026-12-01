export default defineBackground(() => {
  const configurePanel = async (): Promise<void> => {
    await browser.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
    await browser.storage.local.setAccessLevel({
      accessLevel: "TRUSTED_CONTEXTS",
    });
    await browser.storage.session.setAccessLevel({
      accessLevel: "TRUSTED_CONTEXTS",
    });
  };

  browser.runtime.onInstalled.addListener(() => {
    void configurePanel();
  });

  browser.runtime.onStartup.addListener(() => {
    void configurePanel();
  });

  void configurePanel();
});
