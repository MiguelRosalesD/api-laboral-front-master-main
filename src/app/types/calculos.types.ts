// Tipos TypeScript para los resultados de cálculos

export interface ResultadoProyecto {
  proyecto: string;
  devengado: number;
  aportacion: number;
  horas: number;
  empresa: string;
  tipoContratacion: 'antiguo' | 'nuevo' | 'sin estado';
}

export interface ResultadoMes {
  mes: string; // YYYY-MM
  proyectos: ResultadoProyecto[];
  totalDevengado: number;
  totalAportacion: number;
  totalHoras: number;
}

export interface ResultadoPerfil {
  perfil: string;
  meses: ResultadoMes[];
  totalDevengado: number;
  totalAportacion: number;
  totalHoras: number;
}

export interface ResultadoConsulta {
  perfiles: ResultadoPerfil[];
  totalGlobal: {
    devengado: number;
    aportacion: number;
    horas: number;
  };
}

export interface ResultadoPorcentajeLibre {
  perfilId: number;
  porcentajeMinimoLibre: number;
  horasSinAsignar: number;
}

export interface CalculosQueryParams {
  fechaInicio: string; // YYYY-MM-DD
  fechaFin: string; // YYYY-MM-DD
  tipoDato: 'real' | 'estimacion' | 'mixta';
  perfiles?: string; // IDs separados por coma: "1,2,3"
  proyectos?: string; // IDs separados por coma: "1,2,3"
  empresas?: string; // Nombres separados por coma: "EmpresaX,EmpresaY"
  contratacion?: string; // Tipos separados por coma: "antiguo,nuevo"
}
