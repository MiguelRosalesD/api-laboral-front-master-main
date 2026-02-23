// Servicio para operaciones de cálculos
import { api } from '../lib/api';
import { ResultadoConsulta, ResultadoPorcentajeLibre, CalculosQueryParams } from '../types/calculos.types';

interface ServiceOptions {
  token?: string;
}

export const calculosService = {
  /**
   * Obtiene el desglose de nóminas por perfil -> mes -> proyecto
   */
  getDesglose: async (params: CalculosQueryParams, options?: ServiceOptions): Promise<ResultadoConsulta> => {
    const queryParams = new URLSearchParams();
    
    queryParams.append('fechaInicio', params.fechaInicio);
    queryParams.append('fechaFin', params.fechaFin);
    queryParams.append('tipoDato', params.tipoDato);
    
    if (params.perfiles) queryParams.append('perfiles', params.perfiles);
    if (params.proyectos) queryParams.append('proyectos', params.proyectos);
    if (params.empresas) queryParams.append('empresas', params.empresas);
    if (params.contratacion) queryParams.append('contratacion', params.contratacion);
    
    return api.get<ResultadoConsulta>(`/calculos/desglose?${queryParams.toString()}`, { token: options?.token });
  },

  /**
   * Obtiene el porcentaje libre y horas sin asignar de un perfil
   */
  getPorcentajeLibre: async (
    perfilId: number,
    fechaInicio: string,
    fechaFin: string,
    options?: ServiceOptions
  ): Promise<ResultadoPorcentajeLibre> => {
    const queryParams = new URLSearchParams();
    
    queryParams.append('fechaInicio', fechaInicio);
    queryParams.append('fechaFin', fechaFin);
    queryParams.append('perfiles', perfilId.toString());
    queryParams.append('tipoDato', 'real'); // Valor requerido pero no usado en este endpoint
    
    return api.get<ResultadoPorcentajeLibre>(`/calculos/porcentaje-libre?${queryParams.toString()}`, { token: options?.token });
  },
};
