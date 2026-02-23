'use client';

import React, { useEffect, useState } from 'react';
import { User, ArrowLeft, Loader2, Edit, Save, X, Trash2, Calendar, FolderOpen, TrendingUp } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { perfilesService } from '@/app/services/perfiles.service';
import { distribucionesService } from '@/app/services/distribuciones.service';
import { Perfil } from '@/app/types/perfil.types';
import { Distribucion } from '@/app/types/distribucion.types';
import { toast } from 'react-hot-toast';
import { usePermissions } from '@/app/hooks/usePermissions';
import { CanEdit, CanDelete } from '@/app/components/Auth/CanDo';

const PerfilDetailPage: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const perfilId = params.id as string;
  const { data: session, status } = useSession();
  const { canEdit, canDelete } = usePermissions();
  
  const [perfil, setPerfil] = useState<Perfil | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(perfilId === 'nuevo');
  const [saving, setSaving] = useState(false);
  const [distribuciones, setDistribuciones] = useState<Distribucion[]>([]);
  const [loadingDistribuciones, setLoadingDistribuciones] = useState(false);
  
  // Formulario
  const [formData, setFormData] = useState({
    nombre: '',
    dni: '',
    tipoDocumento: 'DNI' as 'DNI' | 'NIE' | 'Pasaporte'
  });

  // Cargar perfil cuando la sesión esté lista
  useEffect(() => {
    if (status === 'authenticated' && session?.backend_tokens?.access_token) {
      if (perfilId !== 'nuevo') {
        loadPerfil();
      } else {
        setLoading(false);
      }
    } else if (status === 'unauthenticated') {
      setError('Debes iniciar sesión');
      setLoading(false);
    }
  }, [session, status, perfilId]);

  const loadPerfil = async () => {
    if (!session?.backend_tokens?.access_token) return;

    try {
      setLoading(true);
      setError(null);
      const data = await perfilesService.getById(
        parseInt(perfilId), 
        { token: session.backend_tokens.access_token }
      );
      setPerfil(data);
      setFormData({
        nombre: data.nombre,
        dni: data.dni,
        tipoDocumento: data.tipoDocumento || 'DNI'
      });
      
      // Cargar distribuciones asociadas
      await loadDistribuciones(parseInt(perfilId));
    } catch (err: any) {
      const errorMsg = err.message || 'Error al cargar el perfil';
      setError(errorMsg);
      toast.error(errorMsg);
      console.error('Error cargando perfil:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadDistribuciones = async (id: number) => {
    if (!session?.backend_tokens?.access_token) return;

    try {
      setLoadingDistribuciones(true);
      const allDistribuciones = await distribucionesService.getAll({ token: session.backend_tokens.access_token });
      
      // Filtrar distribuciones del perfil y ordenar de más reciente a más antigua
      const perfilDistribuciones = allDistribuciones
        .filter(d => d.perfil.id === id)
        .sort((a, b) => new Date(b.fechaInicio).getTime() - new Date(a.fechaInicio).getTime());
      
      setDistribuciones(perfilDistribuciones);
    } catch (err: any) {
      console.error('Error cargando distribuciones:', err);
      // No mostramos error aquí para no interrumpir la UX principal
    } finally {
      setLoadingDistribuciones(false);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleCancel = () => {
    if (perfilId === 'nuevo') {
      router.push('/gestion/perfiles');
    } else {
      setIsEditing(false);
      // Restaurar datos originales
      if (perfil) {
        setFormData({
          nombre: perfil.nombre,
          dni: perfil.dni,
          tipoDocumento: perfil.tipoDocumento || 'DNI'
        });
      }
    }
  };

  const handleSave = async () => {
    if (!session?.backend_tokens?.access_token) return;

    // Validación básica
    if (!formData.nombre.trim() || !formData.dni.trim()) {
      toast.error('Nombre y documento son obligatorios');
      return;
    }

    // Validar formato según tipo de documento
    if (formData.tipoDocumento === 'DNI') {
      const dniRegex = /^[0-9]{8}[A-Z]$/;
      if (!dniRegex.test(formData.dni)) {
        toast.error('DNI debe tener 8 números seguidos de una letra mayúscula (Ej: 12345678A)');
        return;
      }
    } else if (formData.tipoDocumento === 'NIE') {
      const nieRegex = /^[XYZ][0-9]{7}[A-Z]$/;
      if (!nieRegex.test(formData.dni)) {
        toast.error('NIE debe empezar con X, Y o Z, seguido de 7 números y una letra (Ej: X1234567A)');
        return;
      }
    }
    // Para Pasaporte no validamos formato específico ya que varía por país

    try {
      setSaving(true);
      const token = session.backend_tokens.access_token;

      if (perfilId === 'nuevo') {
        // Crear nuevo perfil
        const newPerfil = await perfilesService.create(formData, { token });
        toast.success('Perfil creado correctamente');
        router.push(`/gestion/perfiles/${newPerfil.id}`);
      } else {
        // Actualizar perfil existente
        const updatedPerfil = await perfilesService.update(
          parseInt(perfilId),
          formData,
          { token }
        );
        setPerfil(updatedPerfil);
        setIsEditing(false);
        toast.success('Perfil actualizado correctamente');
      }
    } catch (err: any) {
      const errorMsg = err.message || 'Error al guardar el perfil';
      toast.error(errorMsg);
      console.error('Error guardando perfil:', err);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!session?.backend_tokens?.access_token || perfilId === 'nuevo') return;

    if (!confirm('¿Estás seguro de que quieres eliminar este perfil? Esta acción no se puede deshacer.')) {
      return;
    }

    try {
      setSaving(true);
      await perfilesService.delete(
        parseInt(perfilId),
        { token: session.backend_tokens.access_token }
      );
      toast.success('Perfil eliminado correctamente');
      router.push('/gestion/perfiles');
    } catch (err: any) {
      const errorMsg = err.message || 'Error al eliminar el perfil';
      toast.error(errorMsg);
      console.error('Error eliminando perfil:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900 flex items-center">
          <User className="w-8 h-8 mr-3 text-blue-600" /> 
          {perfilId === 'nuevo' ? 'Nuevo Perfil' : (perfil ? perfil.nombre : 'Detalle de Perfil')}
        </h1>
        <Link 
          href="/gestion/perfiles" 
          className="flex items-center text-sm text-gray-600 hover:text-blue-600 transition"
        >
          <ArrowLeft size={16} className="mr-1" /> Volver al Listado
        </Link>
      </div>

      {/* Estado de carga */}
      {loading && (
        <div className="bg-white rounded-lg shadow-xl p-12 flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mb-4" />
          <p className="text-gray-600">Cargando perfil...</p>
        </div>
      )}

      {/* Estado de error */}
      {error && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 text-center">
          <p className="text-red-600 font-semibold mb-2">Error al cargar el perfil</p>
          <p className="text-red-500 text-sm mb-4">{error}</p>
          <button
            onClick={loadPerfil}
            className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* Formulario de perfil */}
      {!loading && !error && (perfilId === 'nuevo' || perfil) && (
        <div className="bg-white p-6 rounded-lg shadow-xl space-y-6">
          <div className="flex justify-between items-center border-b pb-3 mb-4">
            <h2 className="text-xl font-semibold text-gray-700">
              {perfilId === 'nuevo' ? 'Crear Perfil' : isEditing ? 'Editar Perfil' : 'Información del Perfil'}
            </h2>
            {!isEditing && perfilId !== 'nuevo' && (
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
          {!isEditing && perfil && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">ID</label>
                <p className="text-gray-900 font-semibold">#{perfil.id}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-600 mb-1">Tipo de Documento</label>
                <p className="text-gray-900 font-semibold">{perfil.tipoDocumento || 'DNI'}</p>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-600 mb-1">
                  {perfil.tipoDocumento || 'DNI'}
                </label>
                <p className="text-gray-900 font-semibold">{perfil.dni}</p>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-600 mb-1">Nombre Completo</label>
                <p className="text-gray-900 font-semibold">{perfil.nombre}</p>
              </div>
            </div>
          )}

          {/* Formulario de edición/creación */}
          {isEditing && (
            <div className="space-y-4">
              <div>
                <label htmlFor="nombre" className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre Completo <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="nombre"
                  value={formData.nombre}
                  onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ej: GARCÍA LÓPEZ, MARÍA"
                  disabled={saving}
                />
                <p className="text-xs text-gray-500 mt-1">Formato: APELLIDOS, NOMBRE en mayúsculas</p>
              </div>

              <div>
                <label htmlFor="tipoDocumento" className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo de Documento <span className="text-red-500">*</span>
                </label>
                <select
                  id="tipoDocumento"
                  value={formData.tipoDocumento}
                  onChange={(e) => setFormData({ ...formData, tipoDocumento: e.target.value as 'DNI' | 'NIE' | 'Pasaporte', dni: '' })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  disabled={saving}
                >
                  <option value="DNI">DNI (Documento Nacional de Identidad)</option>
                  <option value="NIE">NIE (Número de Identidad de Extranjero)</option>
                  <option value="Pasaporte">Pasaporte</option>
                </select>
              </div>

              <div>
                <label htmlFor="dni" className="block text-sm font-medium text-gray-700 mb-1">
                  {formData.tipoDocumento} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="dni"
                  value={formData.dni}
                  onChange={(e) => setFormData({ ...formData, dni: e.target.value.toUpperCase() })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder={
                    formData.tipoDocumento === 'DNI' ? 'Ej: 12345678A' :
                    formData.tipoDocumento === 'NIE' ? 'Ej: X1234567A' :
                    'Ej: ABC123456'
                  }
                  maxLength={formData.tipoDocumento === 'Pasaporte' ? 20 : 9}
                  disabled={saving}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {formData.tipoDocumento === 'DNI' && '8 números seguidos de una letra mayúscula'}
                  {formData.tipoDocumento === 'NIE' && 'X, Y o Z seguido de 7 números y una letra mayúscula'}
                  {formData.tipoDocumento === 'Pasaporte' && 'Número de pasaporte (formato varía según país)'}
                </p>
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

      {/* Distribuciones asociadas */}
      {!loading && !error && perfil && perfilId !== 'nuevo' && (
        <div className="bg-white p-6 rounded-lg shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b pb-3">
            <h2 className="text-xl font-semibold text-gray-700 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-600" />
              Distribuciones Asociadas
            </h2>
            <span className="text-sm text-gray-500">
              {distribuciones.length} {distribuciones.length === 1 ? 'distribución' : 'distribuciones'}
            </span>
          </div>

          {loadingDistribuciones && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              <span className="ml-2 text-gray-600">Cargando distribuciones...</span>
            </div>
          )}

          {!loadingDistribuciones && distribuciones.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <TrendingUp className="w-12 h-12 mx-auto mb-2 text-gray-300" />
              <p>No hay distribuciones asociadas a este perfil</p>
            </div>
          )}

          {!loadingDistribuciones && distribuciones.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Proyecto
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Fecha Inicio
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Fecha Fin
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Porcentaje
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Estado
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {distribuciones.map((dist) => (
                    <tr key={dist.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center">
                          <FolderOpen className="w-4 h-4 text-blue-500 mr-2" />
                          <span className="text-sm font-medium text-gray-900">{dist.proyecto.nombre}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center text-sm text-gray-600">
                          <Calendar className="w-4 h-4 mr-1 text-gray-400" />
                          {new Date(dist.fechaInicio).toLocaleDateString('es-ES')}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center text-sm text-gray-600">
                          <Calendar className="w-4 h-4 mr-1 text-gray-400" />
                          {new Date(dist.fechaFin).toLocaleDateString('es-ES')}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {dist.porcentaje}%
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          dist.estado === 'nuevo' 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {dist.estado === 'nuevo' ? 'Nuevo' : 'Antiguo'}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right text-sm">
                        <Link
                          href={`/gestion/distribuciones/${dist.id}`}
                          className="text-blue-600 hover:text-blue-900 font-medium"
                        >
                          Ver Detalle →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      
    </div>
  );
};

export default PerfilDetailPage;