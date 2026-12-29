import type { Acceso } from './auth';
import { ErrorBase, errorDe, requireSupabase } from './client';

// Cuentas del panel (0009_accesos.sql): cada quien crea la suya y una cuenta principal la aprueba.

export type CuentaPanel = { id: string; nombre: string; correo: string; acceso: Acceso; creado: Date };
export type Permiso = 'organizador' | 'apoyo';

const MENSAJES: Record<string, string> = {
  user_already_exists: 'Ese correo ya tiene cuenta. Entra con tu contraseña.',
  email_exists: 'Ese correo ya tiene cuenta. Entra con tu contraseña.',
  weak_password: 'Esa contraseña es muy fácil de adivinar. Usa una más larga, con letras y números.',
  email_address_invalid: 'Ese correo no parece válido. Revísalo.',
  over_request_rate_limit: 'Hubo muchos intentos seguidos. Espera unos minutos y vuelve a intentarlo.',
  over_email_send_rate_limit: 'No pudimos mandar el correo de confirmación. Avisa a Granito de Arena.',
  email_address_not_authorized: 'No pudimos mandar el correo de confirmación. Avisa a Granito de Arena.',
};

/** Crea la cuenta y pide el acceso. 'confirmar': antes de entrar, la persona debe abrir el correo que le llegó. */
export async function crearCuenta(d: { nombre: string; correo: string; contrasena: string; captchaToken?: string }): Promise<'enviada' | 'confirmar'> {
  const { data, error } = await requireSupabase().auth.signUp({
    email: d.correo.trim(),
    password: d.contrasena,
    options: { data: { nombre: d.nombre.trim() }, captchaToken: d.captchaToken },
  });
  if (error) throw new Error(MENSAJES[error.code ?? ''] ?? 'No pudimos crear tu cuenta. Revisa tu conexión e intenta de nuevo.');
  if (!data.session) {
    // Con confirmación por correo, Supabase no dice que ya existía: solo lo deja ver sin identidades
    if (data.user?.identities?.length === 0) throw new Error(MENSAJES.user_already_exists);
    return 'confirmar';
  }
  // Si esto falla la cuenta ya existe: el panel le ofrece pedir el acceso otra vez
  await solicitarAcceso(d.nombre).catch(() => {});
  return 'enviada';
}

export async function solicitarAcceso(nombre: string) {
  const { error } = await requireSupabase().rpc('solicitar_acceso', { nombre });
  // Si mientras tanto ya la aprobaron, no es un error
  if (error && errorDe(error).codigo !== 'ya-tiene-acceso') throw errorDe(error);
}

type Fila = { user_id: string; nombre: string; correo: string; acceso: Acceso; creado: string };

export async function listarAccesos(): Promise<CuentaPanel[]> {
  const { data, error } = await requireSupabase().rpc('listar_accesos');
  if (error) throw errorDe(error);
  return (data as Fila[]).map((f) => ({ id: f.user_id, nombre: f.nombre, correo: f.correo, acceso: f.acceso, creado: new Date(f.creado) }));
}

/** 'ninguno' rechaza una solicitud o quita el acceso. */
export async function cambiarAcceso(cuenta: string, nuevo: Permiso | 'ninguno') {
  const { error } = await requireSupabase().rpc('cambiar_acceso', { cuenta, nuevo });
  if (!error) return;
  const e: ErrorBase = errorDe(error);
  throw new Error(e.codigo === 'no-existe' ? 'Esa cuenta ya no está en la lista. Pulsa Actualizar.' : 'No se pudo cambiar el acceso. Intenta de nuevo.');
}
