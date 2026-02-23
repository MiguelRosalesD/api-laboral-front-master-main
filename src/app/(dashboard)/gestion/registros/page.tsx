// app/(dashboard)/gestion/registros/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Search, Plus, Edit, Trash2, Loader2, FileText, Filter, User, Briefcase, Calendar } from 'lucide-react';
import { registrosService } from '@/app/services/registros.service';
import { Registro } from '@/app/types/registro.types';
import toast from 'react-hot-toast';
import Pagination from '@/app/components/Common/Pagination';
import { CanCreate, CanEdit, CanDelete } from '@/app/components/Auth/CanDo';

const ITEMS_PER_PAGE = 20;

const RegistrosListPage: React.FC = () => {
  const { data: session, status } = useSession();
  const router = useRouter();
  
  // Estados para datos y UI
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Estados para los filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Cargar registros al montar el componente
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await registrosService.getAll({ token: (session as any)?.backend_tokens?.access_token });
        setRegistros(data);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Error al cargar registros';
        setError(errorMessage);
        toast.error(errorMessage);
      } finally {
        setLoading(false);
      }
    };

    if (status === 'authenticated' && (session as any)?.backend_tokens?.access_token) {
      loadData();
    } else if (status === 'unauthenticated') {
      setError('Debes iniciar sesión para ver los registros');
      setLoading(false);
    }
  }, [session, status]);
  
  const loadRegistros = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await registrosService.getAll({ token: (session as any)?.backend_tokens?.access_token });
      setRegistros(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al cargar registros';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };
  
  // Lógica de filtrado
  const filteredRegistros = registros.filter(registro => {
    // Búsqueda por texto
    const matchesSearch = 
      registro.perfil?.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      registro.empresa.toLowerCase().includes(searchTerm.toLowerCase()) ||
      registro.tipoDato.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Filtro por fechas
    const matchesStartDate = !startDate || new Date(registro.fechaInicio) >= new Date(startDate);
    const matchesEndDate = !endDate || new Date(registro.fechaFin) <= new Date(endDate);
    
    return matchesSearch && matchesStartDate && matchesEndDate;
  });

  // Resetear a página 1 cuando cambian los filtros
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, startDate, endDate]);

  // Calcular paginación
  const totalPages = Math.ceil(filteredRegistros.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedRegistros = filteredRegistros.slice(startIndex, endIndex);

  const handleEdit = (id: number) => {
    router.push(`/gestion/registros/${id}`);
  };
  
  const handleDelete = async (id: number) => {
    if (!confirm('¿Estás seguro de eliminar este registro?')) return;
    
    try {
      await registrosService.delete(id, { token: (session as any)?.backend_tokens?.access_token });
      toast.success('Registro eliminado correctamente');
      loadRegistros();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Error al eliminar registro';
      toast.error(errorMessage);
    }
  };
  
  const handleCreate = () => {
    router.push('/gestion/registros/nuevo');
  };
  
  // Función para formatear moneda
  const formatCurrency = (amount: number) => 
    new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(amount);

  // Función para obtener el color del tipo de registro
  const getTypeColor = (tipo: string) => {
    switch (tipo) {
      case 'real': return 'bg-green-100 text-green-800 border-green-300';
      case 'estimacion': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };
  
  // Función para formatear fecha
  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('es-ES');
  };
  
  // Renderizado condicional para estados de carga/error
  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center">
          <FileText className="w-8 h-8 mr-3 text-blue-600" />
          Gestión de Registros
        </h1>
        <div className="bg-white rounded-lg shadow-xl p-12 flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
          <p className="text-gray-600">Cargando registros...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center">
          <FileText className="w-8 h-8 mr-3 text-blue-600" />
          Gestión de Registros
        </h1>
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-600 font-semibold mb-2">Error al cargar los datos</p>
          <p className="text-red-500 text-sm mb-4">{error}</p>
          <button
            onClick={loadRegistros}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      <h1 className="text-3xl font-bold text-gray-900 flex items-center">
        <FileText className="w-8 h-8 mr-3 text-blue-600" />
        Gestión de Registros
      </h1>

      {/* 1. Panel de Filtros y Acciones */}
      <div className="bg-white p-4 rounded-lg shadow-md space-y-4">
        
        {/* Fila de Búsqueda General y Creación */}
        <div className="flex flex-col md:flex-row justify-between items-center space-y-3 md:space-y-0 md:space-x-4">
            <div className="relative flex-1 w-full">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                    type="text"
                    placeholder="Buscar por Perfil o Proyecto..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                />
            </div>
            
            <CanCreate>
              <button
                  onClick={handleCreate}
                  className="w-full md:w-auto flex items-center justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-150"
              >
                  <Plus size={20} className="mr-2" />
                  Crear Registro Manual
              </button>
            </CanCreate>
        </div>

        {/* Fila de Filtros Avanzados (Fechas) */}
        <div className="flex items-center space-x-3 text-gray-500 pt-2 border-t border-gray-100">
            <Filter size={18} className="text-blue-600" />
            <span className="font-semibold text-sm mr-2 text-gray-700">Filtrar por Fecha:</span>
            
            <div className="flex items-center space-x-2">
                <label htmlFor="startDate" className="text-sm">Desde:</label>
                <input
                    id="startDate"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="p-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm"
                />
            </div>
            
            <div className="flex items-center space-x-2">
                <label htmlFor="endDate" className="text-sm">Hasta:</label>
                <input
                    id="endDate"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="p-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm"
                />
            </div>
        </div>
      </div>

      {/* 2. Tabla de Listado de Registros */}
      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="overflow-auto" style={{ maxHeight: '600px' }}>
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">ID</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Tipo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Perfil</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Empresa</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Periodo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Devengado</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Aportación</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Horas</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">Acciones</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {paginatedRegistros.length > 0 ? (
                  paginatedRegistros.map((registro) => (
                      <tr key={registro.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{registro.id}</td>
                          <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full border ${getTypeColor(registro.tipoDato)}`}>
                                  {registro.tipoDato.charAt(0).toUpperCase() + registro.tipoDato.slice(1)}
                              </span>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              <div className="flex items-center">
                                  <User size={16} className='mr-2 text-gray-400' />
                                  <span>{registro.perfil?.nombre || 'N/A'}</span>
                              </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              <div className="flex items-center">
                                  <Briefcase size={16} className='mr-2 text-gray-400' />
                                  <span>{registro.empresa}</span>
                              </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              <div className='flex items-center'>
                                  <Calendar size={14} className='mr-1' />
                                  <span>{formatDate(registro.fechaInicio)} - {formatDate(registro.fechaFin)}</span>
                              </div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">{formatCurrency(registro.devengado)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-blue-600">{formatCurrency(registro.aportacion)}</td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 font-medium">{registro.horas} h</td>
                          
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-right space-x-2">
                              <CanEdit>
                                <button 
                                    onClick={() => handleEdit(registro.id)}
                                    className="text-indigo-600 hover:text-indigo-900 p-1 rounded hover:bg-indigo-50"
                                    title="Editar"
                                >
                                    <Edit size={16} />
                                </button>
                              </CanEdit>
                              <CanDelete>
                                <button 
                                    onClick={() => handleDelete(registro.id)}
                                    className="text-red-600 hover:text-red-900 p-1 rounded hover:bg-red-50"
                                    title="Eliminar"
                                >
                                    <Trash2 size={16} />
                                </button>
                              </CanDelete>
                          </td>
                      </tr>
                  ))
              ) : (
                  <tr>
                      <td colSpan={9} className="px-6 py-10 text-center text-gray-500">
                          No se encontraron registros que coincidan con la búsqueda.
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
          totalItems={filteredRegistros.length}
        />
      </div>
      
    </div>
  );
};

export default RegistrosListPage;