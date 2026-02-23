'use client';

import React, { useEffect, useState } from 'react';
import { FolderOpen, ArrowLeft, Loader2, Edit, Save, X, Trash2, BarChart3, Clock, Users, TrendingUp, DollarSign, Euro } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { proyectosService } from '@/app/services/proyectos.service';
import { distribucionesService } from '@/app/services/distribuciones.service';
import { registrosService } from '@/app/services/registros.service';
import { Proyecto } from '@/app/types/proyecto.types';
import { Distribucion } from '@/app/types/distribucion.types';
import { Registro } from '@/app/types/registro.types';
import { toast } from 'react-hot-toast';
import { CanEdit, CanDelete } from '@/app/components/Auth/CanDo';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const ProyectoDetailPage: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const proyectoId = params.id as string;
  const { data: session, status } = useSession();
  
  const [proyecto, setProyecto] = useState<Proyecto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(proyectoId === 'nuevo');
  const [saving, setSaving] = useState(false);
  const [distribuciones, setDistribuciones] = useState<Distribucion[]>([]);
  const [registros, setRegistros] = useState<Registro[]>([]);
  const [loadingStats, setLoadingStats] = useState(false);
  const [vistaActual, setVistaActual] = useState<'horas' | 'dinero'>('horas');
  
  // Formulario
  const [formData, setFormData] = useState({
    nombre: ''
  });

  // Cargar proyecto cuando la sesión esté lista
  useEffect(() => {
    if (status === 'authenticated' && session?.backend_tokens?.access_token) {
      if (proyectoId !== 'nuevo') {
        loadProyecto();
      } else {
        setLoading(false);
      }
    } else if (status === 'unauthenticated') {
      setError('Debes iniciar sesión');
      setLoading(false);
    }
  }, [session, status, proyectoId]);

  const loadProyecto = async () => {
    if (!session?.backend_tokens?.access_token) return;

    try {
      setLoading(true);
      setError(null);
      const data = await proyectosService.getById(
        parseInt(proyectoId), 
        { token: session.backend_tokens.access_token }
      );
      setProyecto(data);
      setFormData({
        nombre: data.nombre
      });
      
      // Cargar distribuciones del proyecto
      await loadDistribuciones(parseInt(proyectoId));
    } catch (err: any) {
      const errorMsg = err.message || 'Error al cargar el proyecto';
      setError(errorMsg);
      toast.error(errorMsg);
      console.error('Error cargando proyecto:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadDistribuciones = async (id: number) => {
    if (!session?.backend_tokens?.access_token) return;

    try {
      setLoadingStats(true);
      const [allDistribuciones, allRegistros] = await Promise.all([
        distribucionesService.getAll({ token: session.backend_tokens.access_token }),
        registrosService.getAll({ token: session.backend_tokens.access_token })
      ]);
      
      // Filtrar distribuciones del proyecto
      const proyectoDistribuciones = allDistribuciones.filter(d => d.proyecto.id === id);
      setDistribuciones(proyectoDistribuciones);
      
      // Filtrar registros de perfiles asociados al proyecto
      const perfilesIds = proyectoDistribuciones.map(d => d.perfil.id);
      const proyectoRegistros = allRegistros.filter(r => perfilesIds.includes(r.perfil.id));
      setRegistros(proyectoRegistros);
    } catch (err: any) {
      console.error('Error cargando distribuciones:', err);
    } finally {
      setLoadingStats(false);
    }
  };

  // Calcular horas del mes actual
  const calcularHorasMesActual = (): number => {
    const now = new Date();
    const mesActual = now.getMonth();
    const anioActual = now.getFullYear();
    const diasEnMes = new Date(anioActual, mesActual + 1, 0).getDate();
    
    let horasTotales = 0;
    
    distribuciones.forEach(dist => {
      const fechaInicio = new Date(dist.fechaInicio);
      const fechaFin = new Date(dist.fechaFin);
      const inicioMes = new Date(anioActual, mesActual, 1);
      const finMes = new Date(anioActual, mesActual + 1, 0);
      
      // Verificar si la distribución está activa durante el mes actual
      if (fechaFin >= inicioMes && fechaInicio <= finMes) {
        // Calcular días activos en el mes
        const inicio = fechaInicio > inicioMes ? fechaInicio : inicioMes;
        const fin = fechaFin < finMes ? fechaFin : finMes;
        
        const diasActivos = Math.ceil((fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)) + 1;
        const horasDisponibles = diasActivos * 8;
        const horasAsignadas = (horasDisponibles * dist.porcentaje) / 100;
        
        horasTotales += horasAsignadas;
      }
    });
    
    return Math.round(horasTotales * 100) / 100;
  };

  // Calcular datos para la gráfica anual
  const calcularDatosAnuales = () => {
    const now = new Date();
    const anioActual = now.getFullYear();
    const meses = [
      'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
      'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
    ];
    
    return meses.map((nombre, index) => {
      const inicioMes = new Date(anioActual, index, 1);
      const finMes = new Date(anioActual, index + 1, 0);
      
      let horasMes = 0;
      
      distribuciones.forEach(dist => {
        const fechaInicio = new Date(dist.fechaInicio);
        const fechaFin = new Date(dist.fechaFin);
        
        if (fechaFin >= inicioMes && fechaInicio <= finMes) {
          const inicio = fechaInicio > inicioMes ? fechaInicio : inicioMes;
          const fin = fechaFin < finMes ? fechaFin : finMes;
          
          const diasActivos = Math.ceil((fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)) + 1;
          const horasDisponibles = diasActivos * 8;
          const horasAsignadas = (horasDisponibles * dist.porcentaje) / 100;
          
          horasMes += horasAsignadas;
        }
      });
      
      return {
        mes: nombre,
        horas: Math.round(horasMes * 100) / 100
      };
    });
  };

  // Obtener trabajadores únicos
  const obtenerTrabajadores = () => {
    const trabajadoresMap = new Map();
    distribuciones.forEach(dist => {
      if (!trabajadoresMap.has(dist.perfil.id)) {
        trabajadoresMap.set(dist.perfil.id, dist.perfil.nombre);
      }
    });
    return trabajadoresMap.size;
  };

  // Calcular dinero invertido en el mes actual
  const calcularDineroMesActual = (): number => {
    const now = new Date();
    const mesActual = now.getMonth();
    const anioActual = now.getFullYear();
    const inicioMes = new Date(anioActual, mesActual, 1);
    const finMes = new Date(anioActual, mesActual + 1, 0);
    
    let dineroTotal = 0;
    
    // Obtener perfiles únicos del proyecto
    const perfilesDelProyecto = new Map<number, { nombre: string; distribuciones: Distribucion[] }>();
    distribuciones.forEach(dist => {
      if (!perfilesDelProyecto.has(dist.perfil.id)) {
        perfilesDelProyecto.set(dist.perfil.id, { nombre: dist.perfil.nombre, distribuciones: [] });
      }
      perfilesDelProyecto.get(dist.perfil.id)!.distribuciones.push(dist);
    });
    
    // Por cada perfil, calcular su costo en el mes
    perfilesDelProyecto.forEach((data, perfilId) => {
      // Buscar registros del perfil en el mes actual
      const registrosMes = registros.filter(r => {
        if (r.perfil.id !== perfilId) return false;
        const fechaInicio = new Date(r.fechaInicio);
        const fechaFin = new Date(r.fechaFin);
        return fechaFin >= inicioMes && fechaInicio <= finMes;
      });
      
      if (registrosMes.length > 0) {
        // Usar el registro más reciente para obtener el costo
        const registroReciente = registrosMes.sort((a, b) => 
          new Date(b.fechaInicio).getTime() - new Date(a.fechaInicio).getTime()
        )[0];
        
        const costoHora = (registroReciente.devengado + registroReciente.aportacion) / registroReciente.horas;
        
        // Calcular horas del perfil asignadas al proyecto este mes
        data.distribuciones.forEach(dist => {
          const fechaInicio = new Date(dist.fechaInicio);
          const fechaFin = new Date(dist.fechaFin);
          
          if (fechaFin >= inicioMes && fechaInicio <= finMes) {
            const inicio = fechaInicio > inicioMes ? fechaInicio : inicioMes;
            const fin = fechaFin < finMes ? fechaFin : finMes;
            
            const diasActivos = Math.ceil((fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)) + 1;
            const horasDisponibles = diasActivos * 8;
            const horasAsignadas = (horasDisponibles * dist.porcentaje) / 100;
            
            dineroTotal += horasAsignadas * costoHora;
          }
        });
      }
    });
    
    return Math.round(dineroTotal * 100) / 100;
  };

  // Calcular datos de dinero para la gráfica anual
  const calcularDatosDineroAnuales = () => {
    const now = new Date();
    const anioActual = now.getFullYear();
    const meses = [
      'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
      'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
    ];
    
    return meses.map((nombre, index) => {
      const inicioMes = new Date(anioActual, index, 1);
      const finMes = new Date(anioActual, index + 1, 0);
      
      let dineroMes = 0;
      
      // Obtener perfiles únicos del proyecto
      const perfilesDelProyecto = new Map<number, { nombre: string; distribuciones: Distribucion[] }>();
      distribuciones.forEach(dist => {
        if (!perfilesDelProyecto.has(dist.perfil.id)) {
          perfilesDelProyecto.set(dist.perfil.id, { nombre: dist.perfil.nombre, distribuciones: [] });
        }
        perfilesDelProyecto.get(dist.perfil.id)!.distribuciones.push(dist);
      });
      
      // Por cada perfil, calcular su costo en el mes
      perfilesDelProyecto.forEach((data, perfilId) => {
        // Buscar registros del perfil en el mes
        const registrosMes = registros.filter(r => {
          if (r.perfil.id !== perfilId) return false;
          const fechaInicio = new Date(r.fechaInicio);
          const fechaFin = new Date(r.fechaFin);
          return fechaFin >= inicioMes && fechaInicio <= finMes;
        });
        
        if (registrosMes.length > 0) {
          const registroReciente = registrosMes.sort((a, b) => 
            new Date(b.fechaInicio).getTime() - new Date(a.fechaInicio).getTime()
          )[0];
          
          const costoHora = (registroReciente.devengado + registroReciente.aportacion) / registroReciente.horas;
          
          // Calcular horas del perfil asignadas al proyecto en el mes
          data.distribuciones.forEach(dist => {
            const fechaInicio = new Date(dist.fechaInicio);
            const fechaFin = new Date(dist.fechaFin);
            
            if (fechaFin >= inicioMes && fechaInicio <= finMes) {
              const inicio = fechaInicio > inicioMes ? fechaInicio : inicioMes;
              const fin = fechaFin < finMes ? fechaFin : finMes;
              
              const diasActivos = Math.ceil((fin.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)) + 1;
              const horasDisponibles = diasActivos * 8;
              const horasAsignadas = (horasDisponibles * dist.porcentaje) / 100;
              
              dineroMes += horasAsignadas * costoHora;
            }
          });
        }
      });
      
      return {
        mes: nombre,
        dinero: Math.round(dineroMes * 100) / 100
      };
    });
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancel = () => {
    if (proyectoId === 'nuevo') {
      router.push('/gestion/proyectos');
    } else {
      setIsEditing(false);
      // Restaurar datos originales
      if (proyecto) {
        setFormData({
          nombre: proyecto.nombre
        });
      }
    }
  };

  const handleSave = async () => {
    if (!session?.backend_tokens?.access_token) return;

    // Validación básica
    if (!formData.nombre.trim()) {
      toast.error('El nombre es obligatorio');
      return;
    }

    try {
      setSaving(true);
      const token = session.backend_tokens.access_token;

      if (proyectoId === 'nuevo') {
        // Crear nuevo proyecto
        const newProyecto = await proyectosService.create(formData, { token });
        toast.success('Proyecto creado correctamente');
        router.push(`/gestion/proyectos/${newProyecto.id}`);
      } else {
        // Actualizar proyecto existente
        const updatedProyecto = await proyectosService.update(
          parseInt(proyectoId),
          formData,
          { token }
        );
        setProyecto(updatedProyecto);
        setIsEditing(false);
        toast.success('Proyecto actualizado correctamente');
      }
    } catch (err: any) {
      const errorMsg = err.message || 'Error al guardar el proyecto';
      toast.error(errorMsg);
      console.error('Error guardando proyecto:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!session?.backend_tokens?.access_token || proyectoId === 'nuevo') return;

    if (!confirm('¿Estás seguro de que quieres eliminar este proyecto? Esta acción no se puede deshacer.')) {
      return;
    }

    try {
      setSaving(true);
      await proyectosService.delete(
        parseInt(proyectoId),
        { token: session.backend_tokens.access_token }
      );
      toast.success('Proyecto eliminado correctamente');
      router.push('/gestion/proyectos');
    } catch (err: any) {
      const errorMsg = err.message || 'Error al eliminar el proyecto';
      toast.error(errorMsg);
      console.error('Error eliminando proyecto:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center">
          <FolderOpen className="w-8 h-8 mr-3 text-blue-600" /> 
          {proyectoId === 'nuevo' ? 'Nuevo Proyecto' : `Proyecto #${proyectoId}`}
        </h1>
        <Link 
          href="/gestion/proyectos" 
          className="flex items-center text-sm text-gray-600 hover:text-blue-600 transition"
        >
          <ArrowLeft size={16} className="mr-1" /> Volver al Listado
        </Link>
      </div>

      {/* Estado de carga */}
      {loading && (
        <div className="bg-white rounded-lg shadow-xl p-12 flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
          <p className="text-gray-600">Cargando proyecto...</p>
        </div>
      )}

      {/* Estado de error */}
      {error && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-600 font-semibold mb-2">Error al cargar el proyecto</p>
          <p className="text-red-500 text-sm mb-4">{error}</p>
          <button
            onClick={loadProyecto}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Estadísticas del proyecto */}
      {!loading && !error && proyecto && proyectoId !== 'nuevo' && (
        <>
          {/* Switch para alternar entre vistas */}
          <div className="bg-white rounded-lg shadow-md p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className={`text-sm font-medium transition ${vistaActual === 'horas' ? 'text-blue-600' : 'text-gray-500'}`}>
                Horas
              </span>
              <button
                onClick={() => setVistaActual(vistaActual === 'horas' ? 'dinero' : 'horas')}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                  vistaActual === 'dinero' ? 'bg-green-600' : 'bg-blue-600'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    vistaActual === 'dinero' ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className={`text-sm font-medium transition ${vistaActual === 'dinero' ? 'text-green-600' : 'text-gray-500'}`}>
                Inversión (€)
              </span>
            </div>
            <p className="text-xs text-gray-500">
              {vistaActual === 'horas' ? 'Visualizando horas asignadas' : 'Visualizando inversión económica'}
            </p>
          </div>

          {/* Vista de Horas */}
          {vistaActual === 'horas' && (
            <>
              {/* Tarjetas de métricas - Horas */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Horas mes actual */}
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-xl p-6 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-blue-100 text-sm font-medium">Horas Asignadas Este Mes</p>
                      <p className="text-3xl font-bold mt-2">
                        {loadingStats ? (
                          <Loader2 className="w-8 h-8 animate-spin" />
                        ) : (
                          calcularHorasMesActual().toFixed(1)
                        )}
                      </p>
                      <p className="text-blue-100 text-xs mt-1">
                        {new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
                      </p>
                    </div>
                    <Clock className="w-12 h-12 text-blue-200 opacity-80" />
                  </div>
                </div>

                {/* Trabajadores asignados */}
                <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-xl p-6 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-green-100 text-sm font-medium">Trabajadores Asignados</p>
                      <p className="text-3xl font-bold mt-2">
                        {loadingStats ? (
                          <Loader2 className="w-8 h-8 animate-spin" />
                        ) : (
                          obtenerTrabajadores()
                        )}
                      </p>
                      <p className="text-green-100 text-xs mt-1">Perfiles únicos</p>
                    </div>
                    <Users className="w-12 h-12 text-green-200 opacity-80" />
                  </div>
                </div>

                {/* Total distribuciones */}
                <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-xl p-6 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-purple-100 text-sm font-medium">Distribuciones Activas</p>
                      <p className="text-3xl font-bold mt-2">
                        {loadingStats ? (
                          <Loader2 className="w-8 h-8 animate-spin" />
                        ) : (
                          distribuciones.length
                        )}
                      </p>
                      <p className="text-purple-100 text-xs mt-1">Asignaciones totales</p>
                    </div>
                    <TrendingUp className="w-12 h-12 text-purple-200 opacity-80" />
                  </div>
                </div>
              </div>

              {/* Gráfica anual de horas */}
              <div className="bg-white rounded-lg shadow-xl p-6">
                <div className="flex items-center gap-2 mb-6">
                  <BarChart3 className="w-6 h-6 text-blue-600" />
                  <h2 className="text-xl font-semibold text-gray-700">
                    Horas Asignadas por Mes ({new Date().getFullYear()})
                  </h2>
                </div>
                
                {loadingStats ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                    <span className="ml-3 text-gray-600">Calculando estadísticas...</span>
                  </div>
                ) : distribuciones.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <BarChart3 className="w-16 h-16 mx-auto mb-3 text-gray-300" />
                    <p>No hay distribuciones para mostrar estadísticas</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={calcularDatosAnuales()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="mes" />
                      <YAxis label={{ value: 'Horas', angle: -90, position: 'insideLeft' }} />
                      <Tooltip 
                        formatter={(value: number) => [`${value.toFixed(1)} horas`, 'Horas asignadas']}
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '8px' }}
                      />
                      <Legend />
                      <Bar dataKey="horas" fill="#3b82f6" name="Horas" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </>
          )}

          {/* Vista de Dinero */}
          {vistaActual === 'dinero' && (
            <>
              {/* Tarjetas de métricas - Dinero */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Dinero invertido este mes */}
                <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-xl p-6 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-green-100 text-sm font-medium">Inversión Este Mes</p>
                      <p className="text-3xl font-bold mt-2">
                        {loadingStats ? (
                          <Loader2 className="w-8 h-8 animate-spin" />
                        ) : (
                          `€${calcularDineroMesActual().toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        )}
                      </p>
                      <p className="text-green-100 text-xs mt-1">
                        {new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })}
                      </p>
                    </div>
                    <Euro className="w-12 h-12 text-green-200 opacity-80" />
                  </div>
                </div>

                {/* Trabajadores asignados */}
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-xl p-6 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-blue-100 text-sm font-medium">Trabajadores Asignados</p>
                      <p className="text-3xl font-bold mt-2">
                        {loadingStats ? (
                          <Loader2 className="w-8 h-8 animate-spin" />
                        ) : (
                          obtenerTrabajadores()
                        )}
                      </p>
                      <p className="text-blue-100 text-xs mt-1">Perfiles únicos</p>
                    </div>
                    <Users className="w-12 h-12 text-blue-200 opacity-80" />
                  </div>
                </div>

                {/* Total distribuciones */}
                <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg shadow-xl p-6 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-purple-100 text-sm font-medium">Distribuciones Activas</p>
                      <p className="text-3xl font-bold mt-2">
                        {loadingStats ? (
                          <Loader2 className="w-8 h-8 animate-spin" />
                        ) : (
                          distribuciones.length
                        )}
                      </p>
                      <p className="text-purple-100 text-xs mt-1">Asignaciones totales</p>
                    </div>
                    <TrendingUp className="w-12 h-12 text-purple-200 opacity-80" />
                  </div>
                </div>
              </div>

              {/* Gráfica anual de dinero */}
              <div className="bg-white rounded-lg shadow-xl p-6">
                <div className="flex items-center gap-2 mb-6">
                  <BarChart3 className="w-6 h-6 text-green-600" />
                  <h2 className="text-xl font-semibold text-gray-700">
                    Inversión por Mes ({new Date().getFullYear()})
                  </h2>
                </div>
                
                {loadingStats ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-10 h-10 text-green-600 animate-spin" />
                    <span className="ml-3 text-gray-600">Calculando estadísticas...</span>
                  </div>
                ) : distribuciones.length === 0 || registros.length === 0 ? (
                  <div className="text-center py-12 text-gray-500">
                    <BarChart3 className="w-16 h-16 mx-auto mb-3 text-gray-300" />
                    <p>No hay datos suficientes para mostrar estadísticas de inversión</p>
                    {registros.length === 0 && <p className="text-xs mt-2">Se requieren registros de nómina para calcular costos</p>}
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={calcularDatosDineroAnuales()}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="mes" />
                      <YAxis label={{ value: 'Euros (€)', angle: -90, position: 'insideLeft' }} />
                      <Tooltip 
                        formatter={(value: number) => [`€${value.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 'Inversión']}
                        contentStyle={{ backgroundColor: '#fff', border: '1px solid #ddd', borderRadius: '8px' }}
                      />
                      <Legend />
                      <Bar dataKey="dinero" fill="#10b981" name="Inversión (€)" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </>
          )}
        </>
      )}

      {/* Formulario de proyecto */}
      {!loading && !error && (proyectoId === 'nuevo' || proyecto) && (
        <div className="bg-white p-6 rounded-lg shadow-xl space-y-6">
          <div className="flex justify-between items-center border-b pb-3 mb-4">
            <h2 className="text-xl font-semibold text-gray-700">
              {proyectoId === 'nuevo' ? 'Crear Proyecto' : isEditing ? 'Editar Proyecto' : 'Información del Proyecto'}
            </h2>
            {!isEditing && proyectoId !== 'nuevo' && (
              <div className="flex gap-2">
                <CanEdit>
                  <button
                    onClick={handleEdit}
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
                  >
                    <Edit size={16} />
                    Editar
                  </button>
                </CanEdit>
                <CanDelete>
                  <button
                    onClick={handleDelete}
                    disabled={saving}
                    className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                    Eliminar
                  </button>
                </CanDelete>
              </div>
            )}
          </div>

          {/* Vista de solo lectura */}
          {!isEditing && proyecto && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">ID</label>
                <p className="text-gray-900 font-semibold">#{proyecto.id}</p>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-600 mb-1">Nombre del Proyecto</label>
                <p className="text-gray-900 font-semibold">{proyecto.nombre}</p>
              </div>
            </div>
          )}

          {/* Formulario de edición/creación */}
          {isEditing && (
            <div className="space-y-4">
              <div>
                <label htmlFor="nombre" className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre del Proyecto <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="nombre"
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ej: Desarrollo Plataforma X"
                  disabled={saving}
                />
                <p className="text-xs text-gray-500 mt-1">Nombre descriptivo del proyecto</p>
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <button
                  onClick={handleSave}
                  disabled={saving}
                  className="flex items-center gap-2 bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <>
                      <Loader2 size={16} className="animate-spin" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      Guardar
                    </>
                  )}
                </button>
                <button
                  onClick={handleCancel}
                  disabled={saving}
                  className="flex items-center gap-2 bg-gray-500 text-white px-6 py-2 rounded-lg hover:bg-gray-600 transition disabled:opacity-50"
                >
                  <X size={16} />
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      
    </div>
  );
};

export default ProyectoDetailPage;
