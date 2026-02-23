// app/auth/login/LoginForm.tsx
'use client'; 

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react'; 
import toast from 'react-hot-toast';

const LoginForm: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // 1. Intentar iniciar sesión usando el Credentials Provider
      // Se asume que el Credentials Provider está configurado en NextAuth 
      // para llamar a tu API de NestJS.
      const result = await signIn('credentials', {
        redirect: false, // Evita la redirección automática de NextAuth
        email,
        password,
      });

      if (result?.error) {
        // 2. Error en la autenticación
        console.error('Login error:', result.error);
        toast.error('Credenciales incorrectas o error de servidor.');
      } else if (result?.ok) {
        // 3. Login exitoso
        toast.success('¡Inicio de sesión exitoso!');
        // Redirigir al dashboard (ruta principal)
        router.push('/'); 
      }
    } catch (error) {
      console.error('Error de red/petición:', error);
      toast.error('Error de red o conexión al servidor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-gray-700">
          Usuario (Email)
        </label>
        <div className="mt-1">
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 transition duration-150"
            placeholder="ejemplo@empresa.com"
            disabled={loading}
          />
        </div>
      </div>

      <div>
        <label htmlFor="password" className="block text-sm font-medium text-gray-700">
          Contraseña
        </label>
        <div className="mt-1">
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 transition duration-150"
            placeholder="Introduce tu contraseña"
            disabled={loading}
          />
        </div>
      </div>

      <button
        type="submit"
        className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-200 disabled:bg-blue-400"
        disabled={loading}
      >
        {loading ? 'Cargando...' : 'Iniciar Sesión'}
      </button>
    </form>
  );
};

export default LoginForm;