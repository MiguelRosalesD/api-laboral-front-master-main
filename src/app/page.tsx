'use client';

import { useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

export default function HomePage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') return; // Esperar a que se cargue la sesión

    if (status === 'unauthenticated') {
      // Si no hay sesión, redirigir a login
      router.push('/auth/login');
    } else if (status === 'authenticated') {
      // Si hay sesión, redirigir a búsqueda avanzada
      router.push('/gestion/busqueda-avanzada');
    }
  }, [status, router]);

  // Mostrar spinner mientras se determina la redirección
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="text-center">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
        <p className="text-gray-600">Redirigiendo...</p>
      </div>
    </div>
  );
}
