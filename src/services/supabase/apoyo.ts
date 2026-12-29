import { errorDe, requireSupabase } from './client';

// Lo que ve una cuenta de apoyo (0008_apoyo.sql): solo quienes faltan de pagar, y de ellos solo lo necesario para contactarlos.

export type PorPagar = {
  folio: number;
  /** Responsable del grupo o el corredor */
  nombre: string;
  grupo: string | null;
  corredores: { numero: number; nombre: string }[];
  telefono: string;
  total: number;
  pagarAntesDe: Date;
  /** Ya avisó que pagó; falta que un organizador lo confirme */
  aviso: boolean;
};

type Fila = Omit<PorPagar, 'pagarAntesDe'> & { pagar_antes_de: string };

export async function listarPorPagar(): Promise<PorPagar[]> {
  const { data, error } = await requireSupabase().rpc('faltan_de_pagar');
  if (error) throw errorDe(error);
  // Fecha sin hora (centro de México): se lee a mediodía para no cambiar de día
  return (data as Fila[]).map(({ pagar_antes_de, ...f }) => ({ ...f, corredores: f.corredores ?? [], pagarAntesDe: new Date(`${pagar_antes_de}T12:00:00`) }));
}
