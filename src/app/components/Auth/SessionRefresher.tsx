'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';

/**
 * Componente que verifica periódicamente si el token está por expirar
 * y fuerza un refresh de la sesión para obtener un nuevo access token
 */
export default function SessionRefresher() {
  const { data: session, update } = useSession();

  useEffect(() => {
    // Verificar cada 2 minutos si el token necesita renovarse
    const interval = setInterval(async () => {
      if (session?.backend_tokens?.expires_in) {
        const now = Date.now();
        const expiresAt = session.backend_tokens.expires_in;
        const timeUntilExpiry = expiresAt - now;
        const tenMinutes = 10 * 60 * 1000;

        // Si falta menos de 10 minutos para expirar, forzar actualización
        if (timeUntilExpiry < tenMinutes && timeUntilExpiry > 0) {
          console.log('🔄 Forzando actualización de sesión (expira en', Math.round(timeUntilExpiry / 1000 / 60), 'min)');
          await update();
        }
      }
    }, 2 * 60 * 1000); // Cada 2 minutos

    return () => clearInterval(interval);
  }, [session, update]);

  return null; // Este componente no renderiza nada
}
