import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { OpError } from '../model/ops';
import type { AppData } from '../model/types';
import { loadData, saveData } from './storage';

export interface DialogButton<T> {
  label: string;
  value: T;
  kind?: 'primary' | 'danger' | 'plain';
}
export interface DialogRequest<T> {
  title: string;
  message?: ReactNode;
  buttons: DialogButton<T>[];
}
interface OpenDialog extends DialogRequest<unknown> {
  resolve: (v: unknown) => void;
}

interface Store {
  data: AppData;
  /** Apply a change; returns false (and shows the reason) if it was refused. */
  update: (fn: (d: AppData) => AppData) => boolean;
  /** Replace everything (import / sample / reset). */
  replaceAll: (d: AppData) => void;
  saveError: string | null;
  loadWarning: string | null;
  dismissLoadWarning: () => void;
  toast: (msg: string) => void;
  ask: <T>(req: DialogRequest<T>) => Promise<T | null>;
  confirm: (title: string, message: ReactNode, confirmLabel: string, danger?: boolean) => Promise<boolean>;
}

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(loadData);
  const [data, setData] = useState<AppData>(initial.data);
  const [loadWarning, setLoadWarning] = useState<string | null>(initial.warning);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const dataRef = useRef(data);
  const firstRun = useRef(true);

  // Persist every change. Skip the very first render so a failed load is not overwritten
  // with an empty dinner before the user does anything.
  useEffect(() => {
    dataRef.current = data;
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setSaveError(saveData(data));
  }, [data]);

  const toastTimer = useRef<number | undefined>(undefined);
  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToastMsg(null), 4000);
  }, []);

  const update = useCallback(
    (fn: (d: AppData) => AppData) => {
      try {
        const next = fn(dataRef.current);
        dataRef.current = next;
        setData(next);
        return true;
      } catch (e) {
        if (e instanceof OpError) {
          toast(e.message);
          return false;
        }
        throw e;
      }
    },
    [toast],
  );

  const replaceAll = useCallback((d: AppData) => {
    dataRef.current = d;
    setData(d);
  }, []);

  const ask = useCallback(
    <T,>(req: DialogRequest<T>) =>
      new Promise<T | null>((resolve) => setDialog({ ...req, resolve: resolve as (v: unknown) => void })),
    [],
  );

  const confirm = useCallback(
    async (title: string, message: ReactNode, confirmLabel: string, danger = false) =>
      (await ask({
        title,
        message,
        buttons: [
          { label: 'Cancel', value: false, kind: 'plain' },
          { label: confirmLabel, value: true, kind: danger ? 'danger' : 'primary' },
        ],
      })) === true,
    [ask],
  );

  const close = (v: unknown) => {
    dialog?.resolve(v);
    setDialog(null);
  };

  return (
    <Ctx.Provider
      value={{
        data,
        update,
        replaceAll,
        saveError,
        loadWarning,
        dismissLoadWarning: () => setLoadWarning(null),
        toast,
        ask,
        confirm,
      }}
    >
      {children}
      {toastMsg && (
        <div className="toast" role="status" aria-live="polite" onClick={() => setToastMsg(null)}>
          {toastMsg}
        </div>
      )}
      {dialog && (
        <div className="dialog-backdrop" onClick={() => close(null)}>
          <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" onClick={(e) => e.stopPropagation()}>
            <h2 id="dlg-title">{dialog.title}</h2>
            {dialog.message && <div className="dialog-msg">{dialog.message}</div>}
            <div className="dialog-buttons">
              {dialog.buttons.map((b) => (
                <button key={b.label} className={`btn ${b.kind ?? 'plain'}`} onClick={() => close(b.value)}>
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
