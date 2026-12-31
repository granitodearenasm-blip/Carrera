import { errorDe, requireSupabase } from './client';

// Números que los organizadores guardan para patrocinadores y alianzas (0010_reservas.sql).

export type Reserva = { numero: number; para: string };

export type DatosReserva = {
  nombre: string;
  edad: string;
  sexo: string;
  categoria: string;
  talla: string;
  correo: string;
  telefono: string;
  emergenciaNombre: string;
  emergenciaTelefono: string;
};

export async function listarReservas(): Promise<Reserva[]> {
  const { data, error } = await requireSupabase().from('reservas').select('numero, para').order('numero');
  if (error) throw errorDe(error);
  return data as Reserva[];
}

const MENSAJES: Record<string, string> = {
  'sin-permiso': 'Tu cuenta no puede hacer este cambio.',
  'fuera-de-rango': 'Alguno de esos números no existe en la carrera.',
  'ya-asignado': 'Ese número ya tiene corredor. Para cambiarlo, cancela primero su inscripción.',
  'no-existe': 'Ese número ya no está reservado. Pulsa Actualizar.',
  'datos-invalidos': 'Revisa los datos: falta alguno o no es válido.',
};

async function llamar<T>(funcion: string, datos: Record<string, unknown>): Promise<T> {
  const { data, error } = await requireSupabase().rpc(funcion, datos);
  if (!error) return data as T;
  const e = errorDe(error);
  if (e.codigo === 'numeros-ocupados') throw new Error(`No se apartó ninguno, porque estos ya están ocupados: ${(e.detalle ?? '').replaceAll(',', ', ')}.`);
  throw new Error(MENSAJES[e.codigo] ?? 'No se guardó. Revisa tu conexión e intenta de nuevo.');
}

export const reservarNumeros = (nums: number[], para: string) => llamar<null>('reservar_numeros', { nums, para });
export const liberarReservas = (nums: number[]) => llamar<null>('liberar_reservas', { nums });
/** Crea la inscripción de cortesía de ese número. Devuelve su folio. */
export const asignarReserva = (n: number, datos: DatosReserva) => llamar<number>('asignar_reserva', { n, datos });
