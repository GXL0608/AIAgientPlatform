'use client';

import { useState, useEffect, useRef } from 'react';
import { apiClient } from '../providers';
import { useI18n } from '../i18n';
import { useDialog } from './Dialog';
import type { AgentPricing } from '@edu/types';

interface Props {
  pricing: AgentPricing;
  onClose: () => void;
  onSuccess: () => void;
}

// Real brand SVG icons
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

const ApplePayIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
    <rect width="24" height="24" rx="4" fill="#000"/>
    <path d="M15.2 6.4c.5-.6.8-1.5.7-2.4-.7 0-1.6.5-2.1 1.1-.5.5-.9 1.4-.8 2.3.8.1 1.6-.4 2.2-1zm.7 1.3c-1.2-.1-2.3.7-2.9.7-.6 0-1.5-.7-2.5-.6-1.3 0-2.5.7-3.1 1.9-1.4 2.3-.4 5.8.9 7.7.6.9 1.4 2 2.4 1.9 1-.1 1.3-.6 2.5-.6 1.1 0 1.4.6 2.5.6 1 0 1.7-.9 2.3-1.9.5-.7.8-1.1 1.1-1.9-2.8-1.1-3.3-5.2-.5-6.8-.7-.9-1.7-1.1-2.7-1z" fill="#fff"/>
  </svg>
);

const UnionPayIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
    <rect width="24" height="24" rx="4" fill="#E21836"/>
    <rect x="4" y="6" width="6" height="12" rx="1" fill="#00447C"/>
    <rect x="9" y="6" width="6" height="12" rx="1" fill="#E21836"/>
    <rect x="14" y="6" width="6" height="12" rx="1" fill="#007B84"/>
    <text x="12" y="14" textAnchor="middle" fill="#fff" fontSize="5" fontWeight="700">UP</text>
  </svg>
);

// Simulated QR code SVG — deterministic pattern
const QRCodeSvg = ({ color = '#000', size = 160 }: { color?: string; size?: number }) => {
  const grid = [
    [1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,1,0,0,1,0,1,1,0,1,0,0,0,0,0,1],
    [1,0,1,1,1,0,1,0,1,1,0,0,1,0,1,0,1,1,1,0,1],
    [1,0,1,1,1,0,1,0,0,1,1,0,0,0,1,0,1,1,1,0,1],
    [1,0,1,1,1,0,1,0,1,0,1,1,0,0,1,0,1,1,1,0,1],
    [1,0,0,0,0,0,1,0,1,1,0,0,1,0,1,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,0,1,0,1,0,1,0,1,1,1,1,1,1,1],
    [0,0,0,0,0,0,0,0,0,1,1,1,0,0,0,0,0,0,0,0,0],
    [1,0,1,0,1,1,1,1,0,0,1,0,1,1,0,1,1,0,1,0,1],
    [0,1,0,1,1,0,0,1,1,0,0,1,0,1,1,0,0,1,0,1,0],
    [1,1,0,0,1,0,1,0,1,1,1,0,1,0,1,1,0,0,1,1,1],
    [0,1,1,0,0,1,0,0,1,0,0,1,1,0,0,1,1,0,0,1,0],
    [1,0,1,1,0,1,1,1,0,1,1,0,1,1,0,1,0,1,1,0,1],
    [0,0,0,0,0,0,0,0,1,0,1,1,0,0,1,0,1,0,0,1,0],
    [1,1,1,1,1,1,1,0,0,1,1,0,1,0,1,1,0,1,1,0,1],
    [1,0,0,0,0,0,1,0,1,0,0,1,0,1,0,0,1,0,0,1,0],
    [1,0,1,1,1,0,1,0,1,1,0,0,1,1,1,0,1,1,0,0,1],
    [1,0,1,1,1,0,1,0,0,1,1,1,0,0,1,1,0,0,1,1,0],
    [1,0,1,1,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1],
    [1,0,0,0,0,0,1,0,0,1,0,1,1,1,0,1,0,1,0,1,0],
    [1,1,1,1,1,1,1,0,1,1,0,1,0,1,1,0,1,1,0,0,1],
  ];
  const cellSize = size / 21;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <rect width={size} height={size} fill="#fff" rx="8" />
      {grid.map((row, y) => row.map((cell, x) =>
        cell ? <rect key={`${x}-${y}`} x={x * cellSize} y={y * cellSize} width={cellSize} height={cellSize} fill={color} /> : null
      ))}
    </svg>
  );
};

