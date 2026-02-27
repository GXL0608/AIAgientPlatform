'use client';

import { useState, useCallback, createContext, useContext } from 'react';

interface DialogOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'confirm' | 'alert' | 'danger';
}

interface DialogContextType {
  confirm: (options: DialogOptions) => Promise<boolean>;
  alert: (options: DialogOptions) => Promise<void>;
}

const DialogContext = createContext<DialogContextType | null>(null);

export function useDialog() {
  const ctx = useContext(DialogContext);
  if (!ctx) throw new Error('useDialog must be used within DialogProvider');
  return ctx;
}

interface DialogState extends DialogOptions {
  resolve: (value: boolean) => void;
}

export function DialogProvider({ children }: { children: React.ReactNode }) {
  const [dialog, setDialog] = useState<DialogState | null>(null);

  const showDialog = useCallback((options: DialogOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setDialog({ ...options, resolve });
    });
  }, []);

  const handleClose = (result: boolean) => {
    dialog?.resolve(result);
    setDialog(null);
  };

  const confirm = useCallback((options: DialogOptions): Promise<boolean> => {
    return showDialog({ ...options, type: options.type || 'confirm' });
  }, [showDialog]);

  const alert = useCallback((options: DialogOptions): Promise<void> => {
    return showDialog({ ...options, type: 'alert' }).then(() => {});
  }, [showDialog]);

  const isAlert = dialog?.type === 'alert';
  const isDanger = dialog?.type === 'danger';

  return (
    <DialogContext.Provider value={{ confirm, alert }}>
      {children}
      {dialog && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000,
          animation: 'fadeIn 0.15s ease',
        }} onClick={() => handleClose(false)}>
          <div style={{
            background: 'var(--bg-card)', borderRadius: 16, padding: 0, width: '90%', maxWidth: 360,
            boxShadow: '0 20px 60px rgba(0,0,0,0.25)', overflow: 'hidden',
            animation: 'scaleIn 0.2s ease',
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '24px 24px 16px' }}>
              {dialog.title && (
                <div style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
                  {dialog.title}
                </div>
              )}
              <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {dialog.message}
              </div>
            </div>
            <div style={{
              display: 'flex', borderTop: '1px solid var(--border-color)',
            }}>
              {!isAlert && (
                <button onClick={() => handleClose(false)} style={{
                  flex: 1, padding: '14px', border: 'none', cursor: 'pointer',
                  background: 'transparent', fontSize: 15, color: 'var(--text-secondary)',
                  borderRight: '1px solid var(--border-color)', fontWeight: 500,
                }}>
                  {dialog.cancelText || '取消'}
                </button>
              )}
              <button onClick={() => handleClose(true)} style={{
                flex: 1, padding: '14px', border: 'none', cursor: 'pointer',
                background: 'transparent', fontSize: 15, fontWeight: 600,
                color: isDanger ? '#EF4444' : 'var(--primary)',
              }}>
                {dialog.confirmText || '确定'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DialogContext.Provider>
  );
}
