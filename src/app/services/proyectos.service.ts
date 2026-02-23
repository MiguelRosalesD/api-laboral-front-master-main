// Servicio para operaciones CRUD de Proyectos
import { api } from '../lib/api';
import { Proyecto, CreateProyectoDto, UpdateProyectoDto } from '../types/proyecto.types';

interface ServiceOptions {
  token?: string;
}

export const proyectosService = {
  /**
   * Obtiene todos los proyectos
   */
  getAll: async (options?: ServiceOptions): Promise<Proyecto[]> => {
    return api.get<Proyecto[]>('/proyectos', { token: options?.token });
  },

  /**
   * Obtiene un proyecto por ID
   */
  getById: async (id: number, options?: ServiceOptions): Promise<Proyecto> => {
    return api.get<Proyecto>(`/proyectos/${id}`, { token: options?.token });
  },

  /**
   * Crea un nuevo proyecto (solo ADMIN)
   */
  create: async (data: CreateProyectoDto, options?: ServiceOptions): Promise<Proyecto> => {
    return api.post<Proyecto>('/proyectos', data, { token: options?.token });
  },

  /**
   * Actualiza un proyecto existente (solo ADMIN)
   */
  update: async (id: number, data: UpdateProyectoDto, options?: ServiceOptions): Promise<Proyecto> => {
    return api.put<Proyecto>(`/proyectos/${id}`, data, { token: options?.token });
  },

  /**
   * Elimina un proyecto (solo ADMIN)
   */
  delete: async (id: number, options?: ServiceOptions): Promise<void> => {
    return api.delete<void>(`/proyectos/${id}`, { token: options?.token });
  },
};
