'use client';

import { useState, useEffect, useRef } from 'react';
import { apiClient, usePlatform } from '../providers';
import { useI18n } from '../i18n';
import { useDialog } from './Dialog';
import type { AgentPricing } from '@edu/types';

interface Props {
  pricing: AgentPricing;
  onClose: () => void;
  onSuccess: () => void;
}

// Brand SVG icons
const WechatIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
    <path d="M8.5 11a1 1 0 100-2 1 1 0 000 2zm-3 0a1 1 0 100-2 1 1 0 000 2z" fill="#07C160"/>
    <path d="M9.04 2C4.58 2 1 5.02 1 8.7c0 2.1 1.1 3.98 2.82 5.2l-.72 2.16a.5.5 0 00.7.58l2.6-1.3c.84.26 1.73.4 2.64.4.32 0 .63-.02.94-.05A6.47 6.47 0 009 13.5C9 10.46 11.69 8 15 8c.34 0 .67.03 1 .07C15.36 4.58 12.5 2 9.04 2z" fill="#07C160"/>
    <path d="M18.5 14.5a.75.75 0 100-1.5.75.75 0 000 1.5zm-3 0a.75.75 0 100-1.5.75.75 0 000 1.5z" fill="#07C160"/>
    <path d="M15 9c-3.04 0-5.5 2.13-5.5 4.75 0 1.5.78 2.84 2 3.72l-.5 1.53a.5.5 0 00.68.6l2.02-1c.6.17 1.24.27 1.9.27h.4c2.76-.12 5-2.2 5-4.87C21 11.13 18.31 9 15 9z" fill="#07C160"/>
  </svg>
);

const AlipayIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
    <rect width="24" height="24" rx="4" fill="#1677FF"/>
    <path d="M18.5 15.2c-1.5-.6-3.2-1.3-4.2-1.8.6-1 1-2.2 1.2-3.4h-3V8.5h3.5V7.8h-3.5V5.5h-1.5v2.3H7.5v.7h3.5V10h-3v.7h5.3c-.2.9-.5 1.7-1 2.4-1-.4-2.2-.7-3.3-.7-1.8 0-3 .8-3 2.1 0 1.3 1.2 2.2 3 2.2 1.6 0 3-.7 4-1.8 1.3.6 3.2 1.4 4.8 2l.7-1.7zM9 15.8c-1.2 0-1.8-.5-1.8-1.2 0-.7.7-1.2 1.8-1.2.9 0 1.8.2 2.6.6-.8.9-1.7 1.5-2.6 1.8z" fill="#fff"/>
  </svg>
);

const PAYMENT_METHODS = [
  { id: 'wechat', label: '微信支付', Icon: WechatIcon, color: '#07C160' },
  { id: 'alipay', label: '支付宝', Icon: AlipayIcon, color: '#1677FF' },
];

const overlayStyle: React.CSSProperties = {
  position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
};
const modalStyle: React.CSSProperties = {
  background: 'var(--bg-card)', borderRadius: 20, width: '92%', maxWidth: 440,
  boxShadow: '0 24px 80px rgba(0,0,0,0.25)', overflow: 'hidden',
};

type Step = 'select' | 'qrcode' | 'processing' | 'success' | 'error';

