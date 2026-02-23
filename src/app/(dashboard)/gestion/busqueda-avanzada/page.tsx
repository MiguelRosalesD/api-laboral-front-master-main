'use client';

import React, { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Search, Loader2, ChevronDown, ChevronRight, Clock, X } from 'lucide-react';
import { calculosService } from '@/app/services/calculos.service';
import { perfilesService } from '@/app/services/perfiles.service';
import { proyectosService } from '@/app/services/proyectos.service';
import { ResultadoConsulta, ResultadoPerfil, ResultadoMes, ResultadoPorcentajeLibre } from '@/app/types/calculos.types';
import { Perfil } from '@/app/types/perfil.types';
import { Proyecto } from '@/app/types/proyecto.types';
import toast from 'react-hot-toast';

const BusquedaAvanzadaPage: React.FC = () => {
  const { data: session, status } = useSession();
  
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [loadingHorasLibres, setLoadingHorasLibres] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [perfiles, setPerfiles] = useState<Perfil[]>([]);
  const [proyectos, setProyectos] = useState<Proyecto[]>([]);
  const [resultado, setResultado] = useState<ResultadoConsulta | null>(null);
  const [horasLibres, setHorasLibres] = useState<Array<{ perfil: Perfil; datos: ResultadoPorcentajeLibre }>>([]);
  
  // Estados del formulario
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [tipoDato, setTipoDato] = useState<'real' | 'estimacion' | 'mixta'>('real');
  const [perfilesSeleccionados, setPerfilesSeleccionados] = useState<Perfil[]>([]);
  const [proyectosSeleccionados, setProyectosSeleccionados] = useState<Proyecto[]>([]);
  const [empresasSeleccionadas, setEmpresasSeleccionadas] = useState<string[]>([]);
  const [contratacionSeleccionada, setContratacionSeleccionada] = useState<string[]>([]);
  
  // Estados de expansión
  const [perfilesExpandidos, setPerfilesExpandidos] = useState<Set<string>>(new Set());
  const [mesesExpandidos, setMesesExpandidos] = useState<Set<string>>(new Set());
  
  // Estados para autocomplete
  const [searchPerfil, setSearchPerfil] = useState('');
  const [searchProyecto, setSearchProyecto] = useState('');
  const [showPerfilSuggestions, setShowPerfilSuggestions] = useState(false);
  const [showProyectoSuggestions, setShowProyectoSuggestions] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, [session, status]);

  useEffect(() => {
    if (status === 'unauthenticated') {
      setError('Debes iniciar sesión para acceder a esta página');
      setLoadingData(false);
    }
  }, [status]);

  const loadInitialData = async () => {
    if (status !== 'authenticated') return;
    
    try {
      setLoadingData(true);
      setError(null);
      const token = (session as any)?.backend_tokens?.access_token;
      
      const [perfilesData, proyectosData] = await Promise.all([
        perfilesService.getAll({ token }),
        proyectosService.getAll({ token })
      ]);
      
      setPerfiles(perfilesData);
      setProyectos(proyectosData);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al cargar datos iniciales';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoadingData(false);
    }
  };

  const handleVerHorasLibres = async () => {
    if (!fechaInicio || !fechaFin) {
      toast.error('Las fechas de inicio y fin son obligatorias');
      return;
    }
    
    if (perfilesSeleccionados.length === 0) {
      toast.error('Debes seleccionar al menos un perfil');
      return;
    }
    
    if (new Date(fechaInicio) > new Date(fechaFin)) {
      toast.error('La fecha de inicio no puede ser posterior a la fecha de fin');
      return;
    }
    
    try {
      setLoadingHorasLibres(true);
      const token = (session as any)?.backend_tokens?.access_token;
      
      // Llamadas en paralelo para cada perfil seleccionado
      const promesas = perfilesSeleccionados.map(perfil =>
        calculosService.getPorcentajeLibre(perfil.id, fechaInicio, fechaFin, { token })
          .then(datos => ({ perfil, datos }))
      );
      
      const resultados = await Promise.all(promesas);
      setHorasLibres(resultados);
      toast.success(`Horas libres calculadas para ${resultados.length} perfil(es)`);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al calcular horas libres';
      toast.error(errorMessage);
    } finally {
      setLoadingHorasLibres(false);
    }
  };

  const handleRemoveHorasLibre = (perfilId: number) => {
    setHorasLibres(horasLibres.filter(h => h.perfil.id !== perfilId));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!fechaInicio || !fechaFin) {
      toast.error('Las fechas de inicio y fin son obligatorias');
      return;
    }
    
    if (new Date(fechaInicio) > new Date(fechaFin)) {
      toast.error('La fecha de inicio no puede ser posterior a la fecha de fin');
      return;
    }
    
    try {
      setLoading(true);
      const token = (session as any)?.backend_tokens?.access_token;
      
      const params = {
        fechaInicio,
        fechaFin,
        tipoDato,
        perfiles: perfilesSeleccionados.length > 0 ? perfilesSeleccionados.map(p => p.id).join(',') : undefined,
        proyectos: proyectosSeleccionados.length > 0 ? proyectosSeleccionados.map(p => p.id).join(',') : undefined,
        empresas: empresasSeleccionadas.length > 0 ? empresasSeleccionadas.join(',') : undefined,
        contratacion: contratacionSeleccionada.length > 0 ? contratacionSeleccionada.join(',') : undefined,
      };
      
      const data = await calculosService.getDesglose(params, { token });
      setResultado(data);
      toast.success('Cálculo realizado correctamente');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al realizar el cálculo';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Filtrar perfiles según búsqueda y ordenar alfabéticamente
  const filteredPerfiles = perfiles
    .filter(p => 
      !perfilesSeleccionados.find(ps => ps.id === p.id) && (
        p.nombre.toLowerCase().includes(searchPerfil.toLowerCase()) ||
        p.dni.toLowerCase().includes(searchPerfil.toLowerCase())
      )
    )
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  // Filtrar proyectos según búsqueda y ordenar alfabéticamente
  const filteredProyectos = proyectos
    .filter(p => 
      !proyectosSeleccionados.find(ps => ps.id === p.id) &&
      p.nombre.toLowerCase().includes(searchProyecto.toLowerCase())
    )
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  const handleAddPerfil = (perfil: Perfil) => {
    setPerfilesSeleccionados([...perfilesSeleccionados, perfil]);
    setSearchPerfil('');
    setShowPerfilSuggestions(false);
  };

  const handleRemovePerfil = (perfilId: number) => {
    setPerfilesSeleccionados(perfilesSeleccionados.filter(p => p.id !== perfilId));
  };

  const handleAddProyecto = (proyecto: Proyecto) => {
    setProyectosSeleccionados([...proyectosSeleccionados, proyecto]);
    setSearchProyecto('');
    setShowProyectoSuggestions(false);
  };

  const handleRemoveProyecto = (proyectoId: number) => {
    setProyectosSeleccionados(proyectosSeleccionados.filter(p => p.id !== proyectoId));
  };

  const togglePerfil = (perfilNombre: string) => {
    const newSet = new Set(perfilesExpandidos);
    if (newSet.has(perfilNombre)) {
      newSet.delete(perfilNombre);
    } else {
      newSet.add(perfilNombre);
    }
    setPerfilesExpandidos(newSet);
  };

  const toggleMes = (key: string) => {
    const newSet = new Set(mesesExpandidos);
    if (newSet.has(key)) {
      newSet.delete(key);
    } else {
      newSet.add(key);
    }
    setMesesExpandidos(newSet);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(value);
  };

  const formatHours = (value: number) => {
    return `${value.toFixed(2)} h`;
  };

  const formatMonth = (mes: string) => {
    const [year, month] = mes.split('-');
    const firstDay = `${year}-${month}-01`;
    const lastDay = new Date(parseInt(year), parseInt(month), 0).getDate();
    const lastDayStr = `${year}-${month}-${lastDay.toString().padStart(2, '0')}`;
    return `${firstDay} --- ${lastDayStr}`;
  };

  if (loadingData) {
    return (
      <div className="space-y-6 p-4 md:p-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center">
          <Search className="w-8 h-8 mr-3 text-blue-600" />
          Búsqueda Avanzada de Cálculos
        </h1>
        <div className="bg-white rounded-lg shadow-xl p-12 flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  if (error && !loadingData) {
    return (
      <div className="space-y-6 p-4 md:p-8">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center">
          <Search className="w-8 h-8 mr-3 text-blue-600" />
          Búsqueda Avanzada de Cálculos
        </h1>
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-600 font-semibold mb-2">Error al cargar los datos</p>
          <p className="text-red-500 text-sm mb-4">{error}</p>
          <button
            onClick={loadInitialData}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 md:p-6 bg-gray-50">
      <h1 className="text-2xl font-bold text-gray-900">Búsqueda Avanzada</h1>

      {/* Formulario de búsqueda */}
      <form onSubmit={handleSubmit} className="bg-white rounded-lg shadow-md p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Fechas */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Fecha de Inicio</label>
            <input
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Fecha de Fin</label>
            <input
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
        </div>

        {/* Perfiles */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Perfiles (opcional)</label>
          
          {/* Chips de perfiles seleccionados */}
          {perfilesSeleccionados.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {perfilesSeleccionados.map(perfil => (
                <span
                  key={perfil.id}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800 border border-blue-300"
                >
                  {perfil.nombre}
                  <button
                    type="button"
                    onClick={() => handleRemovePerfil(perfil.id)}
                    className="ml-2 hover:text-blue-900"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
          
          {/* Input de búsqueda */}
          <div className="relative">
            <input
              type="text"
              value={searchPerfil}
              onChange={(e) => {
                setSearchPerfil(e.target.value);
                setShowPerfilSuggestions(true);
              }}
              onFocus={() => setShowPerfilSuggestions(true)}
              placeholder="Buscar por nombre o DNI..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
            
            {/* Lista de sugerencias */}
            {showPerfilSuggestions && searchPerfil && filteredPerfiles.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                {filteredPerfiles.map(perfil => (
                  <button
                    key={perfil.id}
                    type="button"
                    onClick={() => handleAddPerfil(perfil)}
                    className="w-full text-left px-4 py-2 hover:bg-blue-50 focus:bg-blue-50 focus:outline-none border-b border-gray-100 last:border-b-0"
                  >
                    <div className="font-medium text-gray-900">{perfil.nombre}</div>
                    <div className="text-sm text-gray-500">{perfil.dni}</div>
                  </button>
                ))}
              </div>
            )}
            
            {showPerfilSuggestions && searchPerfil && filteredPerfiles.length === 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg p-4 text-center text-gray-500 text-sm">
                No se encontraron perfiles
              </div>
            )}
          </div>
        </div>

        {/* Proyectos */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Proyectos (opcional)</label>
          
          {/* Chips de proyectos seleccionados */}
          {proyectosSeleccionados.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-2">
              {proyectosSeleccionados.map(proyecto => (
                <span
                  key={proyecto.id}
                  className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-green-100 text-green-800 border border-green-300"
                >
                  {proyecto.nombre}
                  <button
                    type="button"
                    onClick={() => handleRemoveProyecto(proyecto.id)}
                    className="ml-2 hover:text-green-900"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
          
          {/* Input de búsqueda */}
          <div className="relative">
            <input
              type="text"
              value={searchProyecto}
              onChange={(e) => {
                setSearchProyecto(e.target.value);
                setShowProyectoSuggestions(true);
              }}
              onFocus={() => setShowProyectoSuggestions(true)}
              placeholder="Buscar proyecto..."
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
            
            {/* Lista de sugerencias */}
            {showProyectoSuggestions && searchProyecto && filteredProyectos.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg max-h-60 overflow-y-auto">
                {filteredProyectos.map(proyecto => (
                  <button
                    key={proyecto.id}
                    type="button"
                    onClick={() => handleAddProyecto(proyecto)}
                    className="w-full text-left px-4 py-2 hover:bg-green-50 focus:bg-green-50 focus:outline-none border-b border-gray-100 last:border-b-0"
                  >
                    <div className="font-medium text-gray-900">{proyecto.nombre}</div>
                  </button>
                ))}
              </div>
            )}
            
            {showProyectoSuggestions && searchProyecto && filteredProyectos.length === 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg p-4 text-center text-gray-500 text-sm">
                No se encontraron proyectos
              </div>
            )}
          </div>
        </div>

        {/* Empresas y Contratación */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Empresas (opcional)</label>
            <input
              type="text"
              placeholder="DLTCode, EmpresaX (separados por coma)"
              value={empresasSeleccionadas.join(', ')}
              onChange={(e) => setEmpresasSeleccionadas(e.target.value.split(',').map(s => s.trim()).filter(Boolean))}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Tipo de Contratación (opcional)</label>
            <div className="flex space-x-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={contratacionSeleccionada.includes('antiguo')}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setContratacionSeleccionada([...contratacionSeleccionada, 'antiguo']);
                    } else {
                      setContratacionSeleccionada(contratacionSeleccionada.filter(c => c !== 'antiguo'));
                    }
                  }}
                  className="mr-2"
                />
                Antiguo
              </label>
              <label className="flex items-center">
                <input
                  type="checkbox"
                  checked={contratacionSeleccionada.includes('nuevo')}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setContratacionSeleccionada([...contratacionSeleccionada, 'nuevo']);
                    } else {
                      setContratacionSeleccionada(contratacionSeleccionada.filter(c => c !== 'nuevo'));
                    }
                  }}
                  className="mr-2"
                />
                Nuevo
              </label>
            </div>
          </div>
        </div>

        {/* Botones de acción */}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={handleVerHorasLibres}
            disabled={loadingHorasLibres || perfilesSeleccionados.length === 0 || !fechaInicio || !fechaFin}
            className="flex items-center px-6 py-3 bg-white text-blue-600 border-2 border-blue-600 rounded-md hover:bg-blue-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loadingHorasLibres ? (
              <>
                <Loader2 className="animate-spin mr-2" size={20} />
                Calculando...
              </>
            ) : (
              <>
                <Clock className="mr-2" size={20} />
                Ver Horas Sin Asignar
              </>
            )}
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center px-6 py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin mr-2" size={20} />
                Calculando...
              </>
            ) : (
              <>
                <Search size={20} className="mr-2" />
                Buscar
              </>
            )}
          </button>
        </div>
      </form>


      {/* Grid de Horas Libres */}
      {horasLibres.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-xl font-semibold text-gray-800">Horas Sin Asignar</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {horasLibres.map(({ perfil, datos }) => (
              <div
                key={perfil.id}
                className="relative bg-gradient-to-br from-blue-50 to-blue-100 border-2 border-blue-300 rounded-lg p-5 shadow-md hover:shadow-lg transition"
              >
                {/* Botón cerrar */}
                <button
                  onClick={() => handleRemoveHorasLibre(perfil.id)}
                  className="absolute top-2 right-2 text-gray-500 hover:text-red-600 transition"
                >
                  <X size={18} />
                </button>
                
                {/* Contenido */}
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                      {perfil.nombre.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{perfil.nombre}</p>
                      <p className="text-xs text-gray-600">{perfil.dni}</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-center bg-white rounded-lg p-4 shadow-sm">
                    <div className="text-center">
                      <div className="flex items-center justify-center space-x-2 mb-1">
                        <Clock className="text-blue-600" size={24} />
                        <span className="text-3xl font-bold text-blue-900">{datos.horasSinAsignar.toFixed(0)}</span>
                      </div>
                      <p className="text-sm text-gray-600 font-medium">Horas sin asignar</p>
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <p className="text-xs text-gray-500">
                      Período: {new Date(fechaInicio).toLocaleDateString('es-ES')} - {new Date(fechaFin).toLocaleDateString('es-ES')}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resultados */}
      {resultado && (
        <div className="bg-white rounded-lg shadow-md space-y-4">
          <div className="p-6 border-b">
            <h2 className="text-xl font-semibold text-gray-800">Resultados</h2>
            <p className="text-sm text-gray-600 mt-1">
              Período: {new Date(fechaInicio).toLocaleDateString('es-ES')} - {new Date(fechaFin).toLocaleDateString('es-ES')}
            </p>
          </div>
          
          {/* Contenedor con columnas sticky (Nombre y DNI) y resto scrolleable */}
          <div className="relative overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-100 border-b-2 border-gray-300">
                  {/* Columnas sticky: Nombre y DNI */}
                  <th className="sticky left-0 z-20 px-4 py-3 text-left text-xs font-semibold text-gray-700 bg-gray-100 border-r-2 border-gray-400 min-w-[200px]">
                    Nombre
                  </th>
                  <th className="sticky left-[200px] z-20 px-4 py-3 text-left text-xs font-semibold text-gray-700 bg-gray-100 border-r-2 border-gray-400 min-w-[130px]">
                    DNI
                  </th>
                  
                  {/* Columnas scrolleables: Meses */}
                  {resultado.perfiles.length > 0 && resultado.perfiles[0].meses.map((mes, idx) => (
                    <th key={idx} className="px-4 py-3 text-center text-xs font-semibold text-gray-700 border-r border-gray-300 min-w-[500px]">
                      {formatMonth(mes.mes)}
                    </th>
                  ))}
                  
                  {/* Columnas scrolleables: Totales */}
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 border-r border-gray-300 min-w-[120px] bg-blue-50">
                    Total Devengado
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 border-r border-gray-300 min-w-[120px] bg-blue-50">
                    Total Aportación
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 border-r border-gray-300 min-w-[120px] bg-blue-50">
                    Total Neto
                  </th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 min-w-[100px] bg-blue-50">
                    Total Horas
                  </th>
                </tr>
              </thead>
              <tbody>
                {resultado.perfiles.map((perfil, perfilIdx) => {
                  const perfilCompleto = perfilesSeleccionados.find(p => p.nombre === perfil.perfil);
                  return (
                    <tr key={perfilIdx} className="border-b border-gray-200 hover:bg-gray-50">
                      {/* Columnas sticky: Nombre y DNI */}
                      <td className="sticky left-0 z-10 px-4 py-3 bg-white border-r-2 border-gray-400">
                        <a 
                          href={`/dashboard/gestion/perfiles/${perfilCompleto?.id || ''}`}
                          className="text-blue-600 hover:text-blue-800 font-medium text-sm underline"
                        >
                          {perfil.perfil}
                        </a>
                      </td>
                      <td className="sticky left-[200px] z-10 px-4 py-3 text-sm text-gray-700 bg-white border-r-2 border-gray-400">
                        {perfilCompleto?.dni || 'N/A'}
                      </td>
                      
                      {/* Columnas scrolleables: Meses */}
                      {perfil.meses.map((mes, mesIdx) => (
                        <td key={mesIdx} className="px-0 py-0 border-r border-gray-300 align-top bg-white">
                          <table className="w-full border-collapse">
                            <thead>
                              <tr className="bg-gray-50 border-b border-gray-200">
                                <th className="px-2 py-1 text-left text-[10px] font-semibold text-gray-700 border-r border-gray-200">Proyecto</th>
                                <th className="px-2 py-1 text-right text-[10px] font-semibold text-gray-700 border-r border-gray-200">Devengado</th>
                                <th className="px-2 py-1 text-right text-[10px] font-semibold text-gray-700 border-r border-gray-200">Aportación</th>
                                <th className="px-2 py-1 text-right text-[10px] font-semibold text-gray-700 border-r border-gray-200">Horas</th>
                                <th className="px-2 py-1 text-center text-[10px] font-semibold text-gray-700 border-r border-gray-200">Contratación</th>
                                <th className="px-2 py-1 text-center text-[10px] font-semibold text-gray-700">Empresa</th>
                              </tr>
                            </thead>
                            <tbody>
                              {mes.proyectos.map((proyecto, pIdx) => (
                                <tr key={pIdx} className="border-b border-gray-100 last:border-b-0">
                                  <td className="px-2 py-1 text-left text-[11px] border-r border-gray-200">{proyecto.proyecto}</td>
                                  <td className="px-2 py-1 text-right text-[11px] border-r border-gray-200">{formatCurrency(proyecto.devengado)}</td>
                                  <td className="px-2 py-1 text-right text-[11px] border-r border-gray-200">{formatCurrency(proyecto.aportacion)}</td>
                                  <td className="px-2 py-1 text-right text-[11px] border-r border-gray-200">{formatHours(proyecto.horas)}</td>
                                  <td className="px-2 py-1 text-center text-[11px] border-r border-gray-200">{proyecto.tipoContratacion}</td>
                                  <td className="px-2 py-1 text-center text-[11px]">{proyecto.empresa}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </td>
                      ))}
                      
                      {/* Columnas scrolleables: Totales */}
                      <td className="px-2 py-3 text-[11px] text-gray-900 border-r border-gray-300 align-top bg-blue-50">
                        <div className="space-y-1">
                          {Array.from(new Set(perfil.meses.flatMap(m => m.proyectos.map(p => p.empresa)))).map((empresa) => {
                            const totalEmpresa = perfil.meses.reduce((sum, m) => 
                              sum + m.proyectos.filter(p => p.empresa === empresa).reduce((s, p) => s + p.devengado, 0), 0
                            );
                            return (
                              <div key={empresa}>• {empresa}: {formatCurrency(totalEmpresa)}</div>
                            );
                          })}
                          <div className="font-semibold border-t border-gray-400 pt-1 mt-1">
                            • Total: {formatCurrency(perfil.totalDevengado)}
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-3 text-[11px] text-gray-900 border-r border-gray-300 align-top bg-blue-50">
                        <div className="space-y-1">
                          {Array.from(new Set(perfil.meses.flatMap(m => m.proyectos.map(p => p.empresa)))).map((empresa) => {
                            const totalEmpresa = perfil.meses.reduce((sum, m) => 
                              sum + m.proyectos.filter(p => p.empresa === empresa).reduce((s, p) => s + p.aportacion, 0), 0
                            );
                            return (
                              <div key={empresa}>• {empresa}: {formatCurrency(totalEmpresa)}</div>
                            );
                          })}
                          <div className="font-semibold border-t border-gray-400 pt-1 mt-1">
                            • Total: {formatCurrency(perfil.totalAportacion)}
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-3 text-[11px] text-gray-900 border-r border-gray-300 align-top bg-blue-50">
                        <div className="space-y-1">
                          {Array.from(new Set(perfil.meses.flatMap(m => m.proyectos.map(p => p.empresa)))).map((empresa) => {
                            const totalDevengado = perfil.meses.reduce((sum, m) => 
                              sum + m.proyectos.filter(p => p.empresa === empresa).reduce((s, p) => s + p.devengado, 0), 0
                            );
                            const totalAportacion = perfil.meses.reduce((sum, m) => 
                              sum + m.proyectos.filter(p => p.empresa === empresa).reduce((s, p) => s + p.aportacion, 0), 0
                            );
                            return (
                              <div key={empresa}>• {empresa}: {formatCurrency(totalDevengado - totalAportacion)}</div>
                            );
                          })}
                          <div className="font-semibold border-t border-gray-400 pt-1 mt-1">
                            • Total: {formatCurrency(perfil.totalDevengado - perfil.totalAportacion)}
                          </div>
                        </div>
                      </td>
                      <td className="px-2 py-3 text-[11px] text-gray-900 align-top bg-blue-50">
                        <div className="space-y-1">
                          {Array.from(new Set(perfil.meses.flatMap(m => m.proyectos.map(p => p.empresa)))).map((empresa) => {
                            const totalEmpresa = perfil.meses.reduce((sum, m) => 
                              sum + m.proyectos.filter(p => p.empresa === empresa).reduce((s, p) => s + p.horas, 0), 0
                            );
                            return (
                              <div key={empresa}>• {empresa}: {formatHours(totalEmpresa)}</div>
                            );
                          })}
                          <div className="font-semibold border-t border-gray-400 pt-1 mt-1">
                            • Total: {formatHours(perfil.totalHoras)}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                
                {/* Fila de total global */}
                <tr className="bg-blue-100 border-t-2 border-blue-500 font-semibold">
                  <td colSpan={2} className="sticky left-0 z-10 px-4 py-3 text-sm text-blue-900 bg-blue-100 border-r-2 border-gray-400">
                    TOTAL GLOBAL
                  </td>
                  
                  {/* Meses con "-" */}
                  {resultado.perfiles.length > 0 && resultado.perfiles[0].meses.map((mes, idx) => (
                    <td key={idx} className="px-2 py-3 text-xs text-blue-900 border-r border-gray-300 text-center">
                      -
                    </td>
                  ))}
                  
                  {/* Totales globales */}
                  <td className="px-2 py-3 text-[11px] text-blue-900 border-r border-gray-300 align-top">
                    <div className="space-y-1">
                      {Array.from(new Set(resultado.perfiles.flatMap(p => p.meses.flatMap(m => m.proyectos.map(pr => pr.empresa))))).map((empresa) => {
                        const totalEmpresa = resultado.perfiles.reduce((sum, p) => 
                          sum + p.meses.reduce((s, m) => 
                            s + m.proyectos.filter(pr => pr.empresa === empresa).reduce((ss, pr) => ss + pr.devengado, 0), 0
                          ), 0
                        );
                        return (
                          <div key={empresa}>• {empresa}: {formatCurrency(totalEmpresa)}</div>
                        );
                      })}
                      <div className="font-bold border-t border-blue-500 pt-1 mt-1">
                        • Total: {formatCurrency(resultado.totalGlobal.devengado)}
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-3 text-[11px] text-blue-900 border-r border-gray-300 align-top">
                    <div className="space-y-1">
                      {Array.from(new Set(resultado.perfiles.flatMap(p => p.meses.flatMap(m => m.proyectos.map(pr => pr.empresa))))).map((empresa) => {
                        const totalEmpresa = resultado.perfiles.reduce((sum, p) => 
                          sum + p.meses.reduce((s, m) => 
                            s + m.proyectos.filter(pr => pr.empresa === empresa).reduce((ss, pr) => ss + pr.aportacion, 0), 0
                          ), 0
                        );
                        return (
                          <div key={empresa}>• {empresa}: {formatCurrency(totalEmpresa)}</div>
                        );
                      })}
                      <div className="font-bold border-t border-blue-500 pt-1 mt-1">
                        • Total: {formatCurrency(resultado.totalGlobal.aportacion)}
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-3 text-[11px] text-blue-900 border-r border-gray-300 align-top">
                    <div className="space-y-1">
                      {Array.from(new Set(resultado.perfiles.flatMap(p => p.meses.flatMap(m => m.proyectos.map(pr => pr.empresa))))).map((empresa) => {
                        const totalDevengado = resultado.perfiles.reduce((sum, p) => 
                          sum + p.meses.reduce((s, m) => 
                            s + m.proyectos.filter(pr => pr.empresa === empresa).reduce((ss, pr) => ss + pr.devengado, 0), 0
                          ), 0
                        );
                        const totalAportacion = resultado.perfiles.reduce((sum, p) => 
                          sum + p.meses.reduce((s, m) => 
                            s + m.proyectos.filter(pr => pr.empresa === empresa).reduce((ss, pr) => ss + pr.aportacion, 0), 0
                          ), 0
                        );
                        return (
                          <div key={empresa}>• {empresa}: {formatCurrency(totalDevengado - totalAportacion)}</div>
                        );
                      })}
                      <div className="font-bold border-t border-blue-500 pt-1 mt-1">
                        • Total: {formatCurrency(resultado.totalGlobal.devengado - resultado.totalGlobal.aportacion)}
                      </div>
                    </div>
                  </td>
                  <td className="px-2 py-3 text-[11px] text-blue-900 align-top">
                    <div className="space-y-1">
                      {Array.from(new Set(resultado.perfiles.flatMap(p => p.meses.flatMap(m => m.proyectos.map(pr => pr.empresa))))).map((empresa) => {
                        const totalEmpresa = resultado.perfiles.reduce((sum, p) => 
                          sum + p.meses.reduce((s, m) => 
                            s + m.proyectos.filter(pr => pr.empresa === empresa).reduce((ss, pr) => ss + pr.horas, 0), 0
                          ), 0
                        );
                        return (
                          <div key={empresa}>• {empresa}: {formatHours(totalEmpresa)}</div>
                        );
                      })}
                      <div className="font-bold border-t border-blue-500 pt-1 mt-1">
                        • Total: {formatHours(resultado.totalGlobal.horas)}
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default BusquedaAvanzadaPage;
