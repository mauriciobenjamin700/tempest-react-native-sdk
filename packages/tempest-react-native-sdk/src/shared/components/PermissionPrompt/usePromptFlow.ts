import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { useLatestRef } from '../../hooks/useLatestRef';

import { normalizePermissionResponse } from '../../../services/permissions/normalize';
import type {
  NormalizedPermissionResult,
  PermissionDriver,
  PermissionKind,
  PermissionStatus,
} from '../../../services/permissions/types';

import type { PermissionPromptOutcome } from './types';

/** Where a prompt cycle is: hidden while `checking`, shown in the other visible phases. */
export type PromptPhase = 'idle' | 'checking' | 'ask' | 'requesting' | 'blocked';

/** Builds the default driver of a permission when the prompt got none. */
export type PermissionDriverLoader = (permission: PermissionKind) => PermissionDriver;

type Params = {
  permission: PermissionKind;
  loadDriver: PermissionDriverLoader;
  open: boolean;
  driver?: PermissionDriver;
  onResult?: (status: PermissionStatus, outcome: PermissionPromptOutcome) => void;
  onError?: (error: Error) => void;
  onClose: () => void;
};

function toError(error: unknown): Error {
  return error instanceof Error ? error : new Error(String(error));
}

/**
 * State machine of `PermissionPrompt`. Opening reads the status: granted ends
 * the cycle at once (`already`), `canAskAgain: false` shows the blocked
 * variant, anything else shows the soft ask. Only `allow` calls the system
 * dialog; `dismiss` ends the cycle with the current status and no system call.
 * While shown, returning to the foreground re-reads the status and ends the
 * cycle when it became granted (`settings`). Each cycle reports exactly once,
 * then calls `onClose`; callbacks and `driver` are read from the latest
 * render, so inline handlers do not restart the cycle.
 */
export function usePromptFlow({ permission, loadDriver, open, driver, onResult, onError, onClose }: Params) {
  const [phase, setPhase] = useState<PromptPhase>(open ? 'checking' : 'idle');
  const [wasOpen, setWasOpen] = useState(open);
  const status = useRef<PermissionStatus>('undetermined');
  const settled = useRef(true);
  const latest = useLatestRef({ permission, loadDriver, driver, onResult, onError, onClose });

  if (open !== wasOpen) {
    setWasOpen(open);
    setPhase(open ? 'checking' : 'idle');
  }

  const end = (report: () => void): void => {
    if (settled.current) return;
    settled.current = true;
    setPhase('idle');
    report();
    latest.current.onClose();
  };

  const finish = (next: PermissionStatus, outcome: PermissionPromptOutcome): void => {
    end(() => latest.current.onResult?.(next, outcome));
  };

  const fail = (error: unknown): void => {
    end(() => {
      const normalized = toError(error);
      if (latest.current.onError) latest.current.onError(normalized);
      else if (__DEV__) console.warn('[PermissionPrompt] Failed to check permission.', normalized);
    });
  };

  const currentDriver = (): PermissionDriver =>
    latest.current.driver ?? latest.current.loadDriver(latest.current.permission);

  const onRead = useEffectEvent((result: NormalizedPermissionResult, initial: boolean): void => {
    if (settled.current) return;
    status.current = result.status;
    if (result.status === 'granted') {
      finish('granted', initial ? 'already' : 'settings');
      return;
    }
    setPhase(result.canAskAgain ? 'ask' : 'blocked');
  });

  const onReadFailed = useEffectEvent((error: unknown): void => fail(error));

  const readStatus = useEffectEvent((initial: boolean): void => {
    Promise.resolve()
      .then(() => currentDriver().get())
      .then((raw) => onRead(normalizePermissionResponse(raw), initial), onReadFailed);
  });

  useEffect(() => {
    if (!open) settled.current = true;
  }, [open]);

  useEffect(() => {
    if (phase !== 'checking') return;
    settled.current = false;
    readStatus(true);
  }, [phase]);

  const listening = phase === 'ask' || phase === 'blocked';
  useEffect(() => {
    if (!listening) return;
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') readStatus(false);
    });
    return () => subscription.remove();
  }, [listening]);

  const allow = async (): Promise<void> => {
    setPhase('requesting');
    try {
      const result = normalizePermissionResponse(await currentDriver().request());
      finish(result.status, 'system');
    } catch (error) {
      fail(error);
    }
  };

  const dismiss = (): void => {
    finish(status.current, 'dismissed');
  };

  return { phase, allow, dismiss };
}
