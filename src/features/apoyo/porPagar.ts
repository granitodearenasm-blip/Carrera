import { CONFIG } from '../../config';
import { fechaLarga, pesos } from '../../shared/format';
import type { PorPagar } from '../../services/supabase/apoyo';

// Cálculos puros del panel de apoyo (con pruebas en porPagar.test.ts).

const dia = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5;

/** Días que quedan para pagar: 0 = vence hoy; negativo = ya venció. */
export const diasRestantes = (p: PorPagar, hoy = new Date()) => dia(p.pagarAntesDe) - dia(hoy);

export function textoPlazo(dias: number): string {
  if (dias < 0) return 'Plazo vencido';
  if (dias === 0) return 'Vence hoy';
  return dias === 1 ? 'Vence mañana' : `Le quedan ${dias} días`;
}

const normalizar = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

/** Busca por nombre, grupo, número, folio o teléfono; sin importar acentos ni mayúsculas. */
export function buscar(lista: PorPagar[], texto: string): PorPagar[] {
  const q = normalizar(texto.trim().replace(/^#/, ''));
  if (!q) return lista;
  return lista.filter((p) =>
    [p.nombre, p.grupo ?? '', String(p.folio), p.telefono, ...p.corredores.flatMap((c) => [String(c.numero), c.nombre])].some((x) => normalizar(x).includes(q)),
  );
}

/** Mensaje de WhatsApp para recordar el pago, con el link donde están la cuenta y los puntos de venta. */
export function recordatorio(p: PorPagar, link: string): string {
  const numeros = p.corredores.map((c) => `#${c.numero}`).join(', ');
  const varios = p.corredores.length > 1;
  const locales = CONFIG.puntosVenta.map((x) => x.nombre).join(', ');
  return [
    `¡Hola, ${p.nombre.split(' ')[0]}! Te escribimos de HANGUK RUN, la carrera de Granito de Arena.`,
    `${varios ? `Los números ${numeros} están apartados` : `Tu número ${numeros} está apartado`} con el folio ${p.folio}. Solo falta el pago de ${pesos(p.total)}, a más tardar el ${fechaLarga(p.pagarAntesDe)}.`,
    `Puedes pagar por transferencia${locales ? ` o en efectivo en ${locales}` : ''}. Aquí están los datos y ahí mismo nos avisas cuando pagues: ${link}`,
  ].join('\n\n');
}
