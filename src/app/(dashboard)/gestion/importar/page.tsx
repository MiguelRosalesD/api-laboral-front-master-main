// app/(dashboard)/gestion/importar/page.tsx
'use client';

import React, { useState } from 'react';
import { useSession } from 'next-auth/react';
import { Upload, AlertTriangle, CheckCircle, FileText, X, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';
import { importService } from '@/app/services/import.service';

const ImportarExcelPage: React.FC = () => {
  const { data: session } = useSession();
  
  const [file, setFile] = useState<File | null>(null);
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [empresa, setEmpresa] = useState<'DLTCode' | 'CorrectaDigital'>('DLTCode');
  const [isLoading, setIsLoading] = useState(false);
  const [resultMessage, setResultMessage] = useState<{ type: 'success' | 'error'; message: string; details?: any } | null>(null);
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      const selectedFile = event.target.files[0];
      
      // Validar tipo de archivo (solo xls o xlsx)
      if (!selectedFile.name.match(/\.(xls|xlsx)$/)) {
        toast.error("Solo se permiten archivos Excel (.xls o .xlsx)");
        setFile(null);
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!file) {
      toast.error('Por favor, selecciona un archivo para importar.');
      return;
    }
    
    if (!fechaInicio || !fechaFin) {
      toast.error('Por favor, ingresa las fechas de inicio y fin.');
      return;
    }
    
    if (new Date(fechaInicio) > new Date(fechaFin)) {
      toast.error('La fecha de inicio no puede ser posterior a la fecha de fin.');
      return;
    }

    setIsLoading(true);
    setResultMessage(null);

    try {
      const result = await importService.uploadExcel(
        file,
        fechaInicio,
        fechaFin,
        empresa,
        { token: (session as any)?.backend_tokens?.access_token }
      );

      setResultMessage({
        type: 'success',
        message: `¡Importación exitosa! Se procesaron ${result.totalFilas} registros.`,
        details: result.datos,
      });
      toast.success('Importación completada.');
      setFile(null);
      setFechaInicio('');
      setFechaFin('');
      setEmpresa('DLTCode');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error desconocido al procesar el archivo.';
      setResultMessage({
        type: 'error',
        message: `Error en la importación: ${errorMessage}`,
        details: error,
      });
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      
      <h1 className="text-3xl font-bold text-gray-900 flex items-center">
        <Upload className="w-8 h-8 mr-3 text-blue-600" /> Importación Masiva de Registros
      </h1>
      
      {/* 1. Requisitos y Advertencia */}
      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 rounded-lg shadow-sm">
        <div className="flex items-center">
          <AlertTriangle className="w-5 h-5 text-yellow-600 mr-3" />
          <p className="font-semibold text-yellow-800">Atención: Solo para Administradores</p>
        </div>
        <ul className="mt-2 list-disc list-inside text-sm text-yellow-700 space-y-1">
          <li>El archivo debe ser **formato Excel (.xls o .xlsx)**.</li>
          <li>Asegúrese de que el archivo cumpla con la **plantilla de columnas** requerida (Ej: DNI, Proyecto, Coste, Fecha).</li>
          <li>Esta operación no se puede deshacer.</li>
        </ul>
      </div>

      {/* 2. Formulario de Subida */}
      <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow-xl space-y-6">
        
        {/* Selector de Empresa */}
        <div>
          <label htmlFor="empresa" className="block text-sm font-medium text-gray-700 mb-2">
            Empresa
          </label>
          <select
            id="empresa"
            value={empresa}
            onChange={(e) => setEmpresa(e.target.value as 'DLTCode' | 'CorrectaDigital')}
            disabled={isLoading}
            className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 bg-white"
            required
          >
            <option value="DLTCode">DLTCode</option>
            <option value="CorrectaDigital">CorrectaDigital</option>
          </select>
        </div>

        {/* Campos de Fecha */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="fechaInicio" className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="inline w-4 h-4 mr-1" />
              Fecha de Inicio
            </label>
            <input
              id="fechaInicio"
              type="date"
              value={fechaInicio}
              onChange={(e) => setFechaInicio(e.target.value)}
              disabled={isLoading}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
          
          <div>
            <label htmlFor="fechaFin" className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="inline w-4 h-4 mr-1" />
              Fecha de Fin
            </label>
            <input
              id="fechaFin"
              type="date"
              value={fechaFin}
              onChange={(e) => setFechaFin(e.target.value)}
              disabled={isLoading}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              required
            />
          </div>
        </div>
        
        <div className="space-y-2">
          <div className="relative border-2 border-gray-300 border-dashed rounded-lg p-6 hover:border-blue-500 transition duration-300">
              <input
                  id="file-upload"
                  name="file"
                  type="file"
                  accept=".xls,.xlsx"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={handleFileChange}
                  disabled={isLoading}
              />
              <div className="flex flex-col items-center justify-center text-center pointer-events-none">
                  <FileText className="w-8 h-8 text-gray-400 mb-2" />
                  <p className="text-sm font-medium text-gray-600">
                      {file ? file.name : "Arrastra y suelta tu archivo Excel aquí, o haz clic para seleccionarlo"}
                  </p>
              </div>
          </div>
          {file && (
              <button 
                type="button" 
                onClick={(e) => {
                  e.preventDefault();
                  setFile(null);
                }} 
                className="w-full text-sm text-red-500 hover:text-red-700 flex items-center justify-center py-2 bg-red-50 hover:bg-red-100 rounded-md transition"
              >
                  <X size={14} className="mr-1" /> Quitar archivo seleccionado
              </button>
          )}
        </div>

        <button
          type="submit"
          disabled={!file || !fechaInicio || !fechaFin || isLoading}
          className={`w-full flex items-center justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-base font-medium text-white 
            ${(file && fechaInicio && fechaFin && !isLoading) ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-400 cursor-not-allowed'}
            transition duration-150 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500`}
        >
          {isLoading ? (
            <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          ) : (
            <Upload size={20} className="mr-2" />
          )}
          {isLoading ? 'Procesando archivo...' : 'Iniciar Importación'}
        </button>
      </form>

      {/* 3. Área de Resultados */}
      {resultMessage && (
        <div className={`p-4 rounded-lg ${resultMessage.type === 'success' ? 'bg-green-100 border-green-500' : 'bg-red-100 border-red-500'} border-l-4 shadow-md`}>
          <div className="flex items-center">
            {resultMessage.type === 'success' 
              ? <CheckCircle className="w-6 h-6 text-green-600 mr-3" />
              : <X className="w-6 h-6 text-red-600 mr-3" />}
            <p className={`font-bold ${resultMessage.type === 'success' ? 'text-green-800' : 'text-red-800'}`}>
              {resultMessage.message}
            </p>
          </div>
          {/* Opcionalmente, mostrar detalles técnicos para errores */}
          {resultMessage.type === 'error' && resultMessage.details && (
              <p className="mt-2 text-sm text-red-700">Detalle: {typeof resultMessage.details === 'string' ? resultMessage.details : JSON.stringify(resultMessage.details)}</p>
          )}
        </div>
      )}
    </div>
  );
};

export default ImportarExcelPage;