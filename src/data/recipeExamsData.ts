import { CATEGORY_LABELS, RECIPES } from './culinaData';
import { createFinalEvaluationLesson } from './evaluationsData';
import {
  BookExamSuite,
  RecipeExamQuestion,
  RecipeExamStage,
  RecipeExamSuite,
} from '../types/academy';
import { Book, CategoryId, Difficulty, Recipe } from '../types/culina';

function seededHash(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function deterministicShuffle<T>(items: T[], seed: string): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = seededHash(`${seed}-${i}`) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function shuffleOptionsWithAnswer(
  options: string[],
  correctIndex: number,
  seed: string
): { options: string[]; correctIndex: number } {
  const indexed = options.map((opt, idx) => ({
    opt,
    isCorrect: idx === correctIndex,
  }));
  const shuffled = deterministicShuffle(indexed, seed);
  return {
    options: shuffled.map((item) => item.opt),
    correctIndex: Math.max(
      0,
      shuffled.findIndex((item) => item.isCorrect)
    ),
  };
}

export function getStageCountForDifficulty(difficulty: Difficulty): number {
  if (difficulty === 'Principiante') return 1;
  if (difficulty === 'Intermedio') return 2;
  return 3;
}

const CATEGORY_FALSE_INGREDIENTS: Record<CategoryId, string[]> = {
  argentina: ['Salsa de soja dulce', 'Crema chantilly batida', 'Gelatina sin sabor'],
  italiana: ['Polvo de hornear químico', 'Dulce de leche repostero', 'Chile habanero tostado'],
  mexicana: ['Manteca batida con vainilla', 'Queso roquefort azul', 'Harina leudante'],
  reposteria: ['Comino tostado molido', 'Caldo concentrado de carne', 'Ajo picado crudo'],
  panaderia: ['Jugo de limón exprimido al 50%', 'Salsa de tomate frito', 'Atún en conserva'],
  saludable: ['Azúcar impalpable refinada', 'Grasa vacuna derretida', 'Colorante artificial'],
};

const CATEGORY_TIMED_CRISES: Record<
  CategoryId,
  {
    scenario: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    correction: string;
    isFoodSafetyCritical?: boolean;
  }
> = {
  argentina: {
    scenario: 'Servicio lleno: en 20 segundos debes evitar que la masa o fritura falle.',
    prompt: 'Notas que la sartén o placa perdió temperatura antes de sellar o dorar. ¿Qué decides ya?',
    options: [
      'Retirar tandas en exceso y recuperar temperatura antes de seguir cargando',
      'Bajar el fuego al mínimo y tapar con plato hondo',
      'Agregar agua fría para frenar el calor',
    ],
    correctIndex: 0,
    correction:
      'Sobrecargar la sartén o el horno desploma el calor térmico y hierve el producto en lugar de sellarlo.',
  },
  italiana: {
    scenario: 'Emulsión al límite: la sartén está demasiado caliente al integrar queso o manteca.',
    prompt: 'Tienes pocos segundos antes de que la salsa se corte por calor excesivo. ¿Cómo actúas?',
    options: [
      'Retirar del fuego al instante y emulsionar con un chorrito de líquido reservado',
      'Subir la llama al máximo y tapar 2 minutos',
      'Espolvorear harina cruda directamente encima',
    ],
    correctIndex: 0,
    correction:
      'Quitar la fuente directa de calor protege proteínas y grasas mientras el líquido restablece la emulsión.',
  },
  mexicana: {
    scenario: 'Cocina en vivo: el comal o molcajete exige equilibrio inmediato.',
    prompt: 'Los chiles o aromáticos están tomando olor tostado intenso en segundos. ¿Qué haces?',
    options: [
      'Retirar del calor al instante para evitar que el tostado pase a amargo irreversible',
      'Dejarlos 5 minutos más hasta que humeen negro',
      'Cubrirlos con aceite frío de fritura usada',
    ],
    correctIndex: 0,
    correction:
      'Los compuestos aromáticos del chile se queman rápido y amargan toda la salsa si no se retiran a tiempo.',
  },
  reposteria: {
    scenario: 'Punto de azúcar y temperatura: decisión contrarreloj.',
    prompt: 'El baño María o caramelo amenaza con pasarse de punto. ¿Cuál es la acción inmediata?',
    options: [
      'Cortar cocción retirando del fuego y frenando transferencia térmica según la receta',
      'Revolver vigorosamente con batidor metálico mojado',
      'Agregar clara cruda sin batir directamente al caramelo',
    ],
    correctIndex: 0,
    correction:
      'En pastelería unos segundos cambian cristales o coagulación; cortar el calor a tiempo salva la textura.',
  },
  panaderia: {
    scenario: 'Horno precalentado y masa levada lista para entrar.',
    prompt: 'La masa acaba de fermentar al punto justo y debes actuar rápido antes de que sobrefermente:',
    options: [
      'Greñar con decisión o dar frío controlado y hornear de inmediato con vapor inicial',
      'Volver a amasar fuerte 10 minutos para sacar todo el gas',
      'Meterla en horno apagado frío durante una hora',
    ],
    correctIndex: 0,
    correction:
      'Una masa sobrefermentada pierde tensión de gluten y colapsa en el horno si se retrasa el horneado.',
  },
  saludable: {
    scenario: 'Control de inocuidad y punto justo durante el emplatado final.',
    prompt: 'Un alimento proteico o vegetal aún crudo compartió tabla con guarnición fresca. ¿Qué decides?',
    options: [
      'Descartar la guarnición contaminada, higienizar tabla y cuchillo y rehacer en limpio',
      'Pasar apenas un paño seco sobre la tabla y servir igual',
      'Rociar limón encima para seguir usando el mismo cuchillo',
    ],
    correctIndex: 0,
    correction:
      'La contaminación cruzada exige separación estricta y lavado completo; el limón no higieniza superficies.',
    isFoodSafetyCritical: true,
  },
};

const RECIPE_TIMED_CRISES: Record<
  string,
  {
    scenario: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    correction: string;
    isFoodSafetyCritical?: boolean;
  }
> = {
  'rec-focaccia': {
    scenario: 'Masa levada en placa lista para entrar al horno fuerte a 220 °C con romero fresco.',
    prompt: 'Antes de hornear notas la superficie seca y las hojas de romero expuestas al calor directo. ¿Qué haces de inmediato?',
    options: [
      'Emulsionar agua y aceite de oliva (salamoia), distribuir encima y hundir los hoyuelos con las yemas',
      'Volver a amasar fuerte 10 minutos para sacar todo el aire antes de hornear',
      'Espolvorear harina seca encima y hornear a 120 °C durante una hora',
    ],
    correctIndex: 0,
    correction:
      'La salamoia emulsiona agua y aceite dentro de los hoyuelos, mantiene la superficie húmeda y evita que el romero se queme a 220 °C.',
  },
  'rec-locro': {
    scenario: 'Olla amplia a hervor muy suave con maíz blanco, porotos y zapallo cabutia.',
    prompt: 'El locro empieza a espesar rápido en la base y falta preparar el quiquirimichi. ¿Qué decides en segundos?',
    options: [
      'Remover el fondo con cuchara de madera y agregar el pimentón fuera del fuego al aceite tibio',
      'Subir el fuego al máximo sin revolver y freír el pimentón en aceite humeante',
      'Agregar medio litro de agua helada y licuar toda la olla',
    ],
    correctIndex: 0,
    correction:
      'El almidón del maíz tiende a pegarse en la base si no se remueve, y el pimentón se amarga si toca aceite hirviendo.',
  },
  'rec-guacamole': {
    scenario: 'Servicio inmediato en molcajete: acabas de abrir las paltas maduras.',
    prompt: 'Las paltas empiezan a exponerse al aire mientras terminas de picar el tomate. ¿Qué haces primero?',
    options: [
      'Integrar de inmediato el jugo de lima sobre la pulpa machacada en trozos gruesos',
      'Dejar la pulpa abierta al sol 20 minutos antes de condimentar',
      'Licuarla con agua caliente hasta formar un puré líquido',
    ],
    correctIndex: 0,
    correction:
      'El pH ácido de la lima frena la oxidación enzimática de la palta y conserva su color verde brillante.',
  },
  'rec-volcan': {
    scenario: 'Moldes enmantecados con cacao listos en horno a 200 °C.',
    prompt: 'El temporizador marca 9 minutos y ves los bordes firmes con el centro apenas tembloroso. ¿Qué haces?',
    options: [
      'Retirar del horno de inmediato y desmoldar tibio para conservar el corazón fundente',
      'Dejarlo 15 minutos más hasta que el centro quede completamente duro y seco',
      'Abrir el horno y rociarlo con agua fría',
    ],
    correctIndex: 0,
    correction:
      'Unos minutos extra cuajan el centro por completo y convierten el volcán en un bizcocho común.',
  },
  'rec-medialunas': {
    scenario: 'Laminado de tres vueltas con empaste de manteca fría.',
    prompt: 'Al estirar la masa notas que la manteca empieza a ablandarse y pegarse a la mesada. ¿Cuál es la acción correcta?',
    options: [
      'Frenar el estirado y llevar la masa de inmediato a la heladera para enfriar la manteca',
      'Agregar mucha más harina y presionar fuerte con el palote en lugar cálido',
      'Hornear directamente sin completar las vueltas en frío',
    ],
    correctIndex: 0,
    correction:
      'Si la manteca se funde dentro de la masa se pierden las láminas del hojaldrado.',
  },
};

function buildOrderQuestion(recipe: Recipe, seed: string): RecipeExamQuestion {
  const usableSteps = recipe.steps.slice(0, Math.min(4, recipe.steps.length));
  return {
    id: `${recipe.id}-order-${seed}`,
    format: 'order',
    prompt: `Ordena cronológicamente los pasos clave de "${recipe.title}"`,
    scenario: 'Toca cada paso en el orden técnico correcto del primero al último.',
    options: usableSteps,
    correctIndex: 0,
    orderedSteps: usableSteps,
    professorCorrection: `Respetar la secuencia técnica (${usableSteps[0].slice(0, 52)}...) asegura transferencia correcta de calor y textura.`,
  };
}

function buildErrorDetectQuestion(recipe: Recipe, seed: string): RecipeExamQuestion {
  const rawOptions = [
    `Omitir el criterio central: "${recipe.culinaryTip}"`,
    `Preparar "${recipe.title}" respetando tiempos y temperaturas de la ficha`,
    `Tener los ingredientes medidos y organizados antes de encender el fuego`,
  ];
  const shuffled = shuffleOptionsWithAnswer(rawOptions, 0, `${seed}-err`);
  return {
    id: `${recipe.id}-error-${seed}`,
    format: 'error_detect',
    prompt: `Detecta el fallo técnico que arruinaría "${recipe.title}"`,
    scenario: `Estás supervisando la estación de ${CATEGORY_LABELS[recipe.category]}.`,
    options: shuffled.options,
    correctIndex: shuffled.correctIndex,
    professorCorrection: `El punto crítico de esta receta es: ${recipe.culinaryTip}`,
  };
}

function buildIngredientRecognitionQuestion(recipe: Recipe, seed: string): RecipeExamQuestion {
  const coreIngredient = recipe.ingredients[0]?.name || recipe.title;
  const secondIngredient = recipe.ingredients[1]?.name || 'Base aromática';
  const distractors = CATEGORY_FALSE_INGREDIENTS[recipe.category];

  const rawOptions = [
    `${coreIngredient} y ${secondIngredient}`,
    `${distractors[0]} y ${distractors[1]}`,
    `${distractors[1]} y ${distractors[2]}`,
  ];
  const shuffled = shuffleOptionsWithAnswer(rawOptions, 0, `${seed}-ing`);

  return {
    id: `${recipe.id}-ing-${seed}`,
    format: 'recognition',
    prompt: `¿Qué dupla de ingredientes pertenece genuinamente a "${recipe.title}"?`,
    options: shuffled.options,
    correctIndex: shuffled.correctIndex,
    professorCorrection: `La base real de "${recipe.title}" combina ${coreIngredient} con ${secondIngredient}.`,
  };
}

function buildTimedChallengeQuestion(recipe: Recipe, seed: string): RecipeExamQuestion {
  const crisis = RECIPE_TIMED_CRISES[recipe.id] || CATEGORY_TIMED_CRISES[recipe.category];
  const shuffled = shuffleOptionsWithAnswer(crisis.options, crisis.correctIndex, `${seed}-time`);
  return {
    id: `${recipe.id}-timed-${seed}`,
    format: 'timed_challenge',
    prompt: `[Contrarreloj] ${crisis.prompt}`,
    scenario: `${crisis.scenario} (Receta: ${recipe.title})`,
    options: shuffled.options,
    correctIndex: shuffled.correctIndex,
    professorCorrection: crisis.correction,
    isFoodSafetyCritical: crisis.isFoodSafetyCritical,
  };
}

function convertBaseEvalExercises(recipe: Recipe, seed: string): RecipeExamQuestion[] {
  const baseLesson = createFinalEvaluationLesson(recipe);
  return baseLesson.exercises.map((ex, idx) => {
    if (ex.type === 'multiple_choice' || ex.type === 'identify_technique') {
      const shuffled = shuffleOptionsWithAnswer(
        ex.options,
        ex.correctIndex,
        `${seed}-base-${idx}`
      );
      return {
        id: `${ex.id}-v-${seed}`,
        format: idx === 1 ? 'situation' : 'recognition',
        prompt: ex.prompt,
        scenario: 'scenario' in ex ? ex.scenario : undefined,
        options: shuffled.options,
        correctIndex: shuffled.correctIndex,
        professorCorrection: ex.explanation,
      };
    }
    return {
      id: `${ex.id}-v-${seed}`,
      format: 'recognition',
      prompt: ex.prompt,
      options: [ex.explanation, 'Improvisar sin medir ni controlar temperatura'],
      correctIndex: 0,
      professorCorrection: ex.explanation,
    };
  });
}

/**
 * Builds a proportional multi-stage exam suite:
 * - Principiante: 1 stage (4 mixed questions including mandatory timed challenge)
 * - Intermedio: 2 stages (Stage 1 fundamentals & order; Stage 2 errors & timed challenge)
 * - Avanzado: 3 stages (Stage 1 ingredients/tech; Stage 2 order & errors; Stage 3 situation & timed challenge)
 */
export function buildRecipeExamSuite(recipe: Recipe, attemptNonce = 0): RecipeExamSuite {
  const seed = `${recipe.id}-n${attemptNonce}`;
  const baseQuestions = deterministicShuffle(
    convertBaseEvalExercises(recipe, seed),
    `${seed}-rot`
  );
  const ingQ = buildIngredientRecognitionQuestion(recipe, seed);
  const orderQ = buildOrderQuestion(recipe, seed);
  const errQ = buildErrorDetectQuestion(recipe, seed);
  const timedQ = buildTimedChallengeQuestion(recipe, seed);

  const stageCount = getStageCountForDifficulty(recipe.difficulty);

  if (stageCount === 1) {
    const stage1Questions = deterministicShuffle(
      [baseQuestions[0], ingQ, orderQ],
      `${seed}-s1`
    );
    // Always put the mandatory timed challenge as the closing high-focus question
    stage1Questions.push(timedQ);

    const stages: RecipeExamStage[] = [
      {
        stageIndex: 0,
        title: 'Examen Técnico Único',
        subtitle: 'Reconocimiento, secuencia de pasos y prueba contrarreloj',
        includesTimedChallenge: true,
        timeLimitSec: 35,
        questions: stage1Questions,
      },
    ];
    return { recipeId: recipe.id, difficulty: recipe.difficulty, totalStages: 1, stages };
  }

  if (stageCount === 2) {
    const stage1Questions = deterministicShuffle(
      [baseQuestions[0], ingQ, orderQ],
      `${seed}-s1`
    );
    const stage2Questions = [
      ...deterministicShuffle(
        [baseQuestions[1] || baseQuestions[0], errQ],
        `${seed}-s2`
      ),
      timedQ,
    ];

    const stages: RecipeExamStage[] = [
      {
        stageIndex: 0,
        title: 'Etapa 1 · Fundamentos y Secuencia',
        subtitle: 'Ingredientes reales, proporciones y orden de elaboración',
        includesTimedChallenge: false,
        questions: stage1Questions,
      },
      {
        stageIndex: 1,
        title: 'Etapa 2 · Diagnóstico y Contrarreloj',
        subtitle: 'Detección de fallos técnicos y decisión rápida bajo presión',
        includesTimedChallenge: true,
        timeLimitSec: 35,
        questions: stage2Questions,
      },
    ];
    return { recipeId: recipe.id, difficulty: recipe.difficulty, totalStages: 2, stages };
  }

  // Avanzado: 3 stages
  const stage1Questions = deterministicShuffle(
    [baseQuestions[0], ingQ, baseQuestions[2] || errQ],
    `${seed}-s1`
  );
  const stage2Questions = deterministicShuffle(
    [orderQ, errQ, baseQuestions[1] || baseQuestions[0]],
    `${seed}-s2`
  );
  const stage3Situation: RecipeExamQuestion = {
    id: `${recipe.id}-s3-sit-${seed}`,
    format: 'situation',
    prompt: `En una receta compleja como "${recipe.title}", ¿qué ajuste protege mejor el resultado final?`,
    scenario: `Cierre de servicio en ${CATEGORY_LABELS[recipe.category]}.`,
    ...shuffleOptionsWithAnswer(
      [
        recipe.culinaryTip,
        'Acelerar el fuego al máximo para terminar en la mitad del tiempo indicado',
        'Sustituir todos los tiempos de reposo por congelación directa',
      ],
      0,
      `${seed}-s3-sit`
    ),
    professorCorrection: `En platos avanzados la paciencia y el control exacto mandan: ${recipe.culinaryTip}`,
  };

  const stages: RecipeExamStage[] = [
    {
      stageIndex: 0,
      title: 'Etapa 1 · Reconocimiento y Base Técnica',
      subtitle: 'Dominio de materias primas y parámetros térmicos',
      includesTimedChallenge: false,
      questions: stage1Questions,
    },
    {
      stageIndex: 1,
      title: 'Etapa 2 · Secuencia Crítica y Errores',
      subtitle: 'Orden exacto de procesos y prevención de defectos',
      includesTimedChallenge: false,
      questions: stage2Questions,
    },
    {
      stageIndex: 2,
      title: 'Etapa 3 · Servicio Bajo Presión',
      subtitle: 'Criterio en situación real y prueba contrarreloj obligatoria',
      includesTimedChallenge: true,
      timeLimitSec: 30,
      questions: [stage3Situation, timedQ],
    },
  ];

  return { recipeId: recipe.id, difficulty: recipe.difficulty, totalStages: 3, stages };
}

export function getExamRewardsByDifficulty(difficulty: Difficulty): {
  xp: number;
  prestige: number;
  culicoins: number;
} {
  if (difficulty === 'Principiante') {
    return { xp: 60, prestige: 25, culicoins: 25 };
  }
  if (difficulty === 'Intermedio') {
    return { xp: 85, prestige: 35, culicoins: 35 };
  }
  return { xp: 110, prestige: 50, culicoins: 45 };
}

export function findRecipeById(recipeId: string): Recipe | undefined {
  return RECIPES.find((r) => r.id === recipeId);
}

export const BOOK_EXAM_PASS_THRESHOLD_PCT = 75;

const BOOK_TIMED_CRISES: Record<
  string,
  {
    scenario: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    correction: string;
    isFoodSafetyCritical?: boolean;
  }
> = {
  'book-argentina': {
    scenario:
      'Menú patrio completo en marcha: empanadas salteñas al horno, milanesas friéndose y locro espesando en olla grande.',
    prompt:
      'El relleno de las empanadas sigue tibio al armar, el locro empieza a pegarse abajo y las milanesas salen del aceite. ¿Qué secuencia salva los tres platos?',
    options: [
      'Enfriar el recado antes de armar, remover el fondo del locro suavemente y escurrir las milanesas sobre rejilla',
      'Subir el fuego del locro al máximo, tapar las empanadas en caldo y apilar las milanesas sobre papel',
      'Agregar agua helada al aceite de fritura y hornear el locro a 240 °C',
    ],
    correctIndex: 0,
    correction:
      'La grasa fría protege la masa de la empanada, remover evita que el almidón del maíz se queme y la rejilla preserva la crocantez de la milanesa.',
  },
  'book-italiana': {
    scenario:
      'Despacho italiano simultáneo: sartén de carbonara, risotto en mantecato final y placa de focaccia con romero.',
    prompt:
      'La carbonara amenaza con coagular y el risotto necesita brillo antes de pasar al plato. ¿Cuál es la decisión correcta en segundos?',
    options: [
      'Retirar la carbonara del fuego para emulsionar con agua de cocción bajo 68 °C y batir el risotto con manteca fría fuera del calor',
      'Llevar la carbonara a hervor fuerte con crema y cubrir la focaccia con hielo',
      'Agregar harina cruda al risotto y hornear la carbonara a 220 °C',
    ],
    correctIndex: 0,
    correction:
      'Tanto la emulsión de yemas y pecorino como el mantecato requieren calor controlado lejos de la llama directa para no cortar grasas ni proteínas.',
  },
  'book-mexicana': {
    scenario:
      'Mesa mexicana completa: chiles tostándose para mole, paltas abiertas en molcajete y carne marinada al comal.',
    prompt:
      'Los chiles empiezan a oscurecer demasiado rápido y las paltas recién abiertas se exponen al aire. ¿Qué haces primero?',
    options: [
      'Retirar los chiles al instante antes de amargar e integrar jugo de lima a la palta machacada',
      'Dejar los chiles humeando 5 minutos más y licuar la palta con agua caliente',
      'Agregar azúcar impalpable al comal y salar recién al día siguiente',
    ],
    correctIndex: 0,
    correction:
      'Los chiles quemados arruinan todo el mole con notas amargas irreversibles, y la acidez de la lima frena la oxidación enzimática de la palta.',
  },
  'book-reposteria': {
    scenario:
      'Turno dulce de examen: crema de limón espesando, caramelo para flan tomando color ámbar y volcanes a los 9 minutos de horno.',
    prompt:
      'El caramelo vira rápido a ámbar intenso mientras los volcanes muestran bordes firmes y centro apenas móvil. ¿Cómo actúas?',
    options: [
      'Frenar el caramelo distribuyéndolo en la flanera y retirar los volcanes de inmediato para desmoldar tibios',
      'Revolver el caramelo con batidor húmedo y dejar los volcanes 15 minutos extra hasta endurecer',
      'Verter agua helada directa sobre el caramelo hirviendo y apagar el horno con los moldes adentro',
    ],
    correctIndex: 0,
    correction:
      'En pastelería unos segundos definen amargor del caramelo y corazón fundente del volcán; frenar transferencia térmica a tiempo es decisivo.',
  },
  'book-panaderia': {
    scenario:
      'Obrador matutino: masa madre lista tras fermentación en bloque, empaste de medialunas y baguettes listas para hornear.',
    prompt:
      'El empaste de manteca de las medialunas empieza a ceder por calor y las baguettes ya alcanzaron su punto justo de fermentación. ¿Qué decides?',
    options: [
      'Llevar las medialunas a heladera para afirmar la manteca, greñar las baguettes con decisión y hornear con vapor inicial',
      'Seguir laminando fuerte en mesada tibia y hornear las baguettes sin greñar ni vapor',
      'Desgasificar todo con amasado extra de 15 minutos antes de entrar al horno',
    ],
    correctIndex: 0,
    correction:
      'El frío conserva intactas las láminas del hojaldre y el greñado con vapor permite la expansión máxima de la baguette antes de sellar corteza.',
  },
  'book-saludable': {
    scenario:
      'Servicio de cocina saludable: quinoa hervida, salmón en cocción sobre piel y crema de calabaza asada.',
    prompt:
      'Un filete de salmón aún crudo tocó la tabla de guarniciones frescas mientras la quinoa sigue muy húmeda en olla tapada. ¿Qué haces?',
    options: [
      'Descartar y rehacer la guarnición contaminada tras higienizar tabla y cuchillo, y destapar la quinoa en reposo para que suelte vapor',
      'Limpiar la tabla con servilleta seca y licuar la quinoa con caldo frío',
      'Rociar limón sobre la misma tabla usada para el salmón crudo y seguir cortando',
    ],
    correctIndex: 0,
    correction:
      'La inocuidad alimentaria no admite atajos ante contaminación cruzada, y el reposo destapado deja la quinoa suelta y aireada.',
    isFoodSafetyCritical: true,
  },
};

export function getBookExamRewards(): {
  xp: number;
  prestige: number;
  culicoins: number;
} {
  return { xp: 150, prestige: 80, culicoins: 75 };
}

function buildComparativeBookQuestion(
  bookRecipes: Recipe[],
  targetIdx: number,
  seed: string
): RecipeExamQuestion {
  const target = bookRecipes[targetIdx % bookRecipes.length];
  const otherRecipes = bookRecipes.filter((r) => r.id !== target.id);
  const rawOptions = [
    target.title,
    ...otherRecipes.slice(0, 2).map((r) => r.title),
  ];
  const shuffled = shuffleOptionsWithAnswer(rawOptions, 0, `${seed}-cmp`);
  return {
    id: `${target.id}-cmp-${seed}`,
    format: 'situation',
    prompt: `¿A qué receta del libro corresponde este criterio técnico clave: "${target.culinaryTip}"?`,
    scenario: 'Integración de criterios técnicos entre todos los platos del tomo.',
    options: shuffled.options,
    correctIndex: shuffled.correctIndex,
    professorCorrection: `Ese principio pertenece a "${target.title}": ${target.culinaryTip}`,
  };
}

export function buildBookFinalExamSuite(
  book: Book,
  attemptNonce = 0
): BookExamSuite {
  const bookRecipes = book.recipeIds
    .map((id) => RECIPES.find((r) => r.id === id))
    .filter((r): r is Recipe => Boolean(r));

  const seed = `${book.id}-final-n${attemptNonce}`;
  const r0 = bookRecipes[0];
  const r1 = bookRecipes[1] || r0;
  const r2 = bookRecipes[2] || r1 || r0;

  const base0 = deterministicShuffle(convertBaseEvalExercises(r0, `${seed}-r0`), `${seed}-b0`);
  const base1 = deterministicShuffle(convertBaseEvalExercises(r1, `${seed}-r1`), `${seed}-b1`);
  const base2 = deterministicShuffle(convertBaseEvalExercises(r2, `${seed}-r2`), `${seed}-b2`);

  // Stage 1: Integrated synthesis covering every recipe in the book (4 questions)
  const stage1Pool: RecipeExamQuestion[] = [
    base0[0],
    buildIngredientRecognitionQuestion(r1, `${seed}-s1-r1`),
    buildErrorDetectQuestion(r2, `${seed}-s1-r2`),
    base1[1] || base1[0],
  ];
  const stage1Questions = deterministicShuffle(stage1Pool, `${seed}-stage1`);

  // Stage 2: Comparative judgment + sequence + mandatory book-wide timed crisis (4 questions)
  const seqTarget = bookRecipes[(attemptNonce + 1) % bookRecipes.length];
  const cmpTargetIdx = (attemptNonce + 2) % bookRecipes.length;
  const situationTarget = bookRecipes[attemptNonce % bookRecipes.length];
  const situationBase =
    situationTarget.id === r0.id
      ? base0[2] || base0[1] || base0[0]
      : situationTarget.id === r1.id
      ? base1[2] || base1[0]
      : base2[1] || base2[0];

  const bookCrisis =
    BOOK_TIMED_CRISES[book.id] || CATEGORY_TIMED_CRISES[book.category];
  const crisisShuffled = shuffleOptionsWithAnswer(
    bookCrisis.options,
    bookCrisis.correctIndex,
    `${seed}-crisis`
  );
  const timedBookQuestion: RecipeExamQuestion = {
    id: `${book.id}-timed-${seed}`,
    format: 'timed_challenge',
    prompt: `[Contrarreloj del Tomo] ${bookCrisis.prompt}`,
    scenario: bookCrisis.scenario,
    options: crisisShuffled.options,
    correctIndex: crisisShuffled.correctIndex,
    professorCorrection: bookCrisis.correction,
    isFoodSafetyCritical: bookCrisis.isFoodSafetyCritical,
  };

  const stage2NonTimed = deterministicShuffle(
    [
      buildComparativeBookQuestion(bookRecipes, cmpTargetIdx, seed),
      buildOrderQuestion(seqTarget, `${seed}-s2`),
      situationBase,
    ],
    `${seed}-stage2`
  );

  const stages: RecipeExamStage[] = [
    {
      stageIndex: 0,
      title: 'Etapa 1 · Síntesis del Tomo',
      subtitle: 'Fundamentos, ingredientes y detección de fallos en todas las recetas del libro',
      includesTimedChallenge: false,
      questions: stage1Questions,
    },
    {
      stageIndex: 1,
      title: 'Etapa 2 · Criterio Comparado y Contrarreloj',
      subtitle: 'Secuencia técnica, comparación entre platos y servicio simultáneo bajo presión',
      includesTimedChallenge: true,
      timeLimitSec: 35,
      questions: [...stage2NonTimed, timedBookQuestion],
    },
  ];

  return {
    bookId: book.id,
    bookTitle: book.title,
    recipeTitles: bookRecipes.map((r) => r.title),
    totalStages: stages.length,
    stages,
  };
}
