import { AsyncChallengeMode } from '../types/academy';

export interface AsyncChallengeQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AsyncChallengeDefinition {
  id: string;
  mode: AsyncChallengeMode;
  title: string;
  subtitle: string;
  timeLimitSec: number | null;
  xpDailyReward: number;
  culicoinsDailyReward: number;
  questions: AsyncChallengeQuestion[];
}

export const ASYNC_MODE_LABELS: Record<AsyncChallengeMode, string> = {
  duel_tecnico: 'Duelo técnico',
  contrarreloj: 'Desafío contrarreloj',
  conocimiento: 'Desafío de conocimiento',
};

export const ASYNC_CHALLENGES: AsyncChallengeDefinition[] = [
  {
    id: 'async-duel-brigada',
    mode: 'duel_tecnico',
    title: 'Duelo Técnico de Estación',
    subtitle: '5 decisiones rápidas sobre puntos de cocción, emulsiones y cortes.',
    timeLimitSec: null,
    xpDailyReward: 25,
    culicoinsDailyReward: 15,
    questions: [
      {
        id: 'ad-1',
        prompt: 'Al preparar un roux claro para bechamel, ¿qué proporción clásica de manteca y harina se utiliza en peso?',
        options: ['Partes iguales (1:1)', '10 partes de harina por 1 de manteca', 'Solo harina con agua fría'],
        correctIndex: 0,
        explanation: 'Un roux equilibrado emplea 50% materia grasa y 50% harina cocida suavemente antes de hidratar.',
      },
      {
        id: 'ad-2',
        prompt: '¿Qué temperatura interna indica que una pechuga de pollo alcanzó cocción segura sin secarse de más?',
        options: ['74 °C en el centro de la pieza', '45 °C apenas tibia', '110 °C durante 30 minutos'],
        correctIndex: 0,
        explanation: '74 °C destruye patógenos de ave manteniendo la humedad jugosa.',
      },
      {
        id: 'ad-3',
        prompt: 'Para que la cebolla comience a caramelizar sus azúcares naturales sin quemarse por fuera:',
        options: [
          'Fuego bajo-medio paciente, pizca de sal y tiempo prolongado',
          'Fuego máximo en sartén seca por 60 segundos',
          'Hervirla en abundante agua sin grasa',
        ],
        correctIndex: 0,
        explanation: 'La caramelización lenta descompone azúcares complejos de forma uniforme sin amargar.',
      },
      {
        id: 'ad-4',
        prompt: '¿Qué corte clásico entrega bastones uniformes de aprox. 3 mm × 3 mm × 5 cm?',
        options: ['Juliana', 'Paisana gruesa', 'Mirepoix rústico'],
        correctIndex: 0,
        explanation: 'La juliana fina asegura cocción pareja en salteados rápidos y guarniciones.',
      },
      {
        id: 'ad-5',
        prompt: 'Al desglasar el fondo oscuro adherido tras sellar carnes, ¿qué líquido NO debes usar si buscas levantar sabores solubles en agua?',
        options: [
          'Aceite neutro puro (no disuelve compuestos hidrosolubles del fondo)',
          'Vino blanco o tinto seco',
          'Caldo caliente o agua',
        ],
        correctIndex: 0,
        explanation: 'Los compuestos caramelizados del fondo son hidrosolubles; requieren vino, caldo o agua.',
      },
    ],
  },
  {
    id: 'async-timed-pase',
    mode: 'contrarreloj',
    title: 'Contrarreloj de Servicio · 45s',
    subtitle: 'Resuelve 4 emergencias de cocina antes de que expire el cronómetro.',
    timeLimitSec: 45,
    xpDailyReward: 30,
    culicoinsDailyReward: 20,
    questions: [
      {
        id: 'at-1',
        prompt: 'Una salsa reducida quedó ligeramente salada al final. ¿Qué acción real ayuda a equilibrarla?',
        options: [
          'Alargar con fondo sin sal o un elemento lácteo/ácido según la receta',
          'Añadir tres cucharadas de azúcar blanca directo',
          'Hervirla 15 minutos más destapada',
        ],
        correctIndex: 0,
        explanation: 'Diluir con base neutra sin sal reduce la concentración sódica real.',
      },
      {
        id: 'at-2',
        prompt: 'La crema de leche que estabas montando empezó a separarse en grumos de manteca:',
        options: [
          'Detener la batidora de inmediato y suavizar con 1–2 cucharadas de crema fría líquida a mano',
          'Seguir batiendo a velocidad máxima 3 minutos',
          'Llevar a hervor directo sobre hornalla',
        ],
        correctIndex: 0,
        explanation: 'Si recién inicia la separación, un poco de crema líquida fría reincorpora la emulsión grasa.',
      },
      {
        id: 'at-3',
        prompt: 'Al freír papas cortadas, salen blandas y aceitosas en el primer intento:',
        options: [
          'El aceite estaba demasiado frío o se cargó demasiada cantidad a la vez',
          'Faltó hervirlas en leche fría antes',
          'El aceite estaba demasiado limpio',
        ],
        correctIndex: 0,
        explanation: 'Sin choque térmico (175–180 °C) no se forma corteza de vapor y el almidón absorbe aceite.',
      },
      {
        id: 'at-4',
        prompt: 'Para cortar albahaca fresca en tiras finas (chiffonade) sin que ennegrezca de golpe:',
        options: [
          'Apilar hojas secas, enrollar suave y cortar limpio una sola vez con cuchillo muy afilado',
          'Machacar repetidamente con cuchillo sin filo sobre tabla húmeda',
          'Escaldar 5 minutos sin enfriar después',
        ],
        correctIndex: 0,
        explanation: 'Un filo limpio evita aplastar paredes celulares y reduce la oxidación enzimática.',
      },
    ],
  },
  {
    id: 'async-science-quiz',
    mode: 'conocimiento',
    title: 'Desafío de Ciencia Gastronómica',
    subtitle: 'Física del calor, proteínas, acidez y estructura de los alimentos.',
    timeLimitSec: null,
    xpDailyReward: 25,
    culicoinsDailyReward: 15,
    questions: [
      {
        id: 'as-1',
        prompt: '¿Qué reacción química ocurre entre aminoácidos y azúcares reductores a partir de ~140 °C en seco?',
        options: [
          'Reacción de Maillard',
          'Gelatinización de pectinas',
          'Fermentación acética',
        ],
        correctIndex: 0,
        explanation: 'La reacción de Maillard crea cientos de compuestos aromáticos tostados y color dorado.',
      },
      {
        id: 'as-2',
        prompt: '¿Por qué agregar bicarbonato de sodio acelera el ablandamiento de legumbres pero en exceso cambia textura?',
        options: [
          'Eleva el pH ayudando a solubilizar pectinas de la pared celular',
          'Congela el agua dentro del grano',
          'Elimina todas las proteínas vegetales',
        ],
        correctIndex: 0,
        explanation: 'El medio alcalino debilita la estructura de pectinas; demasiado vuelve pastosa la piel.',
      },
      {
        id: 'as-3',
        prompt: '¿Qué función cumple la lecitina presente en la yema de huevo al elaborar mayonesa?',
        options: [
          'Actúa como emulsionante puente entre moléculas de agua y gotas de aceite',
          'Endulza la mezcla reemplazando el vinagre',
          'Evapora todo el líquido en frío',
        ],
        correctIndex: 0,
        explanation: 'La molécula anfifílica de lecitina estabiliza la interfase agua-aceite.',
      },
      {
        id: 'as-4',
        prompt: '¿Por qué es clave enfriar rápido alimentos cocidos que no se servirán de inmediato?',
        options: [
          'Minimiza el tiempo dentro de la zona de peligro bacteriano (5 °C – 60 °C)',
          'Duplica el contenido de sal',
          'Evita que las ollas se oxiden',
        ],
        correctIndex: 0,
        explanation: 'Atravesar rápidamente el rango templado frena la multiplicación microbiana.',
      },
    ],
  },
];
