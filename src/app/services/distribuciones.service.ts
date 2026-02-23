// Servicio para operaciones CRUD de Distribuciones
import { api } from '../lib/api';
import { Distribucion, CreateDistribucionDto, UpdateDistribucionDto } from '../types/distribucion.types';

interface ServiceOptions {
  token?: string;
}

export const distribucionesService = {
  /**
   * Obtiene todas las distribuciones
   */
  getAll: async (options?: ServiceOptions): Promise<Distribucion[]> => {
    return api.get<Distribucion[]>('/distribuciones', { token: options?.token });
  },

  /**
   * Obtiene una distribución por ID
   */
  getById: async (id: number, options?: ServiceOptions): Promise<Distribucion> => {
    return api.get<Distribucion>(`/distribuciones/${id}`, { token: options?.token });
  },

  /**
   * Crea una nueva distribución
   */
  create: async (data: CreateDistribucionDto, options?: ServiceOptions): Promise<Distribucion> => {
    return api.post<Distribucion>('/distribuciones', data, { token: options?.token });
  },

  /**
   * Actualiza una distribución existente
   */
  update: async (id: number, data: UpdateDistribucionDto, options?: ServiceOptions): Promise<Distribucion> => {
    return api.patch<Distribucion>(`/distribuciones/${id}`, data, { token: options?.token });
  },

  /**
   * Elimina una distribución
   */
  delete: async (id: number, options?: ServiceOptions): Promise<void> => {
    return api.delete<void>(`/distribuciones/${id}`, { token: options?.token });
  },

  /**
   * Obtiene distribuciones de un perfil en un rango de fechas
   */
  getByPerfilAndDateRange: async (
    perfilId: number,
    fechaInicio: string,
    fechaFin: string,
    options?: ServiceOptions
  ): Promise<Distribucion[]> => {
    // Nota: Este endpoint no está explícito en el controller, pero el service lo tiene
    // Si no existe en el backend, tendrás que filtrarlo en el frontend
    const allDistribuciones = await api.get<Distribucion[]>('/distribuciones', { token: options?.token });
    
    // Filtrado manual si el backend no tiene el endpoint específico
    return allDistribuciones.filter(d => {
      if (d.perfil.id !== perfilId) return false;
      const inicio = new Date(fechaInicio);
      const fin = new Date(fechaFin);
      const dInicio = new Date(d.fechaInicio);
      const dFin = new Date(d.fechaFin);
      // Verificar si hay solapamiento
      return !(dFin < inicio || dInicio > fin);
    });
  },
};
