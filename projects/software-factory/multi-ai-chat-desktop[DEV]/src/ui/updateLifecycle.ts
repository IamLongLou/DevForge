export async function installAppUpdate(
  downloadAndInstall: () => Promise<void>,
  restartApp: () => Promise<void>,
): Promise<void> {
  await downloadAndInstall();
  await restartApp();
}