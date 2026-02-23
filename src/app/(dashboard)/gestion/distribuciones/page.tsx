'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Search, Plus, Edit, Trash2, Loader2, LayoutDashboard } from 'lucide-react';
import { distribucionesService } from '@/app/services/distribuciones.service';
import { Distribucion } from '@/app/types/distribucion.types';
import toast from 'react-hot-toast';
import Pagination from '@/app/components/Common/Pagination';
import { CanCreate, CanEdit, CanDelete } from '@/app/components/Auth/CanDo';

const ITEMS_PER_PAGE = 20;

const DistribucionesListPage: React.FC = () => {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  const [distribuciones, setDistribuciones] = useState<Distribucion[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await distribucionesService.getAll({ token: (session as any)?.backend_tokens?.access_token });
        setDistribuciones(data);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Error al cargar distribuciones';
        setError(errorMessage);
        toast.error(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    if (status === 'authenticated' && (session as any)?.backend_tokens?.access_token) {
      loadData();
    } else if (status === 'unauthenticated') {
      setError('Debes iniciar sesión para ver las distribuciones');
      setLoading(false);
    }
  }, [session, status]);
  
  const loadDistribuciones = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await distribucionesService.getAll({ token: (session as any)?.backend_tokens?.access_token });
      setDistribuciones(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar distribuciones';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };
  
  const filteredDistribuciones = distribuciones.filter(dist => {
    const searchLower = searchTerm.toLowerCase();
    return (
      dist.perfil?.nombre?.toLowerCase().includes(searchLower) ||
      dist.perfil?.dni?.toLowerCase().includes(searchLower) ||
      dist.proyecto?.nombre?.toLowerCase().includes(searchLower)
    );
  });

  // Resetear a página 1 cuando cambia la búsqueda
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  // Calcular paginación
  const totalPages = Math.ceil(filteredDistribuciones.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedDistribuciones = filteredDistribuciones.slice(startIndex, endIndex);

  const handleEdit = (id: number) => {
    router.push(`/gestion/distribuciones/${id}`);
  };
  
  const handleDelete = async (id: number) => {
    if (!confirm('¿Estás seguro de eliminar esta distribución?')) return;
    
    try {
      await distribucionesService.delete(id, { token: (session as any)?.backend_tokens?.access_token });
      toast.success('Distribución eliminada correctamente');
      loadDistribuciones();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al eliminar distribución';
      toast.error(errorMessage);
    }
  };
  
  const handleCreate = () => {
    router.push('/gestion/distribuciones/nuevo');
  };
  
  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case 'nuevo': return 'bg-green-100 text-green-800 border-green-300';
      case 'antiguo': return 'bg-gray-100 text-gray-800 border-gray-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };
  
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('es-ES');
  };

  return (
    <div className="space-y-6 p-4 md:p-8">
      <h1 className="text-3xl font-bold text-gray-900 flex items-center">
        <LayoutDashboard className="w-8 h-8 mr-3 text-blue-600" />
        Gestión de Distribuciones
      </h1>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
          <div className="flex-1 w-full md:w-auto md:max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Buscar por perfil o proyecto..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
          <CanCreate>
            <button
              onClick={handleCreate}
              className="flex items-center justify-center py-2 px-4 rounded-md text-white bg-blue-600 hover:bg-blue-700 transition duration-150 shadow-lg font-medium"
            >
              <Plus size={20} className="mr-2" />
              Nueva Distribución
            </button>
          </CanCreate>
        </div>
      </div>

      {/* Estado de carga */}
      {loading && (
        <div className="bg-white rounded-lg shadow-xl p-12 flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
          <p className="text-gray-600">Cargando distribuciones...</p>
        </div>
      )}

      {/* Estado de error */}
      {error && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-600 font-semibold mb-2">Error al cargar los datos</p>
          <p className="text-red-500 text-sm mb-4">{error}</p>
          <button
            onClick={loadDistribuciones}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Tabla de Distribuciones */}
      {!loading && !error && (
        <div className="bg-white p-6 rounded-lg shadow-md overflow-hidden">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            Distribuciones Encontradas ({filteredDistribuciones.length})
          </h2>

          <div style={{ maxHeight: '600px', overflow: 'auto' }}>
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50 sticky top-0">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Perfil
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Proyecto
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fecha Inicio
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Fecha Fin
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Porcentaje
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {paginatedDistribuciones.map((dist) => (
                  <tr key={dist.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{dist.perfil?.nombre || 'Sin perfil'}</div>
                      <div className="text-sm text-gray-500">{dist.perfil?.dni || ''}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {dist.proyecto?.nombre || 'Sin proyecto'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(dist.fechaInicio)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {formatDate(dist.fechaFin)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-semibold">
                      {dist.porcentaje}%
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full border ${getEstadoColor(dist.estado)}`}>
                        {dist.estado.charAt(0).toUpperCase() + dist.estado.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <CanEdit>
                        <button
                          onClick={() => handleEdit(dist.id)}
                          className="text-indigo-600 hover:text-indigo-900 p-1 rounded hover:bg-indigo-50 inline-flex items-center"
                          title="Editar Distribución"
                        >
                          <Edit size={16} />
                        </button>
                      </CanEdit>
                      <CanDelete>
                        <button
                          onClick={() => handleDelete(dist.id)}
                          className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-50 inline-flex items-center"
                          title="Borrar Distribución"
                        >
                          <Trash2 size={16} />
                        </button>
                      </CanDelete>
                    </td>
                  </tr>
                ))}
                {paginatedDistribuciones.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                      No se encontraron distribuciones.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            itemsPerPage={ITEMS_PER_PAGE}
            totalItems={filteredDistribuciones.length}
          />
        </div>
      )}
    </div>
  );
};

export default DistribucionesListPage;