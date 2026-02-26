'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense } from 'react';

function EmbedContent() {
  const params = useSearchParams();
  const url = params.get('url') || '';
  const name = params.get('name') || '智能体';

  if (!url) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-secondary)' }}>无效链接</div>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <div style={{ padding: '12px 24px', borderBottom: '1px solid var(--border-light)', background: 'var(--bg-card)', display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ fontSize: 16, fontWeight: 600 }}>{name}</span>
        <a href={url} target="_blank" rel="noreferrer" style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--primary)' }}>新窗口打开</a>
      </div>
      <iframe src={url} style={{ flex: 1, border: 'none', width: '100%' }} title={name} sandbox="allow-scripts allow-same-origin allow-forms allow-popups" />
    </div>
  );
}

export default function EmbedPage() {
  return (
    <Suspense fallback={<div style={{ padding: 40, textAlign: 'center' }}>加载中...</div>}>
      <EmbedContent />
    </Suspense>
  );
}
