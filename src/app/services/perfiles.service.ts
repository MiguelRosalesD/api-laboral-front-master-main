// Servicio para operaciones CRUD de Perfiles
import { api } from '../lib/api';
import { Perfil, CreatePerfilDto, UpdatePerfilDto } from '../types/perfil.types';

interface ServiceOptions {
  token?: string;
}

export const perfilesService = {
  /**
   * Obtiene todos los perfiles ordenados por ID
   */
  getAll: async (options?: ServiceOptions): Promise<Perfil[]> => {
    const perfiles = await api.get<Perfil[]>('/perfiles', { token: options?.token });
    return perfiles.sort((a, b) => a.id - b.id);
  },

  /**
   * Obtiene un perfil por ID
   */
  getById: async (id: number, options?: ServiceOptions): Promise<Perfil> => {
    return api.get<Perfil>(`/perfiles/${id}`, { token: options?.token });
  },

  /**
   * Crea un nuevo perfil (solo ADMIN)
   */
  create: async (data: CreatePerfilDto, options?: ServiceOptions): Promise<Perfil> => {
    return api.post<Perfil>('/perfiles', data, { token: options?.token });
  },

  /**
   * Actualiza un perfil existente (solo ADMIN)
   */
  update: async (id: number, data: UpdatePerfilDto, options?: ServiceOptions): Promise<Perfil> => {
    return api.put<Perfil>(`/perfiles/${id}`, data, { token: options?.token });
  },

  /**
   * Elimina un perfil (solo ADMIN)
   */
  delete: async (id: number, options?: ServiceOptions): Promise<void> => {
    return api.delete<void>(`/perfiles/${id}`, { token: options?.token });
  },
};
