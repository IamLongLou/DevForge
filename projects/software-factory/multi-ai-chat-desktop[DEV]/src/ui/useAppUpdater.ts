import { useCallback, useEffect, useRef, useState } from 'react';
import { host, type AppUpdaterEvent, type AppUpdaterUpdate } from '../host';
import { installAppUpdate } from './updateLifecycle';

export type AppUpdateStatus = 'idle' | 'checking' | 'available' | 'installing' | 'up-to-date' | 'check-error' | 'install-error';

export interface AppUpdateProgress {
  downloaded: number;
  total?: number;
}

export function useAppUpdater(enabled: boolean) {
  const [update, setUpdate] = useState<AppUpdaterUpdate | null>(null);
  const [status, setStatus] = useState<AppUpdateStatus>('idle');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [progress, setProgress] = useState<AppUpdateProgress>();
  const updateRef = useRef<AppUpdaterUpdate | null>(null);
  const generationRef = useRef(0);
  const checkingRef = useRef(false);
  const installingRef = useRef(false);
  const mountedRef = useRef(false);

  const closeCurrentUpdate = useCallback(async () => {
    const current = updateRef.current;
    updateRef.current = null;
    setUpdate(null);
    if (current) await host.updater.close(current).catch(() => undefined);
  }, []);

  const checkForUpdates = useCallback(async (showNoUpdate: boolean) => {
    if (!enabled) {
      if (showNoUpdate) {
        setStatus('check-error');
        setDialogOpen(true);
      }
      return;
    }
    if (checkingRef.current) return;

    checkingRef.current = true;
    const generation = ++generationRef.current;
    setStatus('checking');
    setProgress(undefined);
    await closeCurrentUpdate();

    try {
      const candidate = await host.updater.check();
      if (generation !== generationRef.current) {
        if (candidate) await host.updater.close(candidate).catch(() => undefined);
        return;
      }

      updateRef.current = candidate;
      setUpdate(candidate);
      if (candidate) {
        setStatus('available');
        setDialogOpen(true);
      } else {
        setStatus('up-to-date');
        setDialogOpen(showNoUpdate);
      }
    } catch {
      if (generation === generationRef.current) {
        setStatus('check-error');
        setDialogOpen(showNoUpdate);
      }
    } finally {
      if (generation === generationRef.current) checkingRef.current = false;
    }
  }, [closeCurrentUpdate, enabled]);

  const openDialog = useCallback(() => {
    if (updateRef.current) {
      setDialogOpen(true);
      return;
    }
    void checkForUpdates(true);
  }, [checkForUpdates]);

  const dismiss = useCallback(() => {
    if (installingRef.current) return;
    generationRef.current += 1;
    checkingRef.current = false;
    setDialogOpen(false);
    setStatus('idle');
    setProgress(undefined);
    void closeCurrentUpdate();
  }, [closeCurrentUpdate]);

  const install = useCallback(async () => {
    const current = updateRef.current;
    if (!current || installingRef.current) return;

    installingRef.current = true;
    setStatus('installing');
    setProgress({ downloaded: 0 });
    try {
      await installAppUpdate(
        () => host.updater.downloadAndInstall(current, (event: AppUpdaterEvent) => {
          if (!mountedRef.current) return;
          if (event.event === 'Started') {
            setProgress({ downloaded: 0, total: event.data.contentLength });
          } else if (event.event === 'Progress') {
            setProgress((currentProgress) => ({
              downloaded: (currentProgress?.downloaded ?? 0) + event.data.chunkLength,
              total: currentProgress?.total,
            }));
          } else {
            setProgress((currentProgress) => ({
              downloaded: currentProgress?.total ?? currentProgress?.downloaded ?? 0,
              total: currentProgress?.total,
            }));
          }
        }),
        () => host.updater.relaunch(),
      );
    } catch {
      if (mountedRef.current) setStatus('install-error');
    } finally {
      installingRef.current = false;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    void checkForUpdates(false);
    return () => {
      generationRef.current += 1;
      checkingRef.current = false;
      const current = updateRef.current;
      updateRef.current = null;
      if (current) void host.updater.close(current).catch(() => undefined);
    };
  }, [checkForUpdates, enabled]);

  return { update, status, dialogOpen, progress, openDialog, dismiss, install };
}