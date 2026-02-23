import React from 'react';
import LoginForm from './LoginForm';

const LoginPage: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="max-w-md w-full space-y-8 bg-white p-10 rounded-xl shadow-2xl">
        
        {/* Encabezado */}
        <div className="text-center">
          <h1 className="text-3xl font-extrabold text-gray-900">
            Acceso a Contabilidad
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Software de Gestión Interna
          </p>
        </div>

        {/* Formulario (Ahora es un Client Component importado) */}
        <LoginForm /> 

        {/* Footer Opcional */}
        <div className="text-center text-xs text-gray-400 pt-4 border-t mt-4">
          <p>&copy; {new Date().getFullYear()} Gestión Contable. Todos los derechos reservados.</p>
        </div>

      </div>
    </div>
  );
};

export default LoginPage;