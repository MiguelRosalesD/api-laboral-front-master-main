// Tipos TypeScript para la entidad Distribucion del backend

import { Perfil } from './perfil.types';
import { Proyecto } from './proyecto.types';

export interface Distribucion {
  id: number;
  perfil: Perfil;
  proyecto: Proyecto;
  fechaInicio: string; // ISO date string
  fechaFin: string; // ISO date string
  porcentaje: number; // 0-100
  estado: 'antiguo' | 'nuevo';
}

export interface CreateDistribucionDto {
  perfilId: number;
  proyectoId: number;
  fechaInicio: string; // ISO date string (YYYY-MM-DD)
  fechaFin: string; // ISO date string (YYYY-MM-DD)
  porcentaje: number; // 0-100
  estado: 'antiguo' | 'nuevo';
}

export interface UpdateDistribucionDto {
  perfilId?: number;
  proyectoId?: number;
  fechaInicio?: string;
  fechaFin?: string;
  porcentaje?: number;
  estado?: 'antiguo' | 'nuevo';
}
