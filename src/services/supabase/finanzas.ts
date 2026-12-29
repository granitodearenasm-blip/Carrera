import { errorDe, requireSupabase } from './client';

// Patrocinios y gastos: solo los organizadores los leen y escriben (reglas de 0003_equipo_finanzas.sql).

export type EstadoPatrocinio = 'comprometido' | 'cobrado';
export type Patrocinio = { id: string; patrocinador: string; monto: number; estado: EstadoPatrocinio; notas: string; creado: Date };
/** `pagado`: pesos que ya se pagaron de ese gasto (de 0 al monto). */
export type Gasto = { id: string; concepto: string; monto: number; pagado: number };

export async function listarPatrocinios(): Promise<Patrocinio[]> {
  const { data, error } = await requireSupabase().from('patrocinios').select('id, patrocinador, monto, estado, notas, creado').order('creado', { ascending: false });
  if (error) throw errorDe(error);
  return (data as (Omit<Patrocinio, 'creado'> & { creado: string })[]).map((f) => ({ ...f, creado: new Date(f.creado) }));
}

export async function agregarPatrocinio(p: { patrocinador: string; monto: number; estado: EstadoPatrocinio; notas: string }) {
  const { error } = await requireSupabase().from('patrocinios').insert({ ...p, patrocinador: p.patrocinador.trim() });
  if (error) throw errorDe(error);
}

export async function cambiarEstadoPatrocinio(id: string, estado: EstadoPatrocinio) {
  const { error } = await requireSupabase().from('patrocinios').update({ estado }).eq('id', id);
  if (error) throw errorDe(error);
}

export async function borrarPatrocinio(id: string) {
  const { error } = await requireSupabase().from('patrocinios').delete().eq('id', id);
  if (error) throw errorDe(error);
}

export async function listarGastos(): Promise<Gasto[]> {
  const { data, error } = await requireSupabase().from('gastos').select('id, concepto, monto, pagado').order('creado', { ascending: false });
  if (error) throw errorDe(error);
  return data as Gasto[];
}

export async function agregarGasto(g: { concepto: string; monto: number }) {
  const { error } = await requireSupabase().from('gastos').insert({ ...g, concepto: g.concepto.trim() });
  if (error) throw errorDe(error);
}

/** Deja anotado cuánto se ha pagado en total de un gasto (no se suma a lo anterior). */
export async function anotarPagado(id: string, pagado: number) {
  const { error } = await requireSupabase().from('gastos').update({ pagado }).eq('id', id);
  if (error) throw errorDe(error);
}

export async function borrarGasto(id: string) {
  const { error } = await requireSupabase().from('gastos').delete().eq('id', id);
  if (error) throw errorDe(error);
}
