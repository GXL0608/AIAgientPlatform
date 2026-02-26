'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient, authStore, settingsStore } from '../providers';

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

  const sendCode = async () => {
    if (!phone.trim() || countdown > 0) return;
    try { await apiClient.sendCode(phone); } catch {}
    setCountdown(60);
    const timer = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) { clearInterval(timer); return 0; }
        return c - 1;
      });
    }, 1000);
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
      setError(e.message || '操作失败');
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
        <div className="auth-logo">🎓</div>
        <h1 className="auth-title">AI 教育平台</h1>
        <p className="auth-subtitle">
          {mode === 'login' ? '登录你的账号' : '创建新账号'}
        </p>

        {/* 登录方式切换 */}
        <div className="auth-method-tabs">
          <button className={`auth-method-tab ${loginMethod === 'password' ? 'active' : ''}`}
            onClick={() => setLoginMethod('password')}>账号密码</button>
          <button className={`auth-method-tab ${loginMethod === 'phone' ? 'active' : ''}`}
            onClick={() => setLoginMethod('phone')}>短信验证码</button>
        </div>

        {error && <div style={{ color: '#EF4444', fontSize: 13, textAlign: 'center', marginBottom: 8 }}>{error}</div>}

        {loginMethod === 'password' ? (
          <>
            <div className="auth-field">
              <label className="auth-label">用户名</label>
              <input className="auth-input" type="text" placeholder="请输入用户名" value={username}
                onChange={(e) => setUsername(e.target.value)} maxLength={32} />
            </div>
            <div className="auth-field">
              <label className="auth-label">密码</label>
              <input className="auth-input" type="password" placeholder="请输入密码" value={password}
                onChange={(e) => setPassword(e.target.value)} maxLength={64} />
            </div>
          </>
        ) : (
          <>
            <div className="auth-field">
              <label className="auth-label">手机号</label>
              <input className="auth-input" type="tel" placeholder="请输入手机号" value={phone}
                onChange={(e) => setPhone(e.target.value)} maxLength={11} />
            </div>
            <div className="auth-field">
              <label className="auth-label">验证码</label>
              <div className="auth-code-row">
                <input className="auth-input" type="text" placeholder="测试码：123456" value={code}
                  onChange={(e) => setCode(e.target.value)} maxLength={6} />
                <button className="auth-code-btn" onClick={sendCode} disabled={!phone.trim() || countdown > 0}>
                  {countdown > 0 ? `${countdown}s` : '获取验证码'}
                </button>
              </div>
            </div>
          </>
        )}

        {mode === 'register' && (
          <div className="auth-field">
            <label className="auth-label">昵称</label>
            <input className="auth-input" type="text" placeholder="给自己取个名字" value={nickname}
              onChange={(e) => setNickname(e.target.value)} maxLength={20} />
          </div>
        )}

        <button className="auth-submit-btn" onClick={handleSubmit} disabled={!canSubmit}>
          {loading ? '请稍候...' : mode === 'login' ? '登录' : '注册'}
        </button>

        <div className="auth-switch">
          {mode === 'login' ? (
            <span>还没有账号？<button onClick={() => setMode('register')}>立即注册</button></span>
          ) : (
            <span>已有账号？<button onClick={() => setMode('login')}>去登录</button></span>
          )}
        </div>
      </div>
    </div>
  );
}
