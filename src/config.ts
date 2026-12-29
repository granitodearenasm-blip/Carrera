/* ==========================================================================
   ✏️ CONFIGURACIÓN — CAMBIA AQUÍ PRECIOS, CATEGORÍAS, TALLAS, NÚMEROS, SEDE Y CONEXIÓN
   Después de cambiar algo, vuelve a generar el sitio con `npm run build`.
   ⚠️ Precio, rango de números, reservados y minutos de apartado también viven en la base de datos
   (tabla `ajustes` de Supabase): si los cambias aquí, cámbialos allá (ver docs/data-model.md).
   La conexión a Supabase NO va aquí: va en las variables VITE_SUPABASE_* (ver .env.example).
   ========================================================================== */
export const CONFIG = {
  nombreCarrera: 'HANGUK RUN 한국 2027',

  // ✏️ Fecha y hora EXACTA de la salida (cuenta regresiva y fechas de la página). -06:00 = hora del centro de México.
  salida: '2027-02-07T07:00:00-06:00',
  // ✏️ Fecha de cierre de inscripciones (una semana antes de la carrera), como se muestra en la página.
  //    Vacío = todavía por confirmar (la página lo muestra como pendiente).
  cierreInscripciones: '31 de enero',

  /* Sección "Lo que regresa a la comunidad":
     true  → muestra también los compromisos marcados "por confirmar" (para revisarlos).
     false → muestra SOLO los confirmados. ✏️ Ponlo en false antes de publicar. */
  mostrarPorConfirmar: true,

  // Categorías / distancias y su precio por corredor (MXN)
  categorias: [
    { id: '3K', nombre: '3K · Ruta Jeju', precio: 350 },
    { id: '5K', nombre: '5K · Ruta Seúl', precio: 350 },
    { id: '10K', nombre: '10K · Ruta Busan', precio: 350 },
  ],

  // Tallas de playera (unisex)
  tallas: ['S', 'M', 'L', 'XL'],
  sexos: ['Femenino', 'Masculino'],

  edadMinima: 12,
  edadMaxima: 90,

  // Corredores por inscripción (1 = individual; 2 o más = grupo)
  corredoresMaximo: 20,
  // Descuento por tamaño del grupo: actualmente SIN descuento.
  // Para activarlo, por ejemplo: [{ desde: 5, porcentaje: 10 }, { desde: 10, porcentaje: 15 }]
  descuentosGrupo: [] as { desde: number; porcentaje: number }[],

  /* 📝 CARTA RESPONSIVA (consentimiento informado y uso de imagen)
     Cada corredor la acepta al inscribirse y la base de datos guarda cuándo y qué versión.
     👉 Si cambias el texto, cambia también la versión (por ejemplo, la fecha del cambio) y la de la
        base de datos: update public.ajustes set version_responsiva = '…'; en el SQL Editor.
        Mientras no coincidan, nadie se puede inscribir. */
  responsiva: {
    version: '2026-12-22',
    declaraciones: [
      'Estoy en buen estado de salud y en condiciones físicas para correr la distancia que elegí. Tengo la condición para hacer ejercicio y no tengo restricciones médicas que me lo impidan.',
      'Participo de forma voluntaria y bajo mi propio riesgo. Conozco los riesgos de una carrera en la calle (caídas, lesiones, deshidratación, problemas del corazón) y me detendré si me siento mal.',
      'Deslindo de toda responsabilidad al comité organizador, a Granito de Arena, a la sede, a los patrocinadores y a las autoridades por cualquier lesión, accidente o daño que sufra antes, durante o después del evento.',
      'Autorizo, sin pago de por medio, el uso de mi imagen en fotos y videos del evento para las publicaciones de los organizadores y patrocinadores: redes sociales, sitio web y material de difusión.',
    ],
  },

  /* 💳 PAGO: por transferencia o en efectivo (sin tarjeta)
     Al inscribirse, la persona ve esta cuenta con su folio como concepto. Después reporta su pago en
     /mi-inscripcion y un organizador lo marca como pagado en el panel al revisarlo.
     👉 WhatsApp (opcional, para dudas): 52 + 10 dígitos, sin espacios ni "+". Vacío = no se muestra. */
  pago: {
    banco: 'BBVA',
    clabe: '012650015441587670',
    titular: 'Angélica García Morales',
    efectivo: 'en nuestros puntos de venta autorizados',
    whatsapp: '',
    diasParaPagar: 4,
  },

  /* 🏪 PUNTOS DE VENTA AUTORIZADOS: inscripción en persona y pago en efectivo
     ✏️ Para agregar otro, copia el renglón. Se muestran en «Inscríbete en persona», en las instrucciones de pago y en las preguntas frecuentes. */
  puntosVenta: [{ nombre: 'Atelier Haus', direccion: 'Libertad Ote. 3012, Col. Los Dicios, 74080 San Martín Texmelucan de Labastida, Pue.' }] as PuntoVenta[],

  /* 🔢 NÚMEROS DE CORREDOR (cada participante elige el suyo)
     Si cambias el rango o los reservados, cámbialos también en la tabla `ajustes` de Supabase. */
  numeros: {
    minimo: 1,
    maximo: 700,
    reservados: [] as number[], // ejemplo: [1, 2, 3, 100]
  },

  /* ⏱ APARTADO TEMPORAL (como asientos de cine)
     Si lo cambias, cámbialo también en la tabla `ajustes` de Supabase. */
  apartado: {
    minutos: 6,
  },

  /* 🏛 SEDE
     autorizada: true → la sección agradece al museo; false → muestra el aviso "sujeta a autorización".
     ✏️ fotos: copia las imágenes a public/img/ y agrégalas aquí. Mientras la lista esté vacía, la galería no aparece.
        La primera foto se muestra en grande. */
  sede: {
    nombre: 'Museo Hacienda San Cristóbal Polaxtla',
    fundacion: 'Fundación Cultural Antonio Haghenbeck y de la Lama',
    // ✏️ Logo de la fundación (public/img/patrocinadores/, fondo transparente): se muestra en grande en la sección de la sede.
    logoFundacion: 'fundacion-haghenbeck.webp',
    autorizada: true,
    lat: 19.272663,
    lng: -98.437736,
    // ✏️ Recorrido de las salas y colecciones el día de la carrera. Lo cobra el museo, no la inscripción.
    recorrido: { desde: '11:00 a. m.', costo: 50 },
    fotos: [
      { src: 'polaxtla-fachada.jpg', alt: 'Fachada de la hacienda con su galería de vidrio, palmeras y jardín', pie: 'La fachada y el jardín' },
      { src: 'polaxtla-patio.jpg', alt: 'Patio empedrado con corredores de columnas y un árbol grande', pie: 'El patio y sus corredores' },
      { src: 'polaxtla-escultura.jpg', alt: 'Escultura clásica de mármol frente a las columnas de la entrada', pie: 'Esculturas en la entrada' },
    ] as { src: string; alt: string; pie?: string }[],
  },

  /* 🤝 PATROCINADORES
     nivel: 'platino' (logo más grande, va primero), 'oro', 'plata' o 'bronce'.
     logo: archivo en public/img/patrocinadores/ con fondo transparente; se muestra en un solo color (silueta), sobre un dorsal marino.
     fueraDeCupo: true para un plan especial que se ve como su nivel pero no le quita lugar.
     Si un nivel tiene lugar libre se muestra UN recuadro "Tu marca aquí" (nunca cuántos quedan). */
  patrocinadores: [
    {
      nombre: 'Trellum',
      nivel: 'platino',
      logo: 'trellum.svg',
      url: 'https://trellum.io',
    },
    {
      nombre: 'Mundo E',
      nivel: 'platino',
      logo: 'mundo-e-color.svg',
      url: 'https://maps.app.goo.gl/SowCMT7BndcV9TKZA',
    },
    {
      nombre: 'Colegio Renacimiento',
      nivel: 'platino',
      logo: 'colegio-renacimiento.webp',
      url: 'https://www.facebook.com/share/1K9ey9Enku/',
    },
    { nombre: 'Monokroma', nivel: 'plata', logo: 'monokroma-logo.png', url: 'https://www.instagram.com/monokroma_sm/' },
    // Plan especial de patrocinio: se muestran como Plata, pero no ocupan uno de sus lugares
    { nombre: 'Rescate Táctico', nivel: 'plata', logo: 'rescate-tactico.webp', url: 'https://www.tiktok.com/@rescate.tactico', fueraDeCupo: true },
    { nombre: 'Atelier Haus', nivel: 'plata', logo: 'atelier-haus.webp', url: 'https://www.instagram.com/atelierhaus.pue', fueraDeCupo: true },
    { nombre: 'Ferchis', nivel: 'bronce', logo: 'ferchis-rosa.webp', url: 'https://www.instagram.com/ferchiscrepas/' },
    { nombre: 'Distribuidora CIPP', nivel: 'bronce', logo: 'cipp.webp', url: 'https://www.facebook.com/share/19ZynLA1rw/' },
    { nombre: 'Cafetería AlfonsoZ', nivel: 'bronce', logo: 'alfonsoz.webp', url: 'https://www.instagram.com/cafeteria.alfonsoz' },
  ] as Patrocinador[],

  patrocinio: {
    // ✏️ Cuántos lugares hay en cada nivel (los ocupados se restan solos). No se publica: solo decide si aparece "Tu marca aquí".
    lugares: { platino: 3, oro: 3, plata: 4, bronce: 6 } as Record<NivelPatrocinio, number>,
  },

  /* ✈️ VIAJE Y EQUIPO HANGUK (solo se ve en el panel y en la página de cada miembro del equipo) */
  viaje: {
    // ✏️ Cuántos jóvenes viajan a Corea: lo recaudado (menos gastos) se reparte en partes iguales.
    viajeros: 10,
    // ✏️ Lo que cuesta el viaje de cada uno, en pesos. null = todavía por confirmar (no se muestra lo que falta).
    costoPorViajero: 35000 as number | null,
  },
  equipo: {
    // ✏️ Insignias que gana un miembro al llegar a estos corredores inscritos con su link.
    insignias: [5, 10, 25, 50],
    // ✏️ Mensaje que comparte cada miembro por WhatsApp junto con su link.
    mensaje: '¡Corre conmigo el HANGUK RUN! 3K, 5K o 10K el 7 de febrero en El Moral. Cada inscripción ayuda a que jóvenes de Texmelucan viajen a Corea:',
  },
};
/* ======================== FIN DE CONFIGURACIÓN ======================== */

export type PuntoVenta = { nombre: string; direccion: string };
export type NivelPatrocinio = 'platino' | 'oro' | 'plata' | 'bronce';
export type Patrocinador = { nombre: string; nivel: NivelPatrocinio; logo: string; url?: string; fueraDeCupo?: boolean };

export const EMAIL = 'granitodearena.sm@gmail.com';
export const INSTAGRAM_URL = 'https://www.instagram.com/granitodearena.sm/';
export const FACEBOOK_URL = 'https://www.facebook.com/profile.php?id=100075559972420';
