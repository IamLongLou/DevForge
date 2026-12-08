import { describe, expect, it, vi } from 'vitest';
import { installAppUpdate } from '../ui/updateLifecycle';

describe('installAppUpdate', () => {
  it('downloads and installs before relaunching', async () => {
    const events: string[] = [];
    const downloadAndInstall = vi.fn(async () => { events.push('install'); });
    const restart = vi.fn(async () => { events.push('relaunch'); });

    await installAppUpdate(downloadAndInstall, restart);

    expect(events).toEqual(['install', 'relaunch']);
    expect(downloadAndInstall).toHaveBeenCalledOnce();
    expect(restart).toHaveBeenCalledOnce();
  });

  it('does not relaunch when download or installation fails', async () => {
    const downloadAndInstall = vi.fn().mockRejectedValue(new Error('download failed'));
    const restart = vi.fn(async () => undefined);

    await expect(installAppUpdate(downloadAndInstall, restart)).rejects.toThrow('download failed');
    expect(restart).not.toHaveBeenCalled();
  });
});