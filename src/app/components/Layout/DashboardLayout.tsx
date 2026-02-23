'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import { Bell, ChevronDown } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import ReAuthModal from '../Auth/ReAuthModal';

interface DashboardLayoutProps {
	children: React.ReactNode;
}

// Función auxiliar para mapear la ruta a un título legible
const getPageTitleFromPath = (path: string): string => {
	if (path === '/') return 'Dashboard Principal';
	if (path.startsWith('/gestion/busqueda-avanzada')) return 'Búsqueda Avanzada';
	if (path.startsWith('/gestion/registros')) return 'Listado de Registros';
	if (path.startsWith('/gestion/perfiles')) {
		// Si es detalle (/gestion/perfiles/123), usamos el título del componente de Detalle
		if (path.split('/').length > 3) return 'Detalle de Perfil';
		return 'Gestión de Perfiles';
	}
	if (path.startsWith('/gestion/proyectos')) return 'Gestión de Proyectos';
	if (path.startsWith('/gestion/distribuciones')) return 'Gestión de Distribuciones';
	if (path.startsWith('/gestion/importar')) return 'Importación de Excel';
	
	return 'Dashboard';
};


const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
	const pathname = usePathname();
	const pageTitle = getPageTitleFromPath(pathname);
	const { data: session, status } = useSession();
	const [showReAuthModal, setShowReAuthModal] = useState(false);

	useEffect(() => {
		// Mostrar modal si la sesión es inválida pero no estamos en loading
		if (status === 'unauthenticated') {
			setShowReAuthModal(true);
		} else if (status === 'authenticated') {
			setShowReAuthModal(false);
		}
	}, [status]);

	const handleReAuthSuccess = () => {
		setShowReAuthModal(false);
		// La página se recargará automáticamente con la nueva sesión
		window.location.reload();
	};

	return (
		<div className="flex min-h-screen bg-gray-100">
			
			{/* 1. Sidebar Fija */}
			{/* La Sidebar es fija y tiene un ancho de 64 (256px) */}
			<Sidebar />

			{/* 2. Contenido Principal (ml-64 empuja el contenido para dejar espacio a la sidebar) */}
			<div className="flex-1 flex flex-col overflow-hidden ml-64"> 
				
				{/* 3. Header/Encabezado */}
				<header className="flex items-center justify-between h-16 bg-white border-b border-gray-200 shadow-sm px-6 sticky top-0 z-10">
					<h2 className="text-xl font-semibold text-gray-800">
						{pageTitle}
					</h2>
					
					{/* Opciones de Usuario y Notificaciones */}
					<div className="flex items-center space-x-6">
						<button className="text-gray-500 hover:text-blue-600 transition p-2 rounded-full hover:bg-gray-100">
							<Bell size={22} />
						</button>
						
						{/* Avatar y Dropdown de Usuario */}
						<div className="flex items-center cursor-pointer p-1 rounded-lg hover:bg-gray-100 transition">
							<div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold text-sm mr-2">
								AD
							</div>
							<span className="text-gray-700 text-sm hidden sm:inline">Admin</span>
							<ChevronDown size={16} className="text-gray-500 ml-1" />
						</div>
					</div>
				</header>

				{/* 4. Área de Contenido de la Página */}
				<main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-50 p-6">
					{children}
				</main>
			</div>

			{/* Modal de re-autenticación */}
			<ReAuthModal isOpen={showReAuthModal} onSuccess={handleReAuthSuccess} />
		</div>
	);
};

export default DashboardLayout;