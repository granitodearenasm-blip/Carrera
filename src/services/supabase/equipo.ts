import { ErrorBase, errorDe, requireSupabase } from './client';
import type { EstadoPago } from './panel';

// Quienes traen inscripciones con su código: el Equipo Hanguk (personas) y los negocios que venden.
// Los organizadores los dan de alta; cada persona del equipo ve sus números con su link privado (función `mi_equipo`, sin datos de contacto).

export type TipoVendedor = 'persona' | 'negocio';
export type Miembro = { id: string; tipo: TipoVendedor; nombre: string; codigo: string; clave: string; activo: boolean; creado: Date };

type FilaMiembro = { id: string; tipo: TipoVendedor; nombre: string; codigo: string; clave: string; activo: boolean; creado: string };
const comoMiembro = (f: FilaMiembro): Miembro => ({ ...f, creado: new Date(f.creado) });

const COLUMNAS = 'id, tipo, nombre, codigo, clave, activo, creado';

export async function listarEquipo(): Promise<Miembro[]> {
  const { data, error } = await requireSupabase().from('equipo').select(COLUMNAS).order('creado');
  if (error) throw errorDe(error);
  return (data as FilaMiembro[]).map(comoMiembro);
}

/** Da de alta a una persona del equipo o a un negocio. Lanza 'codigo-repetido' si ese código ya lo usa alguien. */
export async function agregarMiembro(tipo: TipoVendedor, nombre: string, codigo: string): Promise<Miembro> {
  const { data, error } = await requireSupabase().from('equipo').insert({ tipo, nombre: nombre.trim(), codigo }).select(COLUMNAS).single();
  if (error) throw new Error(error.code === '23505' ? 'codigo-repetido' : 'fallo');
  return comoMiembro(data as FilaMiembro);
}

export async function cambiarActivo(id: string, activo: boolean) {
  const { error } = await requireSupabase().from('equipo').update({ activo }).eq('id', id);
  if (error) throw errorDe(error);
}

/** De quién es un código, o null si no existe o está en pausa. Requiere sesión (la anónima basta). */
export async function validarCodigo(codigo: string): Promise<string | null> {
  const { data, error } = await requireSupabase().rpc('validar_codigo', { codigo });
  if (error) throw errorDe(error);
  return data as string | null;
}

/** Liga la inscripción recién hecha a quien tiene ese código. Reintenta: si se pierde, la venta no se cuenta. */
export async function atribuirInscripcion(inscripcion: string, codigo: string) {
  for (let intento = 1; ; intento++) {
    const { error } = await requireSupabase().rpc('atribuir_inscripcion', { inscripcion, codigo });
    if (!error) return;
    if (intento === 3) throw errorDe(error);
    await new Promise((listo) => setTimeout(listo, intento * 1500));
  }
}

/** Los organizadores corrigen a mano quién vendió una inscripción (null = nadie). */
export async function asignarVendedor(inscripcion: string, equipoId: string | null) {
  const { error } = await requireSupabase().from('inscripciones').update({ equipo_id: equipoId }).eq('id', inscripcion);
  if (error) throw errorDe(error);
}

export type MiInscrito = { nombres: string; corredores: number; estado: EstadoPago; creado: Date };
export type LugarRanking = { nombre: string; corredores: number; yo: boolean };
export type MiEquipo = { nombre: string; codigo: string; inscripciones: MiInscrito[]; ranking: LugarRanking[]; totalCarrera: number };

type FilaMiEquipo = {
  nombre: string;
  codigo: string;
  inscripciones: { nombres: string | null; corredores: number; estado: EstadoPago; creado: string }[];
  ranking: LugarRanking[];
  total_carrera: number;
};

/** Lo que ve un miembro con su link privado. Lanza 'no-encontrado' si la clave no existe o está inactiva. */
export async function consultarMiEquipo(clave: string): Promise<MiEquipo> {
  if (!/^[0-9a-f-]{36}$/i.test(clave)) throw new ErrorBase('no-encontrado');
  const { data, error } = await requireSupabase().rpc('mi_equipo', { clave });
  if (error) throw errorDe(error);
  const d = data as FilaMiEquipo;
  return {
    nombre: d.nombre,
    codigo: d.codigo,
    inscripciones: d.inscripciones.map((i) => ({ nombres: i.nombres ?? '', corredores: Number(i.corredores), estado: i.estado, creado: new Date(i.creado) })),
    ranking: d.ranking.map((r) => ({ ...r, corredores: Number(r.corredores) })),
    totalCarrera: Number(d.total_carrera),
  };
}

// Links de cada miembro (con la base del sitio, que puede vivir en una subcarpeta)
const raiz = () => `${window.location.origin}${import.meta.env.BASE_URL}`;
/** Link público para invitar: cuenta las inscripciones que lleguen por él. */
export const linkInvitacion = (codigo: string) => `${raiz()}?ref=${codigo}`;
/** Link privado del miembro para ver sus números. No se comparte. */
export const linkPrivado = (clave: string) => `${raiz()}equipo/${clave}`;
