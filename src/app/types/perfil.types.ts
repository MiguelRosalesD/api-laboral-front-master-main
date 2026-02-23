// Tipos TypeScript para la entidad Perfil del backend

export type TipoDocumento = 'DNI' | 'NIE' | 'Pasaporte';

export interface Perfil {
  id: number;
  nombre: string;
  dni: string;
  tipoDocumento?: TipoDocumento;
}

export interface CreatePerfilDto {
  nombre: string;
  dni: string;
  tipoDocumento?: TipoDocumento;
}

export interface UpdatePerfilDto {
  nombre?: string;
  dni?: string;
  tipoDocumento?: TipoDocumento;
}
