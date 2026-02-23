'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ArrowLeft, Save, Trash2, Loader2 } from 'lucide-react';
import { distribucionesService } from '@/app/services/distribuciones.service';
import { perfilesService } from '@/app/services/perfiles.service';
import { proyectosService } from '@/app/services/proyectos.service';
import { calculosService } from '@/app/services/calculos.service';
import { Distribucion, CreateDistribucionDto, UpdateDistribucionDto } from '@/app/types/distribucion.types';
import { Perfil } from '@/app/types/perfil.types';
import { Proyecto } from '@/app/types/proyecto.types';
import toast from 'react-hot-toast';
import { CanDelete } from '@/app/components/Auth/CanDo';

const DistribucionDetailPage: React.FC = () => {
  const router = useRouter();
  const params = useParams();
  const { data: session } = useSession();
  const distribucionId = params.id === 'nuevo' ? null : Number(params.id);

  const [loading, setLoading] = useState(true);
  const [perfiles, setPerfiles] = useState<Perfil[]>([]);
  const [proyectos, setProyectos] = useState<Proyecto[]>([]);
  const [searchPerfil, setSearchPerfil] = useState('');
  const [searchProyecto, setSearchProyecto] = useState('');
  const [showPerfilSuggestions, setShowPerfilSuggestions] = useState(false);
  const [showProyectoSuggestions, setShowProyectoSuggestions] = useState(false);
  const [porcentajeMaximo, setPorcentajeMaximo] = useState<number | null>(null);
  const [loadingPorcentaje, setLoadingPorcentaje] = useState(false);
  const [formData, setFormData] = useState<CreateDistribucionDto>({
    perfilId: 0,
    proyectoId: 0,
    fechaInicio: '',
    fechaFin: '',
    porcentaje: 100,
    estado: 'nuevo',
  });

  useEffect(() => {
    loadData();
  }, [distribucionId, session]);

  const loadData = async () => {
    try {
      setLoading(true);
      const token = (session as any)?.backend_tokens?.access_token;

      // Cargar perfiles y proyectos para los selectores
      const [perfilesData, proyectosData] = await Promise.all([
        perfilesService.getAll({ token }),
        proyectosService.getAll({ token })
      ]);
      
      setPerfiles(perfilesData);
      setProyectos(proyectosData);

      // Si es edición, cargar la distribución
      if (distribucionId) {
        const distribucion = await distribucionesService.getById(distribucionId, { token });
        
        const perfilActual = perfilesData.find(p => p.id === distribucion.perfil.id);
        if (perfilActual) {
          setSearchPerfil(`${perfilActual.nombre} - ${perfilActual.dni}`);
        }

        const proyectoActual = proyectosData.find(p => p.id === distribucion.proyecto.id);
        if (proyectoActual) {
          setSearchProyecto(proyectoActual.nombre);
        }

        setFormData({
          perfilId: distribucion.perfil.id,
          proyectoId: distribucion.proyecto.id,
          fechaInicio: distribucion.fechaInicio.split('T')[0],
          fechaFin: distribucion.fechaFin.split('T')[0],
          porcentaje: distribucion.porcentaje,
          estado: distribucion.estado,
        });
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al cargar datos';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    
    // Manejo especial para el porcentaje para evitar "070"
    if (name === 'porcentaje') {
      const numValue = value === '' ? 0 : parseInt(value, 10);
      setFormData(prev => ({
        ...prev,
        [name]: isNaN(numValue) ? 0 : numValue
      }));
      return;
    }
    
    setFormData(prev => ({
      ...prev,
      [name]: ['perfilId', 'proyectoId'].includes(name)
        ? Number(value)
        : value
    }));
  };

  // Filtrar perfiles según búsqueda y ordenar alfabéticamente
  const filteredPerfiles = perfiles
    .filter(p => 
      p.nombre.toLowerCase().includes(searchPerfil.toLowerCase()) ||
      p.dni.toLowerCase().includes(searchPerfil.toLowerCase())
    )
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  // Filtrar proyectos según búsqueda y ordenar alfabéticamente
  const filteredProyectos = proyectos
    .filter(p => 
      p.nombre.toLowerCase().includes(searchProyecto.toLowerCase())
    )
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  const handleSelectPerfil = (perfil: Perfil) => {
    setFormData(prev => ({ ...prev, perfilId: perfil.id }));
    setSearchPerfil(`${perfil.nombre} - ${perfil.dni}`);
    setShowPerfilSuggestions(false);
  };

  const handleSelectProyecto = (proyecto: Proyecto) => {
    setFormData(prev => ({ ...prev, proyectoId: proyecto.id }));
    setSearchProyecto(proyecto.nombre);
    setShowProyectoSuggestions(false);
  };

  const handleSearchPerfilChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchPerfil(e.target.value);
    setShowPerfilSuggestions(true);
    if (!e.target.value) {
      setFormData(prev => ({ ...prev, perfilId: 0 }));
    }
  };

  const handleSearchProyectoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchProyecto(e.target.value);
    setShowProyectoSuggestions(true);
    if (!e.target.value) {
      setFormData(prev => ({ ...prev, proyectoId: 0 }));
    }
  };

  // Calcular porcentaje máximo disponible
  const calcularPorcentajeMaximo = async () => {
    const { perfilId, fechaInicio, fechaFin } = formData;
    
    if (!perfilId || !fechaInicio || !fechaFin) {
      setPorcentajeMaximo(null);
      return;
    }

    if (new Date(fechaInicio) > new Date(fechaFin)) {
      setPorcentajeMaximo(null);
      return;
    }

    try {
      setLoadingPorcentaje(true);
      const token = (session as any)?.backend_tokens?.access_token;
      const resultado = await calculosService.getPorcentajeLibre(perfilId, fechaInicio, fechaFin, { token });
      setPorcentajeMaximo(resultado.porcentajeMinimoLibre);
    } catch (error) {
      console.error('Error al calcular porcentaje máximo:', error);
      setPorcentajeMaximo(null);
    } finally {
      setLoadingPorcentaje(false);
    }
  };

  // Recalcular cuando cambien perfil o fechas
  useEffect(() => {
    calcularPorcentajeMaximo();
  }, [formData.perfilId, formData.fechaInicio, formData.fechaFin]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.perfilId) {
      toast.error('Debes seleccionar un perfil');
      return;
    }

    if (!formData.proyectoId) {
      toast.error('Debes seleccionar un proyecto');
      return;
    }

    if (formData.porcentaje < 0 || formData.porcentaje > 100) {
      toast.error('El porcentaje debe estar entre 0 y 100');
      return;
    }

    if (porcentajeMaximo !== null && formData.porcentaje > porcentajeMaximo) {
      toast.error(`El porcentaje máximo asignable para este perfil en este período es ${porcentajeMaximo}%`);
      return;
    }

    if (new Date(formData.fechaInicio) > new Date(formData.fechaFin)) {
      toast.error('La fecha de inicio no puede ser posterior a la fecha de fin');
      return;
    }

    try {
      const token = (session as any)?.backend_tokens?.access_token;

      if (distribucionId) {
        await distribucionesService.update(distribucionId, formData as UpdateDistribucionDto, { token });
        toast.success('Distribución actualizada correctamente');
      } else {
        await distribucionesService.create(formData, { token });
        toast.success('Distribución creada correctamente');
      }
      router.push('/gestion/distribuciones');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al guardar la distribución';
      toast.error(errorMessage);
    }
  };

  const handleDelete = async () => {
    if (!distribucionId) return;
    if (!confirm('¿Estás seguro de eliminar esta distribución?')) return;

    try {
      const token = (session as any)?.backend_tokens?.access_token;
      await distribucionesService.delete(distribucionId, { token });
      toast.success('Distribución eliminada correctamente');
      router.push('/gestion/distribuciones');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al eliminar la distribución';
      toast.error(errorMessage);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">
          {distribucionId ? 'Editar Distribución' : 'Crear Distribución'}
        </h1>
        <div className="bg-white rounded-lg shadow-xl p-12 flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">
          {distribucionId ? 'Editar Distribución' : 'Crear Distribución'}
        </h1>
        <button
          onClick={() => router.push('/gestion/distribuciones')}
          className="flex items-center text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft size={20} className="mr-2" />
          Volver al listado
        </button>
      </div>

      {/* Formulario */}
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-xl p-6 space-y-6">
        
        {/* Perfil */}
        <div className="relative">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Perfil *
          </label>
          <input
            type="text"
            value={searchPerfil}
            onChange={handleSearchPerfilChange}
            onFocus={() => setShowPerfilSuggestions(true)}
            placeholder="Buscar por nombre o DNI..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            required
          />
          
          {/* Lista de sugerencias de perfiles */}
          {showPerfilSuggestions && searchPerfil && filteredPerfiles.length > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
              {filteredPerfiles.map(perfil => (
                <button
                  key={perfil.id}
                  type="button"
                  onClick={() => handleSelectPerfil(perfil)}
                  className="w-full text-left px-4 py-2 hover:bg-blue-50 focus:bg-blue-50 focus:outline-none border-b border-gray-100 last:border-b-0"
                >
                  <div className="font-medium text-gray-900">{perfil.nombre}</div>
                  <div className="text-sm text-gray-500">{perfil.dni}</div>
                </button>
              ))}
            </div>
          )}
          
          {/* Mensaje cuando no hay resultados */}
          {showPerfilSuggestions && searchPerfil && filteredPerfiles.length === 0 && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg p-4 text-center text-gray-500">
              No se encontraron perfiles
            </div>
          )}
        </div>

        {/* Proyecto */}
        <div className="relative">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Proyecto *
          </label>
          <input
            type="text"
            value={searchProyecto}
            onChange={handleSearchProyectoChange}
            onFocus={() => setShowProyectoSuggestions(true)}
            placeholder="Buscar proyecto..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            required
          />
          
          {/* Lista de sugerencias de proyectos */}
          {showProyectoSuggestions && searchProyecto && filteredProyectos.length > 0 && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
              {filteredProyectos.map(proyecto => (
                <button
                  key={proyecto.id}
                  type="button"
                  onClick={() => handleSelectProyecto(proyecto)}
                  className="w-full text-left px-4 py-2 hover:bg-blue-50 focus:bg-blue-50 focus:outline-none border-b border-gray-100 last:border-b-0"
                >
                  <div className="font-medium text-gray-900">{proyecto.nombre}</div>
                </button>
              ))}
            </div>
          )}
          
          {/* Mensaje cuando no hay resultados */}
          {showProyectoSuggestions && searchProyecto && filteredProyectos.length === 0 && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg p-4 text-center text-gray-500">
              No se encontraron proyectos
            </div>
          )}
        </div>

        {/* Fechas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fecha Inicio *
            </label>
            <input
              type="date"
              name="fechaInicio"
              value={formData.fechaInicio}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fecha Fin *
            </label>
            <input
              type="date"
              name="fechaFin"
              value={formData.fechaFin}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
        </div>
        
        {/* Advertencia de fechas inválidas */}
        {formData.fechaInicio && formData.fechaFin && new Date(formData.fechaInicio) > new Date(formData.fechaFin) && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3 flex items-center">
            <span className="text-red-600 text-sm font-medium">
              ⚠️ La fecha de inicio no puede ser posterior a la fecha de fin
            </span>
          </div>
        )}

        {/* Porcentaje y Estado */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Porcentaje (0-100) *
            </label>
            
            {/* Input numérico */}
            <input
              type="number"
              name="porcentaje"
              value={formData.porcentaje}
              onChange={handleChange}
              min="0"
              max={porcentajeMaximo !== null ? porcentajeMaximo : 100}
              step="1"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              required
              placeholder="Ej: 50"
            />
            
            {/* Mensajes de estado */}
            {loadingPorcentaje && (
              <p className="text-sm text-gray-500 mt-2 flex items-center">
                <Loader2 size={14} className="animate-spin mr-1" />
                Calculando disponibilidad...
              </p>
            )}
            {!loadingPorcentaje && porcentajeMaximo !== null && porcentajeMaximo > 0 && (
              <p className={`text-sm mt-2 font-medium ${
                porcentajeMaximo >= 75 ? 'text-green-600' : 
                porcentajeMaximo >= 50 ? 'text-yellow-600' : 
                porcentajeMaximo >= 25 ? 'text-orange-600' : 'text-red-600'
              }`}>
                ✓ Máximo asignable: {porcentajeMaximo}%
              </p>
            )}
            {!loadingPorcentaje && porcentajeMaximo === 0 && (
              <p className="text-sm text-red-600 mt-2 font-medium">
                ⚠️ Este perfil no tiene disponibilidad en este período
              </p>
            )}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Estado *
            </label>
            <select
              name="estado"
              value={formData.estado}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              required
            >
              <option value="nuevo">Nuevo</option>
              <option value="antiguo">Antiguo</option>
            </select>
          </div>
        </div>

        {/* Botones de acción */}
        <div className="flex justify-between items-center pt-6 border-t">
          <div>
            {distribucionId && (
              <CanDelete>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="flex items-center px-4 py-2 text-red-600 border border-red-600 rounded-md hover:bg-red-50 transition"
                >
                  <Trash2 size={20} className="mr-2" />
                  Eliminar
                </button>
              </CanDelete>
            )}
          </div>
          <div className="flex space-x-3">
            <button
              type="button"
              onClick={() => router.push('/gestion/distribuciones')}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex items-center px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition"
            >
              <Save size={20} className="mr-2" />
              {distribucionId ? 'Actualizar' : 'Crear'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default DistribucionDetailPage;
