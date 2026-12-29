import { CONFIG } from '../../config';
import { pesos } from '../../shared/format';

// ✏️ Preguntas frecuentes. Las respuestas toman precio, plazos y edades de CONFIG para no contradecirse.
// `pendiente`: dato que Granito de Arena aún debe confirmar (se muestra como "Por confirmar").

export type Pregunta = { pregunta: string; respuesta: string; pendiente?: string };

const precio = pesos(CONFIG.categorias[0]?.precio ?? 0);
const dias = CONFIG.pago.diasParaPagar;
const puntos = CONFIG.puntosVenta.map((p) => `${p.nombre} (${p.direccion.replace(/\.$/, '')})`).join('; ');

export const PREGUNTAS: Pregunta[] = [
  {
    pregunta: '¿Cuánto cuesta y qué incluye?',
    respuesta: `${precio} por corredor en cualquier distancia. Incluye tu número con tu nombre, playera oficial dry-fit, una tote bag con sorpresas de algunos patrocinadores, medalla al cruzar la meta, hidratación en la ruta y un snack de fruta al finalizar.`,
  },
  {
    pregunta: '¿Puedo inscribirme en persona?',
    respuesta: `Sí, en nuestros puntos de venta autorizados: ${puntos}. Lleva los datos de cada corredor, un contacto de emergencia y el pago en efectivo.`,
  },
  {
    pregunta: '¿Cómo y cuándo pago?',
    respuesta: `Primero te inscribes y apartas tu número; no pagas nada en la página. Después tienes ${dias} días para pagar por transferencia a ${CONFIG.pago.banco}, CLABE ${CONFIG.pago.clabe} a nombre de ${CONFIG.pago.titular}, con tu folio como concepto, o en efectivo ${CONFIG.pago.efectivo}: ${puntos}. No aceptamos tarjeta.`,
  },
  {
    pregunta: '¿Cómo sé que recibieron mi pago?',
    respuesta:
      'En «Mi inscripción» (al pie de la página) escribes tu folio y tu correo, nos dejas la referencia de tu transferencia o nos avisas que pagaste en efectivo, y ahí mismo ves cuando lo confirmamos.',
  },
  {
    pregunta: '¿Mi número de verdad queda apartado?',
    respuesta: `Sí. Al tocarlo queda reservado para ti ${CONFIG.apartado.minutos} minutos mientras llenas tus datos, y al confirmar ya es tuyo: nadie más puede elegirlo. El tablero se actualiza en tiempo real.`,
  },
  {
    pregunta: '¿Qué pasa si no pago a tiempo?',
    respuesta: `Si en ${dias} días no recibimos tu pago ni tu aviso de pago en «Mi inscripción», el número se libera en automático para otra persona. Si necesitas más tiempo, escríbenos antes de que venza el plazo.`,
  },
  {
    pregunta: '¿Pueden correr menores de edad?',
    respuesta: `Sí, desde los ${CONFIG.edadMinima} años. Quienes tengan menos de 18 necesitan la autorización de su madre, padre o tutor.`,
  },
  {
    pregunta: '¿Puedo inscribir a mi familia o a mi equipo?',
    respuesta: `Sí, hasta ${CONFIG.corredoresMaximo} personas en una sola inscripción. Cada quien elige su distancia, su talla y su número, y una sola persona queda como responsable del grupo.`,
  },
  {
    pregunta: '¿Hay reembolsos? ¿Puedo cambiar de distancia o de talla?',
    respuesta:
      'Tu inscripción es un donativo para la delegación, por eso no hay reembolsos. Los cambios de distancia o de talla dependen de la disponibilidad: escríbenos y lo revisamos.',
  },
  {
    pregunta: '¿Dónde y cuándo recojo mi kit?',
    respuesta: 'Unos días antes de la carrera. Lleva tu confirmación y una identificación.',
    pendiente: 'días, horario y lugar de entrega',
  },
  {
    pregunta: '¿Por dónde es la ruta?',
    respuesta: `Todas las distancias salen y llegan al ${CONFIG.sede.nombre} y recorren las calles de El Moral: Adolfo López Mateos, Álvaro Obregón Sur y el Periférico Arco Sur (libramiento), donde la carrera usa el cuerpo norte completo, con un carril para cada sentido. El mapa está en la sección «La carrera». La ruta estará marcada y habrá personal de apoyo.`,
  },
  {
    pregunta: '¿Cómo llego y dónde me estaciono?',
    respuesta: `La salida y la meta están en el ${CONFIG.sede.nombre}, Prol. Ignacio Zaragoza s/n, en San Martín Texmelucan. Habrá estacionamiento el día de la carrera. Llega al menos 45 minutos antes de tu salida.`,
  },
  {
    pregunta: '¿Puedo conocer el museo ese día?',
    respuesta: `Sí. Hay recorrido por las salas y colecciones a partir de las ${CONFIG.sede.recorrido.desde} Cuesta ${pesos(CONFIG.sede.recorrido.costo)} por persona y se paga directamente al museo; no está incluido en tu inscripción.`,
  },
  {
    pregunta: '¿Cómo son los premios?',
    respuesta:
      'Hay 18 ganadores: los tres primeros lugares de cada distancia, en rama femenil y varonil, se reparten $15,000 en efectivo. En 10 km: $2,000, $1,100 y $600; en 5 km: $1,300, $800 y $400; en 3 km: $700, $400 y $200, en cada rama. Se entregan en efectivo presentando identificación oficial.',
  },
  {
    pregunta: '¿Qué hacen con mis datos?',
    respuesta:
      'Los usamos solo para organizar la carrera: confirmar tu inscripción, preparar tu kit y avisar a tu contacto de emergencia si hace falta. Solo los ve el equipo organizador; no se publican ni se comparten.',
  },
];
