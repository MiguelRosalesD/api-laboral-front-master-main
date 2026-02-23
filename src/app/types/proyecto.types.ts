// Tipos TypeScript para la entidad Proyecto del backend

export interface Proyecto {
  id: number;
  nombre: string;
}

export interface CreateProyectoDto {
  nombre: string;
}

export interface UpdateProyectoDto {
  nombre?: string;
}
