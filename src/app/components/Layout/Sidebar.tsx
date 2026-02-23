'use client'; 

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, FileText, Users, FolderOpen, Upload, LayoutDashboard, LogOut } from 'lucide-react';
import { signOut } from 'next-auth/react'; // Importar signOut para cerrar sesión

// Definición de los elementos de navegación con íconos de Lucide
const navItems = [
  { name: 'Búsqueda Avanzada', href: '/gestion/busqueda-avanzada', icon: Search, section: 'ANÁLISIS' },
  { name: 'Listado de Registros', href: '/gestion/registros', icon: FileText, section: 'ANÁLISIS' },
];

const crudItems = [
  { name: 'Perfiles', href: '/gestion/perfiles', icon: Users, section: 'GESTIÓN DE DATOS' },
  { name: 'Proyectos', href: '/gestion/proyectos', icon: FolderOpen, section: 'GESTIÓN DE DATOS' },
  { name: 'Distribuciones', href: '/gestion/distribuciones', icon: LayoutDashboard, section: 'GESTIÓN DE DATOS' },
  { name: 'Importar Excel', href: '/gestion/importar', icon: Upload, section: 'GESTIÓN DE DATOS' },
];

const Sidebar: React.FC = () => {
  const pathname = usePathname();

  // Función para obtener el título de la página actual
  const getPageTitle = (path: string) => {
    const allItems = [...navItems, ...crudItems];
    const foundItem = allItems.find(item => item.href === path);
    if (foundItem) return foundItem.name;
    
    // Manejo de rutas dinámicas, como el detalle de perfil
    if (path.startsWith('/gestion/perfiles/')) return 'Detalle de Perfil';
    
    return 'Dashboard';
  }

  // Secciones definidas para renderizar
  const sections = [
    { title: 'ANÁLISIS Y CÁLCULOS', items: navItems.filter(item => item.section === 'ANÁLISIS') },
    { title: 'GESTIÓN DE DATOS', items: crudItems },
  ];

  const renderNavSection = (title: string, items: typeof navItems) => (
    <div className="space-y-1">
      <h3 className="text-xs font-semibold uppercase text-gray-400 mt-6 mb-2">{title}</h3>
      {items.map((item) => {
        // Marcamos como activo si la ruta coincide o si es una ruta hija (ej. detalle)
        const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
        
        return (
          <Link 
            key={item.name} 
            href={item.href}
            className={`
              group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition duration-150 ease-in-out
              ${isActive
                  ? 'bg-blue-600 text-white shadow-lg' 
                  : 'text-gray-200 hover:bg-blue-800 hover:text-white'
              }
            `}
          >
            <item.icon size={20} className="mr-3" />
            {item.name}
          </Link>
        );
      })}
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-gray-900 text-white w-64 fixed top-0 left-0 z-20">
      
      {/* Encabezado/Logo: API Laboral */}
      <div className="flex items-center justify-center h-16 border-b border-gray-700 bg-gradient-to-r from-gray-800 to-gray-900 px-4">
        <Link href="/" className="flex items-center space-x-3 group">
            {/* Logo Icon - Icono de código/API */}
            <div className="relative">
              <svg 
                xmlns="http://www.w3.org/2000/svg" 
                viewBox="0 0 24 24" 
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-9 h-9 text-blue-500 group-hover:text-blue-400 transition-colors"
              >
                {/* Símbolo de código < /> */}
                <polyline points="16 18 22 12 16 6"></polyline>
                <polyline points="8 6 2 12 8 18"></polyline>
              </svg>
              {/* Punto decorativo */}
              <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            </div>
            
            {/* Texto del Logo */}
            <div className="flex flex-col leading-none">
              <span className="text-2xl font-black tracking-tight bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent">
                API
              </span>
              <span className="text-xs font-bold tracking-widest text-gray-400 uppercase">
                Laboral
              </span>
            </div>
        </Link>
      </div>
      
      {/* Contenedor de la Navegación */}
      <nav className="flex-1 px-4 py-6 overflow-y-auto custom-scrollbar">
        {sections.map(section => renderNavSection(section.title, section.items))}
      </nav>
      
      {/* Footer de la Sidebar (Información de Usuario y Logout) */}
      <div className="p-4 border-t border-gray-700">
        <div className="flex items-center justify-between text-sm text-gray-400">
            <p className="font-semibold text-gray-200">Admin</p>
            <button 
                onClick={() => signOut({ callbackUrl: '/auth/login' })}
                className="flex items-center space-x-1 p-2 rounded hover:bg-red-700 transition text-red-400 hover:text-white"
                title="Cerrar Sesión"
            >
                <LogOut size={18} />
            </button>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;