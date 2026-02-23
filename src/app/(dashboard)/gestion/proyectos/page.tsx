'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { Search, Plus, Eye, FolderOpen, Loader2 } from 'lucide-react';
import { proyectosService } from '@/app/services/proyectos.service';
import { Proyecto } from '@/app/types/proyecto.types';
import { toast } from 'react-hot-toast';
import Pagination from '@/app/components/Common/Pagination';
import { CanCreate } from '@/app/components/Auth/CanDo';

const ITEMS_PER_PAGE = 20;

const ProyectosListPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [proyectos, setProyectos] = useState<Proyecto[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { data: session, status } = useSession();

  // Cargar proyectos cuando la sesión esté lista
  useEffect(() => {
    if (status === 'authenticated' && session?.backend_tokens?.access_token) {
      loadProyectos();
    } else if (status === 'unauthenticated') {
      setError('Debes iniciar sesión para ver los proyectos');
      setLoading(false);
    }
  }, [session, status]);

  const loadProyectos = async () => {
    if (!session?.backend_tokens?.access_token) return;

    try {
      setLoading(true);
      setError(null);
      const data = await proyectosService.getAll({ 
        token: session.backend_tokens.access_token 
      });
      setProyectos(data);
    } catch (err: any) {
      const errorMsg = err.message || 'Error al cargar los proyectos';
      setError(errorMsg);
      toast.error(errorMsg);
      console.error('Error cargando proyectos:', err);
    } finally {
      setLoading(false);
    }
  };
  
  // Filtrar proyectos por búsqueda
  const filteredProyectos = proyectos.filter(proyecto =>
    proyecto.nombre.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Resetear a página 1 cuando cambia la búsqueda
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // Calcular paginación
  const totalPages = Math.ceil(filteredProyectos.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedProyectos = filteredProyectos.slice(startIndex, endIndex);

  return (
    <div className="space-y-6">
      
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center">
          <FolderOpen className="w-8 h-8 mr-3 text-blue-600"/> Gestión de Proyectos
        </h1>
        <CanCreate>
          <Link
            href="/gestion/proyectos/nuevo"
            className="flex items-center bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg shadow-md hover:bg-blue-700 transition"
          >
            <Plus size={20} className="mr-2" />
            Crear Proyecto
          </Link>
        </CanCreate>
      </div>

      {/* Barra de búsqueda */}
      <div className="bg-white p-4 rounded-lg shadow-md flex items-center space-x-4">
        <Search size={20} className="text-gray-400" />
        <input
          type="text"
          placeholder="Buscar por Nombre..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="flex-1 border-0 focus:ring-0 text-gray-800 placeholder-gray-400"
        />
      </div>

      {/* Estado de carga */}
      {loading && (
        <div className="bg-white rounded-lg shadow-xl p-12 flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
          <p className="text-gray-600">Cargando proyectos...</p>
        </div>
      )}

      {/* Estado de error */}
      {error && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-600 font-semibold mb-2">Error al cargar los datos</p>
          <p className="text-red-500 text-sm mb-4">{error}</p>
          <button
            onClick={loadProyectos}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Tabla de Proyectos */}
      {!loading && !error && (
        <div className="bg-white rounded-lg shadow-xl overflow-hidden">
          <div className="overflow-auto" style={{ maxHeight: '600px' }}>
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nombre del Proyecto</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedProyectos.map((proyecto) => (
                <tr key={proyecto.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    #{proyecto.id}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {proyecto.nombre}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Link 
                      href={`/gestion/proyectos/${proyecto.id}`}
                      className="text-blue-600 hover:text-blue-900 transition flex items-center justify-end space-x-1"
                    >
                      <Eye size={16} />
                      <span>Ver Detalle</span>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredProyectos.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              {searchTerm 
                ? 'No se encontraron proyectos que coincidan con la búsqueda.'
                : 'No hay proyectos registrados.'
              }
            </div>
          )}
          </div>
          
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            itemsPerPage={ITEMS_PER_PAGE}
            totalItems={filteredProyectos.length}
          />
        </div>
      )}
      
    </div>
  );
};

export default ProyectosListPage;