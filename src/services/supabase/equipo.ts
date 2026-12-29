import { errorDe, requireSupabase } from './client';

// Los negocios que venden inscripciones con su código. La tabla se llama `equipo` porque antes también había personas
// (el Equipo Hanguk): ya no se dan de alta, pero sus códigos y sus ventas se conservan.

export type TipoVendedor = 'persona' | 'negocio';
export type Miembro = { id: string; tipo: TipoVendedor; nombre: string; codigo: string; activo: boolean; creado: Date };

type FilaMiembro = { id: string; tipo: TipoVendedor; nombre: string; codigo: string; activo: boolean; creado: string };
const comoMiembro = (f: FilaMiembro): Miembro => ({ ...f, creado: new Date(f.creado) });

const COLUMNAS = 'id, tipo, nombre, codigo, activo, creado';

export async function listarEquipo(): Promise<Miembro[]> {
  const { data, error } = await requireSupabase().from('equipo').select(COLUMNAS).order('creado');
  if (error) throw errorDe(error);
  return (data as FilaMiembro[]).map(comoMiembro);
}

/** Da de alta a un negocio. Lanza 'codigo-repetido' si ese código ya lo usa alguien. */
export async function agregarNegocio(nombre: string, codigo: string): Promise<Miembro> {
  const { data, error } = await requireSupabase().from('equipo').insert({ tipo: 'negocio', nombre: nombre.trim(), codigo }).select(COLUMNAS).single();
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

// Con la base del sitio, que puede vivir en una subcarpeta
const raiz = () => `${window.location.origin}${import.meta.env.BASE_URL}`;
/** Link público para invitar: cuenta las inscripciones que lleguen por él. */
export const linkInvitacion = (codigo: string) => `${raiz()}?ref=${codigo}`;