const PAYMENT_METHODS = [
  { id: 'wechat', label: '微信支付', Icon: WechatIcon, color: '#07C160' },
  { id: 'alipay', label: '支付宝', Icon: AlipayIcon, color: '#1677FF' },
  { id: 'apple', label: 'Apple Pay', Icon: ApplePayIcon, color: '#000' },
  { id: 'unionpay', label: '银联支付', Icon: UnionPayIcon, color: '#E21836' },
];

const overlayStyle: React.CSSProperties = {
  position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)',
  display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
};
const modalStyle: React.CSSProperties = {
  background: 'var(--bg-card)', borderRadius: 20, width: '92%', maxWidth: 440,
  boxShadow: '0 24px 80px rgba(0,0,0,0.25)', overflow: 'hidden',
};
const inputStyle: React.CSSProperties = {
  width: '100%', padding: '12px 14px', borderRadius: 10, fontSize: 15,
  border: '1.5px solid var(--border-color)', background: 'var(--bg-main)',
  color: 'var(--text-primary)', outline: 'none', boxSizing: 'border-box',
  transition: 'border-color 0.2s',
};

type Step = 'select' | 'qrcode' | 'cardform' | 'processing' | 'success';

export default function PricingModal({ pricing, onClose, onSuccess }: Props) {
  const { t } = useI18n();
  const { alert } = useDialog();
  const [cycle, setCycle] = useState<'monthly' | 'quarterly' | 'yearly'>('quarterly');
  const [payMethod, setPayMethod] = useState('wechat');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<Step>('select');
  const [qrScanned, setQrScanned] = useState(false);
  const [countdown, setCountdown] = useState(300);
  // Card form state
  const [cardNumber, setCardNumber] = useState('');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const plans = [
    { key: 'monthly' as const, price: pricing.monthlyPrice, label: t('sub.monthly'), unit: t('sub.perMonth'), save: '' },
    { key: 'quarterly' as const, price: pricing.quarterlyPrice, label: t('sub.quarterly'), unit: t('sub.perQuarter'),
      save: pricing.monthlyPrice > 0 ? `${Math.round((1 - pricing.quarterlyPrice / (pricing.monthlyPrice * 3)) * 100)}%` : '' },
    { key: 'yearly' as const, price: pricing.yearlyPrice, label: t('sub.yearly'), unit: t('sub.perYear'),
      save: pricing.monthlyPrice > 0 ? `${Math.round((1 - pricing.yearlyPrice / (pricing.monthlyPrice * 12)) * 100)}%` : '' },
  ];

  const displayPrice = (cents: number) => (cents / 100).toFixed(2);
  const currentPlan = plans.find((p) => p.key === cycle)!;
  const currentPayment = PAYMENT_METHODS.find((m) => m.id === payMethod)!;

  useEffect(() => {
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const createOrderAndComplete = async () => {
    try {
      const amount = currentPlan.price;
      const order = await apiClient.createPaymentOrder({
        orderType: 'agent', referenceId: pricing.agentId,
        billingCycle: cycle, amount, originalAmount: amount, paymentMethod: payMethod,
      });
      await apiClient.completePayment(order.orderId);
      setStep('success');
      setTimeout(() => { onSuccess(); }, 1800);
    } catch (e: any) {
      setStep('select');
      await alert({ title: '支付失败', message: e.message || 'Payment failed' });
    } finally {
      setLoading(false);
    }
  };

  const handlePay = async () => {
    setLoading(true);
    if (payMethod === 'wechat' || payMethod === 'alipay') {
      // Show QR code step
      setStep('qrcode');
      setQrScanned(false);
      setCountdown(300);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setCountdown((c) => { if (c <= 1) { clearInterval(timerRef.current!); return 0; } return c - 1; });
      }, 1000);
      // Simulate scan after 4 seconds
      setTimeout(() => {
        setQrScanned(true);
        if (timerRef.current) clearInterval(timerRef.current);
        setTimeout(() => {
          setStep('processing');
          setTimeout(() => { createOrderAndComplete(); }, 1500);
        }, 1200);
      }, 4000);
    } else if (payMethod === 'unionpay') {
      // Show card form
      setStep('cardform');
      setLoading(false);
    } else {
      // Apple Pay — direct processing
      setStep('processing');
      setTimeout(() => { createOrderAndComplete(); }, 2000);
    }
  };

  const handleCardSubmit = () => {
    if (!cardNumber || cardNumber.replace(/\s/g, '').length < 16) return;
    if (!cardName.trim()) return;
    if (!cardExpiry || cardExpiry.length < 5) return;
    if (!cardCvv || cardCvv.length < 3) return;
    setLoading(true);
    setStep('processing');
    setTimeout(() => { createOrderAndComplete(); }, 2000);
  };

  const formatCardNumber = (v: string) => {
    const digits = v.replace(/\D/g, '').slice(0, 19);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };
  const formatExpiry = (v: string) => {
    const digits = v.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) return digits.slice(0, 2) + '/' + digits.slice(2);
    return digits;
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
    setStep('select');
    setLoading(false);
  };

  // --- QR Code step (WeChat / Alipay) ---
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
              border: `2px solid ${qrScanned ? '#10B981' : currentPayment.color}`,
              background: '#fff', position: 'relative', transition: 'border-color 0.3s',
            }}>
              <QRCodeSvg color={currentPayment.color} size={160} />
              {qrScanned && (
                <div style={{
                  position: 'absolute', inset: 0, background: 'rgba(255,255,255,0.85)',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                  borderRadius: 10,
                }}>
                  <div style={{
                    width: 48, height: 48, borderRadius: '50%', background: '#10B981',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    marginBottom: 8, color: '#fff', fontSize: 24,
                  }}>✓</div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#10B981' }}>扫码成功</div>
                </div>
              )}
            </div>
            {!qrScanned && (
              <>
                <div style={{ fontSize: 14, color: 'var(--text-secondary)', marginTop: 16 }}>
                  请使用{currentPayment.label}扫描二维码完成支付
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-tertiary)', marginTop: 8 }}>
                  二维码有效时间 {mins}:{secs.toString().padStart(2, '0')}
                </div>
              </>
            )}
            {qrScanned && (
              <div style={{ fontSize: 14, color: '#10B981', marginTop: 16, fontWeight: 500 }}>
                正在确认支付结果...
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // --- Card form step (UnionPay) ---
  if (step === 'cardform') {
    const cardValid = cardNumber.replace(/\s/g, '').length >= 16 && cardName.trim() && cardExpiry.length >= 5 && cardCvv.length >= 3;
    return (
      <div style={overlayStyle}>
        <div style={modalStyle} onClick={(e) => e.stopPropagation()}>
          <div style={{ padding: '20px 24px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
            <button onClick={handleBack} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--text-secondary)', padding: 4 }}>←</button>
            <UnionPayIcon />
            <span style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)' }}>银联支付</span>
            <span style={{ marginLeft: 'auto', fontSize: 20, fontWeight: 800, color: '#E21836' }}>¥{displayPrice(currentPlan.price)}</span>
          </div>
          <div style={{ padding: '20px 24px 28px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Card number */}
            <div>
              <label style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4, display: 'block', fontWeight: 500 }}>银行卡号</label>
              <div style={{ position: 'relative' }}>
                <input
                  style={{ ...inputStyle, paddingRight: 44, letterSpacing: 2, fontFamily: 'monospace' }}
                  placeholder="0000 0000 0000 0000 000"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  maxLength={23}
                  inputMode="numeric"
                />
                <span style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', display: 'flex' }}>
                  <svg width="28" height="18" viewBox="0 0 28 18" fill="none">
                    <rect width="28" height="18" rx="3" fill="#F3F4F6"/>
                    <rect x="0" y="4" width="28" height="3" fill="#374151"/>
                    <rect x="4" y="10" width="8" height="2" rx="1" fill="#D1D5DB"/>
                    <rect x="14" y="10" width="4" height="2" rx="1" fill="#D1D5DB"/>
                  </svg>
                </span>
              </div>
            </div>
            {/* Cardholder name */}
            <div>
              <label style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4, display: 'block', fontWeight: 500 }}>持卡人姓名</label>
              <input style={inputStyle} placeholder="请输入持卡人姓名" value={cardName} onChange={(e) => setCardName(e.target.value)} />
            </div>
            {/* Expiry + CVV row */}
            <div style={{ display: 'flex', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4, display: 'block', fontWeight: 500 }}>有效期</label>
                <input style={inputStyle} placeholder="MM/YY" value={cardExpiry} onChange={(e) => setCardExpiry(formatExpiry(e.target.value))} maxLength={5} inputMode="numeric" />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4, display: 'block', fontWeight: 500 }}>安全码 (CVV)</label>
                <input style={{ ...inputStyle, letterSpacing: 4 }} placeholder="•••" type="password" value={cardCvv} onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))} maxLength={4} inputMode="numeric" />
              </div>
            </div>
            {/* Security note */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-tertiary)' }}>
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 1a3 3 0 00-3 3v1.5H2.5A.5.5 0 002 6v4.5a.5.5 0 00.5.5h7a.5.5 0 00.5-.5V6a.5.5 0 00-.5-.5H9V4a3 3 0 00-3-3zM4.5 4a1.5 1.5 0 113 0v1.5h-3V4z" fill="#9CA3AF"/></svg>
              您的支付信息已加密保护，请放心填写
            </div>
            {/* Submit */}
            <button onClick={handleCardSubmit} disabled={!cardValid} style={{
              width: '100%', padding: '14px', borderRadius: 12, border: 'none',
              cursor: cardValid ? 'pointer' : 'default',
              background: cardValid ? 'linear-gradient(135deg, #E21836, #FF4D6A)' : 'var(--border-color)',
              color: '#fff', fontSize: 15, fontWeight: 700,
              transition: 'all 0.2s', opacity: cardValid ? 1 : 0.6,
              boxShadow: cardValid ? '0 4px 14px rgba(226,24,54,0.3)' : 'none',
            }}>
              确认支付 ¥{displayPrice(currentPlan.price)}
            </button>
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
              正在通过{currentPayment.label}支付...
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: currentPayment.color, marginBottom: 16 }}>
              ¥{displayPrice(currentPlan.price)}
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
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {PAYMENT_METHODS.map((m) => {
              const selected = payMethod === m.id;
              return (
                <button key={m.id} onClick={() => setPayMethod(m.id)} style={{
                  padding: '10px 12px', borderRadius: 10, cursor: 'pointer',
                  border: selected ? `2px solid ${m.color}` : '1.5px solid var(--border-color)',
                  background: selected ? `${m.color}0A` : 'var(--bg-main)',
                  display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.2s',
                }}>
                  <m.Icon />
                  <span style={{ fontSize: 13, fontWeight: selected ? 600 : 400, color: selected ? m.color : 'var(--text-primary)' }}>{m.label}</span>
                  {selected && (
                    <span style={{ marginLeft: 'auto', width: 16, height: 16, borderRadius: '50%', background: m.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ color: '#fff', fontSize: 10, lineHeight: 1 }}>✓</span>
                    </span>
                  )}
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
              {`${t('sub.payNow')} ¥${displayPrice(currentPlan.price)}`}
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
