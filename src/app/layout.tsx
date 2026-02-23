// app/layout.tsx

import './globals.css';
import React from 'react';
import { ToasterProvider } from './components/ToasterProvider';
import NextAuthProvider from './providers/NextAuthProvider';
import SessionRefresher from './components/Auth/SessionRefresher';

export const metadata = {
  title: 'API Laboral',
  description: 'Software de Gestión Laboral Interna',
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>
        <NextAuthProvider>
          <SessionRefresher />
          {children}
        </NextAuthProvider>
        <ToasterProvider />
      </body>
    </html>
  );
}