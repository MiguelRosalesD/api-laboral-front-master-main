'use client';

import { SessionProvider } from 'next-auth/react';
import React from 'react'; // Importar React para usar componentes funcionales

// Este componente envuelve el SessionProvider
export default function NextAuthProvider({ children, session }: { children: React.ReactNode; session?: any }) {
    return (
        <SessionProvider session={session}>
            {children}
        </SessionProvider>
    );
}