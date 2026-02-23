// Tipos TypeScript para la entidad Registro del backend

import { Perfil } from './perfil.types';

export interface Registro {
  id: number;
  perfil: Perfil;
  tipoDato: 'real' | 'estimacion';
  devengado: number;
  aportacion: number;
  horas: number;
  fechaInicio: string; // ISO date string
  fechaFin: string; // ISO date string
  empresa: string;
  multiplicadorInferior: number;
  multiplicadorSuperior: number;
}

export interface CreateRegistroDto {
  id_perfil: number;
  tipoDato: 'real' | 'estimacion';
  devengado: number;
  aportacion: number;
  horas: number;
  fechaInicio: string; // ISO date string (YYYY-MM-DD)
  fechaFin: string; // ISO date string (YYYY-MM-DD)
  empresa: string;
  multiplicadorInferior: number;
  multiplicadorSuperior: number;
}

export interface UpdateRegistroDto {
  id_perfil?: number;
  tipoDato?: 'real' | 'estimacion';
  devengado?: number;
  aportacion?: number;
  horas?: number;
  fechaInicio?: string;
  fechaFin?: string;
  empresa?: string;
  multiplicadorInferior?: number;
  multiplicadorSuperior?: number;
}
