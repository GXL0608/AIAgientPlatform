'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient, authStore, settingsStore, usePlatform } from '../providers';
import { useI18n } from '../i18n';

type AuthMode = 'login' | 'register';
type LoginMethod = 'phone' | 'password';

export default function LoginPage() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [loginMethod, setLoginMethod] = useState<LoginMethod>('password');
  // phone login
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  // password login
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  // common
  const [nickname, setNickname] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const { platform } = usePlatform();
  const { t } = useI18n();

  // 根据平台配置的 loginMethods 决定可用的登录方式
  const allowPassword = platform.loginMethods?.includes('password') ?? true;
  const allowPhone = platform.loginMethods?.includes('phone') ?? true;
  const availableMethods = [
    ...(allowPassword ? ['password' as LoginMethod] : []),
    ...(allowPhone ? ['phone' as LoginMethod] : []),
  ];

  // 如果当前选中的方式不在可用列表中，自动切换到第一个可用方式
  useEffect(() => {
    if (availableMethods.length > 0 && !availableMethods.includes(loginMethod)) {
      setLoginMethod(availableMethods[0]);
    }
  }, [platform.loginMethods]);

  const sendCode = async () => {
    if (!phone.trim() || countdown > 0) return;
    try {
      await apiClient.sendCode(phone);
      setCountdown(60);
      const timer = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) { clearInterval(timer); return 0; }
          return c - 1;
        });
      }, 1000);
    } catch {
      setError(t('login.sendFailed'));
    }
  };

  const handleSuccess = (result: any) => {
    localStorage.setItem('token', result.token);
    localStorage.setItem('user', JSON.stringify(result.user));
    if (result.settings) localStorage.setItem('settings', JSON.stringify(result.settings));
    apiClient.setToken(result.token);
    authStore.getState().setAuth(result.token, result.user);
    if (result.settings) settingsStore.getState().setSettings(result.settings);
    router.push('/');
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    try {
      let result;
      if (loginMethod === 'phone') {
        if (!phone.trim() || !code.trim()) return;
        result = mode === 'login'
          ? await apiClient.loginByPhone(phone, code)
          : await apiClient.register(phone, code, nickname || undefined);
      } else {
        if (!username.trim() || !password.trim()) return;
        result = mode === 'login'
          ? await apiClient.loginByPassword(username, password)
          : await apiClient.registerByPassword(username, password, nickname || undefined);
      }
      handleSuccess(result);
    } catch (e: any) {
      setError(e.message || t('login.failed'));
    } finally {
      setLoading(false);
    }
  };

  const canSubmit = loginMethod === 'phone'
    ? phone.trim() && code.trim() && !loading
    : username.trim() && password.trim() && !loading;

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">{platform.logo || '🎓'}</div>
        <h1 className="auth-title">{platform.name || 'AI 教育平台'}</h1>
        <p className="auth-subtitle">
          {mode === 'login' ? t('login.loginTitle') : t('login.registerTitle')}
        </p>

        {/* 登录方式切换 — 仅在有多种可用方式时显示 */}
        {availableMethods.length > 1 && (
          <div className="auth-method-tabs">
            {allowPassword && (
              <button className={`auth-method-tab ${loginMethod === 'password' ? 'active' : ''}`}
                onClick={() => setLoginMethod('password')}>{t('login.password')}</button>
            )}
            {allowPhone && (
              <button className={`auth-method-tab ${loginMethod === 'phone' ? 'active' : ''}`}
                onClick={() => setLoginMethod('phone')}>{t('login.phone')}</button>
            )}
          </div>
        )}

        {error && <div style={{ color: '#EF4444', fontSize: 13, textAlign: 'center', marginBottom: 8 }}>{error}</div>}

        {loginMethod === 'password' && allowPassword ? (
          <>
            <div className="auth-field">
              <label className="auth-label">{t('login.username')}</label>
              <input className="auth-input" type="text" placeholder={t('login.usernamePlaceholder')} value={username}
                onChange={(e) => setUsername(e.target.value)} maxLength={32} />
            </div>
            <div className="auth-field">
              <label className="auth-label">{t('login.passwordLabel')}</label>
              <input className="auth-input" type="password" placeholder={t('login.passwordPlaceholder')} value={password}
                onChange={(e) => setPassword(e.target.value)} maxLength={64} />
            </div>
          </>
        ) : (
          <>
            <div className="auth-field">
              <label className="auth-label">{t('login.phone')}</label>
              <input className="auth-input" type="tel" placeholder={t('login.phonePlaceholder')} value={phone}
                onChange={(e) => setPhone(e.target.value)} maxLength={11} />
            </div>
            <div className="auth-field">
              <label className="auth-label">{t('login.code')}</label>
              <div className="auth-code-row">
                <input className="auth-input" type="text" placeholder={t('login.codePlaceholder')} value={code}
                  onChange={(e) => setCode(e.target.value)} maxLength={6} />
                <button className="auth-code-btn" onClick={sendCode} disabled={!phone.trim() || countdown > 0}>
                  {countdown > 0 ? `${countdown}s` : t('login.getCode')}
                </button>
              </div>
            </div>
          </>
        )}

        {mode === 'register' && (
          <div className="auth-field">
            <label className="auth-label">{t('login.nickname')}</label>
            <input className="auth-input" type="text" placeholder={t('login.nicknamePlaceholder')} value={nickname}
              onChange={(e) => setNickname(e.target.value)} maxLength={20} />
          </div>
        )}

        <button className="auth-submit-btn" onClick={handleSubmit} disabled={!canSubmit}>
          {loading ? t('login.loading') : mode === 'login' ? t('login.submit') : t('login.register')}
        </button>

        <div className="auth-switch">
          {mode === 'login' ? (
            <span>{t('login.noAccount')}<button onClick={() => setMode('register')}>{t('login.goRegister')}</button></span>
          ) : (
            <span>{t('login.hasAccount')}<button onClick={() => setMode('login')}>{t('login.goLogin')}</button></span>
          )}
        </div>
      </div>
    </div>
  );
}
