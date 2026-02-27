'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth, authStore, apiClient } from '../providers';
import { useI18n } from '../i18n';

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useAuth();
  const { t } = useI18n();
  const [collapsed, setCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [menuOpen]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('settings');
    apiClient.clearToken();
    authStore.getState().clearAuth();
    setMenuOpen(false);
    router.replace('/login');
  };

  if (pathname === '/login') return null;

  const isAdmin = user?.role === 'admin';

  return (
    <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">E</div>
          {!collapsed && <span>{t('sidebar.title')}</span>}
        </div>
        <button className="sidebar-collapse-btn" onClick={() => setCollapsed(!collapsed)} title={collapsed ? t('sidebar.expand') : t('sidebar.collapse')}>
          {collapsed ? '→' : '←'}
        </button>
      </div>

      <nav className="sidebar-nav">
        <Link href="/">
          <div className={`sidebar-item ${pathname === '/' ? 'active' : ''}`} title={t('sidebar.home')}>
            <span className="sidebar-item-icon">🏠</span>
            {!collapsed && <span>{t('sidebar.home')}</span>}
          </div>
        </Link>
        <Link href="/agents/mine">
          <div className={`sidebar-item ${pathname === '/agents/mine' ? 'active' : ''}`} title={t('sidebar.myAgents')}>
            <span className="sidebar-item-icon">⭐</span>
            {!collapsed && <span>{t('sidebar.myAgents')}</span>}
          </div>
        </Link>
        <Link href="/agents">
          <div className={`sidebar-item ${pathname === '/agents' ? 'active' : ''}`} title={t('sidebar.agentStore')}>
            <span className="sidebar-item-icon">🤖</span>
            {!collapsed && <span>{t('sidebar.agentStore')}</span>}
          </div>
        </Link>
        <Link href="/settings">
          <div className={`sidebar-item ${pathname.startsWith('/settings') ? 'active' : ''}`} title={t('sidebar.settings')}>
            <span className="sidebar-item-icon">⚙️</span>
            {!collapsed && <span>{t('sidebar.settings')}</span>}
          </div>
        </Link>
      </nav>

      <div className="sidebar-footer" ref={menuRef}>
        {menuOpen && (
          <div className="sidebar-menu">
            {isAdmin && (
              <div className="sidebar-menu-item" onClick={() => { setMenuOpen(false); router.push('/admin'); }}>
                <span>🛠️</span><span>{t('sidebar.agentAdmin')}</span>
              </div>
            )}
            {isAdmin && (
              <div className="sidebar-menu-item" onClick={() => { setMenuOpen(false); router.push('/admin/config'); }}>
                <span>⚙️</span><span>选项配置</span>
              </div>
            )}
            {isAdmin && (
              <div className="sidebar-menu-item" onClick={() => { setMenuOpen(false); router.push('/admin/bundles'); }}>
                <span>📦</span><span>组合包管理</span>
              </div>
            )}
            {isAdmin && (
              <div className="sidebar-menu-item" onClick={() => { setMenuOpen(false); router.push('/admin/platform'); }}>
                <span>🏢</span><span>平台设置</span>
              </div>
            )}
            {isAdmin && (
              <div className="sidebar-menu-item" onClick={() => { setMenuOpen(false); router.push('/admin/users'); }}>
                <span>👥</span><span>用户管理</span>
              </div>
            )}
            <div className="sidebar-menu-divider" />
            <div className="sidebar-menu-item sidebar-menu-item-danger" onClick={handleLogout}>
              <span>🚪</span><span>{t('common.logout')}</span>
            </div>
          </div>
        )}
        <div className="sidebar-user" onClick={() => setMenuOpen(!menuOpen)}>
          <div className="sidebar-avatar">{user?.nickname?.[0] || 'U'}</div>
          {!collapsed && (
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.nickname || t('common.user')}</div>
              <div className="sidebar-user-plan">{isAdmin ? t('common.admin') : t('common.freeUser')}</div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
