import './globals.css';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AI教育平台',
  description: '你的全学段 AI 老师，覆盖小学到留学考试',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
