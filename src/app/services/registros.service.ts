// Servicio para operaciones CRUD de Registros
import { api } from '../lib/api';
import { Registro, CreateRegistroDto, UpdateRegistroDto } from '../types/registro.types';

interface ServiceOptions {
  token?: string;
}

export const registrosService = {
  /**
   * Obtiene todos los registros
   */
  getAll: async (options?: ServiceOptions): Promise<Registro[]> => {
    return api.get<Registro[]>('/registros', { token: options?.token });
  },

  /**
   * Obtiene un registro por ID
   */
  getById: async (id: number, options?: ServiceOptions): Promise<Registro> => {
    return api.get<Registro>(`/registros/${id}`, { token: options?.token });
  },

  /**
   * Crea un nuevo registro (solo ADMIN)
   */
  create: async (data: CreateRegistroDto, options?: ServiceOptions): Promise<Registro> => {
    return api.post<Registro>('/registros', data, { token: options?.token });
  },

  /**
   * Actualiza un registro existente (solo ADMIN)
   */
  update: async (id: number, data: UpdateRegistroDto, options?: ServiceOptions): Promise<Registro> => {
    return api.put<Registro>(`/registros/${id}`, data, { token: options?.token });
  },

  /**
   * Elimina un registro (solo ADMIN)
   */
  delete: async (id: number, options?: ServiceOptions): Promise<void> => {
    return api.delete<void>(`/registros/${id}`, { token: options?.token });
  },
};
