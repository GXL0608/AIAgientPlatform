import './globals.css';
import type { Metadata } from 'next';
import Sidebar from './components/Sidebar';
import Providers from './providers';
import { DialogProvider } from './components/Dialog';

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
    <html lang="zh-CN" suppressHydrationWarning>
      <body>
        <Providers>
          <DialogProvider>
            <div className="app-layout">
              <Sidebar />
              <main className="main-content">{children}</main>
            </div>
          </DialogProvider>
        </Providers>
      </body>
    </html>
  );
}
