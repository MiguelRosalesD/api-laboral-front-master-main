// app/(dashboard)/gestion/registros/[id]/page.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ArrowLeft, Save, Trash2, Loader2 } from 'lucide-react';
import { registrosService } from '@/app/services/registros.service';
import { perfilesService } from '@/app/services/perfiles.service';
import { Registro, CreateRegistroDto, UpdateRegistroDto } from '@/app/types/registro.types';
import { Perfil } from '@/app/types/perfil.types';
import toast from 'react-hot-toast';
import { CanDelete } from '@/app/components/Auth/CanDo';

const RegistroDetailPage: React.FC = () => {
  const router = useRouter();
  const params = useParams();
  const { data: session } = useSession();
  const registroId = params.id === 'nuevo' ? null : Number(params.id);

  const [loading, setLoading] = useState(true);
  const [perfiles, setPerfiles] = useState<Perfil[]>([]);
  const [searchPerfil, setSearchPerfil] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [bruto, setBruto] = useState(0); // Bruto para cálculos de estimación
  const [formData, setFormData] = useState<CreateRegistroDto>({
    id_perfil: 0,
    tipoDato: 'real',
    devengado: 0,
    aportacion: 0,
    horas: 1800,
    fechaInicio: '',
    fechaFin: '',
    empresa: 'DLTCode',
    multiplicadorInferior: 0.32,
    multiplicadorSuperior: 0.34,
  });

  useEffect(() => {
    loadData();
  }, [registroId, session]);

  const loadData = async () => {
    try {
      setLoading(true);
      const token = (session as any)?.backend_tokens?.access_token;

      // Cargar perfiles para el selector
      const perfilesData = await perfilesService.getAll({ token });
      setPerfiles(perfilesData);

      // Si es edición, cargar el registro
      if (registroId) {
        const registro = await registrosService.getById(registroId, { token });
        const perfilActual = perfilesData.find(p => p.id === registro.perfil.id);
        if (perfilActual) {
          setSearchPerfil(`${perfilActual.nombre} - ${perfilActual.dni}`);
        }
        setFormData({
          id_perfil: registro.perfil.id,
          tipoDato: registro.tipoDato,
          devengado: registro.devengado,
          aportacion: registro.aportacion,
          horas: registro.horas,
          fechaInicio: registro.fechaInicio.split('T')[0],
          fechaFin: registro.fechaFin.split('T')[0],
          empresa: registro.empresa,
          multiplicadorInferior: registro.multiplicadorInferior,
          multiplicadorSuperior: registro.multiplicadorSuperior,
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
    const numericFields = ['devengado', 'aportacion', 'horas', 'multiplicadorInferior', 'multiplicadorSuperior', 'id_perfil'];
    const newValue = numericFields.includes(name) ? Number(value) : value;
    
    setFormData(prev => ({
      ...prev,
      [name]: newValue
    }));
  };

  const handleBrutoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBruto(Number(e.target.value));
  };

  // Efecto para calcular automáticamente devengado y aportación en estimaciones
  useEffect(() => {
    if (formData.tipoDato === 'estimacion' && bruto > 0 && formData.horas > 0) {
      let aportacion: number;
      
      if (formData.horas >= 150) {
        // Horas >= 150: usar multiplicador inferior
        aportacion = bruto * formData.multiplicadorInferior;
      } else {
        // Horas < 150: usar multiplicador superior
        aportacion = bruto * formData.multiplicadorSuperior;
      }
      
      const devengado = bruto - aportacion;
      
      setFormData(prev => ({
        ...prev,
        aportacion: Number(aportacion.toFixed(2)),
        devengado: Number(devengado.toFixed(2))
      }));
    }
  }, [formData.tipoDato, bruto, formData.horas, formData.multiplicadorInferior, formData.multiplicadorSuperior]);

  // Filtrar perfiles según búsqueda y ordenar alfabéticamente
  const filteredPerfiles = perfiles
    .filter(p => 
      p.nombre.toLowerCase().includes(searchPerfil.toLowerCase()) ||
      p.dni.toLowerCase().includes(searchPerfil.toLowerCase())
    )
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  const handleSelectPerfil = (perfil: Perfil) => {
    setFormData(prev => ({ ...prev, id_perfil: perfil.id }));
    setSearchPerfil(`${perfil.nombre} - ${perfil.dni}`);
    setShowSuggestions(false);
  };

  const handleSearchPerfilChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchPerfil(e.target.value);
    setShowSuggestions(true);
    if (!e.target.value) {
      setFormData(prev => ({ ...prev, id_perfil: 0 }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.id_perfil) {
      toast.error('Debes seleccionar un perfil');
      return;
    }

    if (new Date(formData.fechaInicio) > new Date(formData.fechaFin)) {
      toast.error('La fecha de inicio no puede ser posterior a la fecha de fin');
      return;
    }

    try {
      const token = (session as any)?.backend_tokens?.access_token;

      if (registroId) {
        await registrosService.update(registroId, formData as UpdateRegistroDto, { token });
        toast.success('Registro actualizado correctamente');
      } else {
        await registrosService.create(formData, { token });
        toast.success('Registro creado correctamente');
      }
      router.push('/gestion/registros');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al guardar el registro';
      toast.error(errorMessage);
    }
  };

  const handleDelete = async () => {
    if (!registroId) return;
    if (!confirm('¿Estás seguro de eliminar este registro?')) return;

    try {
      const token = (session as any)?.backend_tokens?.access_token;
      await registrosService.delete(registroId, { token });
      toast.success('Registro eliminado correctamente');
      router.push('/gestion/registros');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error al eliminar el registro';
      toast.error(errorMessage);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">
          {registroId ? 'Editar Registro' : 'Crear Registro'}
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
          {registroId ? 'Editar Registro' : 'Crear Registro'}
        </h1>
        <button
          onClick={() => router.push('/gestion/registros')}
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
            onFocus={() => setShowSuggestions(true)}
            placeholder="Buscar por nombre o DNI..."
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            required
          />
          
          {/* Lista de sugerencias */}
          {showSuggestions && searchPerfil && filteredPerfiles.length > 0 && (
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
          {showSuggestions && searchPerfil && filteredPerfiles.length === 0 && (
            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-md shadow-lg p-4 text-center text-gray-500">
              No se encontraron perfiles
            </div>
          )}
        </div>

        {/* Tipo de Dato */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Tipo de Dato *
          </label>
          <select
            name="tipoDato"
            value={formData.tipoDato}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            required
          >
            <option value="real">Real</option>
            <option value="estimacion">Estimación</option>
          </select>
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

        {/* Valores económicos - Condicional según tipo de dato */}
        {formData.tipoDato === 'real' ? (
          // TIPO REAL: Campos manuales de Bruto, Devengado, Aportación y Horas
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bruto (€) *
              </label>
              <input
                type="number"
                value={bruto}
                onChange={handleBrutoChange}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Horas *
              </label>
              <input
                type="number"
                name="horas"
                value={formData.horas}
                onChange={handleChange}
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Devengado (€) *
              </label>
              <input
                type="number"
                name="devengado"
                value={formData.devengado}
                onChange={handleChange}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Aportación (€) *
              </label>
              <input
                type="number"
                name="aportacion"
                value={formData.aportacion}
                onChange={handleChange}
                step="0.01"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                required
              />
            </div>
          </div>
        ) : (
          // TIPO ESTIMACIÓN: Bruto, Horas, Multiplicadores -> Cálculo automático
          <div className="space-y-4">
            {/* Bruto y Horas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Bruto (€) *
                </label>
                <input
                  type="number"
                  value={bruto}
                  onChange={handleBrutoChange}
                  step="0.01"
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Horas *
                </label>
                <input
                  type="number"
                  name="horas"
                  value={formData.horas}
                  onChange={handleChange}
                  min="0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
            </div>

            {/* Multiplicadores */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Multiplicador Inferior (Horas ≥ 150) *
                </label>
                <input
                  type="number"
                  name="multiplicadorInferior"
                  value={formData.multiplicadorInferior}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  max="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Multiplicador Superior (Horas &lt; 150) *
                </label>
                <input
                  type="number"
                  name="multiplicadorSuperior"
                  value={formData.multiplicadorSuperior}
                  onChange={handleChange}
                  step="0.01"
                  min="0"
                  max="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
            </div>

            {/* Valores calculados (readonly) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Aportación Calculada (€)
                </label>
                <input
                  type="number"
                  value={formData.aportacion}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-700 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Devengado Calculado (€)
                </label>
                <input
                  type="number"
                  value={formData.devengado}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-100 text-gray-700 cursor-not-allowed"
                />
              </div>
            </div>
          </div>
        )}

        {/* Empresa */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Empresa *
          </label>
          <select
            name="empresa"
            value={formData.empresa}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white"
            required
          >
            <option value="DLTCode">DLTCode</option>
            <option value="CorrectaDigital">CorrectaDigital</option>
          </select>
        </div>

        {/* Botones de acción */}
        <div className="flex justify-between pt-4">
          <button
            type="submit"
            className="flex items-center px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <Save size={20} className="mr-2" />
            {registroId ? 'Guardar Cambios' : 'Crear Registro'}
          </button>

          {registroId && (
            <CanDelete>
              <button
                type="button"
                onClick={handleDelete}
                className="flex items-center px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
              >
                <Trash2 size={20} className="mr-2" />
                Eliminar
              </button>
            </CanDelete>
          )}
        </div>
      </form>
    </div>
  );
};

export default RegistroDetailPage;