/** 使用 Google Chart API 生成二维码图片 URL */
function qrImageUrl(text: string, size = 200): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(text)}`;
}

export default function PricingModal({ pricing, onClose, onSuccess }: Props) {
  const { t } = useI18n();
  const { alert } = useDialog();
  const { platform } = usePlatform();
  const [cycle, setCycle] = useState<'monthly' | 'quarterly' | 'yearly'>('quarterly');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<Step>('select');
  const [payUrl, setPayUrl] = useState('');
  const [orderId, setOrderId] = useState('');
  const [countdown, setCountdown] = useState(300);
  const [errorMsg, setErrorMsg] = useState('');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 根据平台配置过滤可用的支付方式
  const availablePayMethods = PAYMENT_METHODS.filter(
    (m) => !platform.paymentMethods?.length || platform.paymentMethods.includes(m.id),
  );
  const [payMethod, setPayMethod] = useState(availablePayMethods[0]?.id || 'wechat');

  const plans = [
    { key: 'monthly' as const, price: pricing.monthlyPrice, label: t('sub.monthly'), unit: t('sub.perMonth'), save: '' },
    { key: 'quarterly' as const, price: pricing.quarterlyPrice, label: t('sub.quarterly'), unit: t('sub.perQuarter'),
      save: pricing.monthlyPrice > 0 ? `${Math.round((1 - pricing.quarterlyPrice / (pricing.monthlyPrice * 3)) * 100)}%` : '' },
    { key: 'yearly' as const, price: pricing.yearlyPrice, label: t('sub.yearly'), unit: t('sub.perYear'),
      save: pricing.monthlyPrice > 0 ? `${Math.round((1 - pricing.yearlyPrice / (pricing.monthlyPrice * 12)) * 100)}%` : '' },
  ];

  const displayPrice = (cents: number) => (cents / 100).toFixed(2);
  const currentPlan = plans.find((p) => p.key === cycle)!;
  const currentPayment = availablePayMethods.find((m) => m.id === payMethod) || PAYMENT_METHODS[0];

  // 清理定时器
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, []);

  // 轮询支付状态
  const startPolling = (oid: string) => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = setInterval(async () => {
      try {
        const result = await apiClient.queryPaymentStatus(oid);
        if (result.status === 'paid') {
          if (pollRef.current) clearInterval(pollRef.current);
          if (timerRef.current) clearInterval(timerRef.current);
          setStep('success');
          setTimeout(() => { onSuccess(); }, 1800);
        } else if (result.status === 'failed') {
          if (pollRef.current) clearInterval(pollRef.current);
          if (timerRef.current) clearInterval(timerRef.current);
          setErrorMsg('支付超时或失败，请重试');
          setStep('error');
        }
      } catch {}
    }, 3000);
  };

  const handlePay = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const amount = currentPlan.price;
      const order = await apiClient.createPaymentOrder({
        orderType: 'agent', referenceId: pricing.agentId,
        billingCycle: cycle, amount, originalAmount: amount, paymentMethod: payMethod,
      });
      setOrderId(order.orderId);
      if (order.payUrl) {
        setPayUrl(order.payUrl);
        setStep('qrcode');
        setCountdown(300);
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
          setCountdown((c) => {
            if (c <= 1) {
              if (timerRef.current) clearInterval(timerRef.current);
              if (pollRef.current) clearInterval(pollRef.current);
              setErrorMsg('二维码已过期，请重新发起支付');
              setStep('error');
              return 0;
            }
            return c - 1;
          });
        }, 1000);
        startPolling(order.orderId);
      } else {
        setErrorMsg('未获取到支付链接，请稍后重试');
        setStep('error');
      }
    } catch (e: any) {
      setErrorMsg(e.message || '创建订单失败');
      setStep('error');
    } finally {
      setLoading(false);
    }
  };

  const handleTrial = async () => {
    setLoading(true);
    try {
      await apiClient.startTrial(pricing.agentId);
      setStep('success');
      setTimeout(() => { onSuccess(); }, 1800);
    } catch (e: any) {
      await alert({ title: '试用失败', message: e.message || 'Trial failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (pollRef.current) clearInterval(pollRef.current);
    setStep('select');
    setLoading(false);
    setPayUrl('');
    setOrderId('');
    setErrorMsg('');
  };

  // --- QR Code step ---
  if (step === 'qrcode') {
    const mins = Math.floor(countdown / 60);
    const secs = countdown % 60;
    return (
      <div style={overlayStyle}>
        <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
          <div style={{ padding: '20px 24px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={handleBack} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--text-secondary)', padding: 4 }}>←</button>
            <currentPayment.Icon />
            <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>{currentPayment.label}</span>
          </div>
          <div style={{ textAlign: 'center', padding: '20px 24px 32px' }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: currentPayment.color, marginBottom: 16 }}>
              ¥{displayPrice(currentPlan.price)}
            </div>
            <div style={{
              display: 'inline-block', padding: 12, borderRadius: 12,
              border: `2px solid ${currentPayment.color}`, background: '#fff',
            }}>
              <img src={qrImageUrl(payUrl, 180)} alt="支付二维码" width={180} height={180} style={{ display: 'block', borderRadius: 4 }} />
            </div>
            <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 16 }}>
              请使用{currentPayment.label}扫描二维码完成支付
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 8 }}>
              二维码有效时间 {mins}:{secs.toString().padStart(2, '0')}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- Processing step ---
  if (step === 'processing') {
    return (
      <div style={overlayStyle}>
        <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
          <div style={{ textAlign: 'center', padding: '48px 24px' }}>
            <div style={{ marginBottom: 20 }}><currentPayment.Icon /></div>
            <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 8 }}>
              正在确认支付结果...
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 6 }}>
              {[0, 1, 2].map((i) => (
                <div key={i} style={{
                  width: 8, height: 8, borderRadius: '50%', background: currentPayment.color,
                  animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`, opacity: 0.4,
                }} />
              ))}
            </div>
            <style>{`@keyframes pulse { 0%,100% { opacity:0.3; transform:scale(0.8); } 50% { opacity:1; transform:scale(1.2); } }`}</style>
          </div>
        </div>
      </div>
    );
  }

  // --- Success step ---
  if (step === 'success') {
    return (
      <div style={overlayStyle} onClick={onClose}>
        <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
          <div style={{ textAlign: 'center', padding: '48px 24px' }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: 'linear-gradient(135deg, #10B981, #34D399)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px', color: '#fff', fontSize: 28,
            }}>✓</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>{t('sub.paySuccess')}</div>
            <div style={{ fontSize: 14, color: 'var(--text-tertiary)', marginBottom: 4 }}>{pricing.agentName}</div>
            <div style={{ fontSize: 13, color: 'var(--text-tertiary)' }}>
              {currentPayment.label} · ¥{displayPrice(currentPlan.price)}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- Error step ---
  if (step === 'error') {
    return (
      <div style={overlayStyle}>
        <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
          <div style={{ textAlign: 'center', padding: '48px 24px' }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: 'linear-gradient(135deg, #EF4444, #F87171)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px', color: '#fff', fontSize: 28,
            }}>×</div>
            <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>支付失败</div>
            <div style={{ fontSize: 14, color: 'var(--text-tertiary)', marginBottom: 20 }}>{errorMsg}</div>
            <button onClick={handleBack} style={{
              padding: '12px 32px', borderRadius: 10, border: 'none', cursor: 'pointer',
              background: 'var(--primary)', color: '#fff', fontSize: 14, fontWeight: 600,
            }}>重新支付</button>
          </div>
        </div>
      </div>
    );
  }

  // --- Select step ---
  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div style={{ padding: '24px 24px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
              {t('sub.subscribeTo')} {pricing.agentName}
            </div>
            <div style={{ fontSize: 13, color: 'var(--text-tertiary)' }}>{t('sub.selectPlan')}</div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: 'var(--text-tertiary)', padding: 4, lineHeight: 1 }}>×</button>
        </div>

        {/* Plan cards */}
        <div style={{ padding: '16px 24px', display: 'flex', gap: 10 }}>
          {plans.map((p) => {
            const selected = cycle === p.key;
            return (
              <button key={p.key} onClick={() => setCycle(p.key)} style={{
                flex: 1, padding: '16px 10px', borderRadius: 12, cursor: 'pointer', position: 'relative',
                border: selected ? '2px solid var(--primary)' : '1.5px solid var(--border-color)',
                background: selected ? 'linear-gradient(135deg, rgba(99,102,241,0.08), rgba(99,102,241,0.03))' : 'var(--bg-main)',
                transition: 'all 0.2s', textAlign: 'center',
              }}>
                {p.save && (
                  <div style={{
                    position: 'absolute', top: -8, right: -4, background: 'linear-gradient(135deg, #F59E0B, #F97316)',
                    color: '#fff', fontSize: 10, fontWeight: 700, padding: '2px 6px', borderRadius: 8,
                  }}>-{p.save}</div>
                )}
                <div style={{ fontSize: 12, color: selected ? 'var(--primary)' : 'var(--text-tertiary)', marginBottom: 6, fontWeight: 500 }}>{p.label}</div>
                <div style={{ fontSize: 24, fontWeight: 800, color: selected ? 'var(--primary)' : 'var(--text-primary)', lineHeight: 1.2 }}>
                  <span style={{ fontSize: 14, fontWeight: 500 }}>¥</span>{displayPrice(p.price)}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginTop: 4 }}>{p.unit}</div>
              </button>
            );
          })}
        </div>

        {/* Payment methods */}
        <div style={{ padding: '0 24px 8px' }}>
          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 8, fontWeight: 500 }}>{t('sub.payMethod')}</div>
          <div style={{ display: 'flex', gap: 10 }}>
            {availablePayMethods.map((m) => {
              const selected = payMethod === m.id;
              return (
                <button key={m.id} onClick={() => setPayMethod(m.id)} style={{
                  flex: 1, padding: '12px', borderRadius: 10, cursor: 'pointer',
                  border: selected ? `2px solid ${m.color}` : '1.5px solid var(--border-color)',
                  background: selected ? `${m.color}0A` : 'var(--bg-main)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.2s',
                }}>
                  <m.Icon />
                  <span style={{ fontSize: 14, fontWeight: selected ? 600 : 400, color: selected ? m.color : 'var(--text-primary)' }}>{m.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Actions */}
        <div style={{ padding: '12px 24px 24px' }}>
          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button onClick={handlePay} disabled={loading} style={{
              width: '100%', padding: '14px', borderRadius: 12, border: 'none', cursor: loading ? 'default' : 'pointer',
              background: 'linear-gradient(135deg, var(--primary), #818CF8)', color: '#fff',
              fontSize: 15, fontWeight: 700, opacity: loading ? 0.7 : 1, transition: 'opacity 0.2s',
              boxShadow: '0 4px 14px rgba(99,102,241,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}>
              <currentPayment.Icon />
              {loading ? '正在创建订单...' : `${t('sub.payNow')} ¥${displayPrice(currentPlan.price)}`}
            </button>
            {pricing.trialDays > 0 && (
              <button onClick={handleTrial} disabled={loading} style={{
                width: '100%', padding: '11px', borderRadius: 10, cursor: loading ? 'default' : 'pointer',
                border: '1.5px solid var(--border-color)', background: 'transparent',
                color: 'var(--text-secondary)', fontSize: 13, fontWeight: 500,
              }}>
                {t('sub.startTrial')} ({t('sub.trialDays', { days: pricing.trialDays })})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
