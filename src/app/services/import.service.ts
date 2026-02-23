// Servicio para importación de archivos Excel
import { api } from '../lib/api';

interface ImportExcelDto {
  fechaInicio: string; // YYYY-MM-DD
  fechaFin: string; // YYYY-MM-DD
}

interface ImportResponse {
  message: string;
  totalFilas: number;
  datos: any[];
}

interface ServiceOptions {
  token?: string;
}

export const importService = {
  /**
   * Importa un archivo Excel con registros (solo ADMIN)
   * @param file - Archivo Excel (.xls o .xlsx)
   * @param fechaInicio - Fecha de inicio para todos los registros (YYYY-MM-DD)
   * @param fechaFin - Fecha de fin para todos los registros (YYYY-MM-DD)
   * @param empresa - Empresa asignada a los registros ('DLTCode' | 'CorrectaDigital')
   * @param options - Opciones adicionales (token JWT)
   */
  uploadExcel: async (
    file: File,
    fechaInicio: string,
    fechaFin: string,
    empresa: 'DLTCode' | 'CorrectaDigital',
    options?: ServiceOptions
  ): Promise<ImportResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('fechaInicio', fechaInicio);
    formData.append('fechaFin', fechaFin);
    formData.append('empresa', empresa);

    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    const url = `${API_URL}/import/excel`;

    const headers: HeadersInit = {};
    if (options?.token) {
      headers['Authorization'] = `Bearer ${options.token}`;
    }

    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
    }

    return response.json();
  },
};
