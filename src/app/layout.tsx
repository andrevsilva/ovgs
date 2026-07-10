import type { Metadata, Viewport } from 'next';
import '@/styles/globals.scss';
import { AppDataProvider } from '@/context/AppDataContext';
import { Sidebar } from '@/components/Sidebar';

export const metadata: Metadata = {
  title: 'OVGS - Gestao de Ordens de Venda',
  description: 'Sistema de Gestao de Ordens de Venda - protótipo de front-end',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <AppDataProvider>
          <div className="layout">
            <Sidebar />
            <main className="main">{children}</main>
          </div>
        </AppDataProvider>
      </body>
    </html>
  );
}
