import { AnyGymDrill, CulinarySkillDefinition } from '../types/gym';

export const CULINARY_SKILLS: CulinarySkillDefinition[] = [
  {
    id: 'cortes',
    title: 'Técnicas de corte',
    shortTitle: 'Cortes',
    tagline: 'Uniformidad, seguridad y transferencia térmica pareja',
    description:
      'Cortar con tamaño homogéneo permite que cada pieza alcance el mismo punto al mismo tiempo.',
    scienceFocus:
      'La relación superficie-volumen determina la velocidad de transferencia de calor y evaporación.',
    relatedBookIds: ['book-argentina', 'book-mexicana', 'book-saludable'],
    relatedRecipeIds: ['rec-empanadas', 'rec-guacamole', 'rec-bowl-quinoa'],
    transferableNote:
      'Dominar brunoise, juliana y cubos parejos mejora desde rellenos salteños hasta salteados saludables.',
    accentHex: 'var(--culina-accent-danger)',
    softBgClass: 'bg-[var(--culina-bg-danger-soft)]',
    borderTintClass: 'border-[var(--culina-border-danger)]',
    accentTextClass: 'text-[var(--culina-accent-danger-text)]',
    progressFillClass: 'bg-[var(--culina-accent-danger)]',
  },
  {
    id: 'coccion',
    title: 'Métodos de cocción',
    shortTitle: 'Cocción',
    tagline: 'Calor seco, calor húmedo, sellado y braseado',
    description:
      'Elegir el medio de cocción correcto define si un alimento dora, concentra jugos o tierniza colágeno.',
    scienceFocus:
      'La reacción de Maillard requiere temperaturas >140 °C en superficie seca; hervir limita a 100 °C.',
    relatedBookIds: ['book-argentina', 'book-italiana', 'book-saludable'],
    relatedRecipeIds: ['rec-milanesa', 'rec-locro', 'rec-salmon'],
    transferableNote:
      'Entender calor seco vs. húmedo te sirve tanto para sellar salmón como para estofar un locro.',
    accentHex: 'var(--culina-accent-gold)',
    softBgClass: 'bg-[var(--culina-bg-gold-soft)]',
    borderTintClass: 'border-[var(--culina-border-gold)]',
    accentTextClass: 'text-[var(--culina-accent-gold-text)]',
    progressFillClass: 'bg-[var(--culina-accent-gold)]',
  },
  {
    id: 'ciencia',
    title: 'Ciencia culinaria',
    shortTitle: 'Ciencia',
    tagline: 'Proteínas, almidones, caramelización y ósmosis',
    description:
      'Comprender qué ocurre en las moléculas del alimento evita recetas memorizadas a ciegas.',
    scienceFocus:
      'Desnaturalización proteica, gelatinización de almidones (60–85 °C) y control de humedad.',
    relatedBookIds: ['book-italiana', 'book-reposteria', 'book-panaderia'],
    relatedRecipeIds: ['rec-carbonara', 'rec-risotto', 'rec-flan'],
    transferableNote:
      'La ciencia de los almidones conecta el mantecato del risotto con salsas ligadas y masas.',
    accentHex: 'var(--culina-accent-purple-text)',
    softBgClass: 'bg-[var(--culina-bg-purple-soft)]',
    borderTintClass: 'border-[var(--culina-border-gold)]',
    accentTextClass: 'text-[var(--culina-accent-purple-text)]',
    progressFillClass: 'bg-[var(--culina-accent-gold)]',
  },
  {
    id: 'ingredientes',
    title: 'Ingredientes y sus propiedades',
    shortTitle: 'Ingredientes',
    tagline: 'Grasas, ácidos, aromáticos, chiles y harinas',
    description:
      'Cada ingrediente cumple una función estructural o gustativa que cambia según cómo se trate.',
    scienceFocus:
      'Solubilidad de compuestos aromáticos en agua o grasa y equilibrio entre pH, sal y umami.',
    relatedBookIds: ['book-mexicana', 'book-saludable', 'book-argentina'],
    relatedRecipeIds: ['rec-mole', 'rec-guacamole', 'rec-crema-calabaza'],
    transferableNote:
      'Saber qué aromas son liposolubles mejora adobos mexicanos, sofritos criollos y cremas.',
    accentHex: 'var(--culina-accent-primary)',
    softBgClass: 'bg-[var(--culina-bg-accent-soft)]',
    borderTintClass: 'border-[var(--culina-border-accent)]',
    accentTextClass: 'text-[var(--culina-accent-primary)]',
    progressFillClass: 'bg-[var(--culina-accent-primary)]',
  },
  {
    id: 'salsas_emulsiones',
    title: 'Salsas y emulsiones',
    shortTitle: 'Emulsiones',
    tagline: 'Estabilidad entre agua, grasa, yema y almidón',
    description:
      'Unir fases que naturalmente se repelen exige agitación, temperatura controlada y emulsionantes.',
    scienceFocus:
      'Tensión superficial, lecitina en yema de huevo y amilosa liberada como estabilizante.',
    relatedBookIds: ['book-italiana', 'book-reposteria', 'book-saludable'],
    relatedRecipeIds: ['rec-carbonara', 'rec-risotto', 'rec-lemon-pie'],
    transferableNote:
      'Dominar la emulsión te permite hacer una carbonara sedosa, una vinagreta estable o un lemon curd.',
    accentHex: 'var(--culina-accent-gold)',
    softBgClass: 'bg-[var(--culina-bg-gold-soft)]',
    borderTintClass: 'border-[var(--culina-border-gold)]',
    accentTextClass: 'text-[var(--culina-accent-gold-text)]',
    progressFillClass: 'bg-[var(--culina-accent-gold)]',
  },
  {
    id: 'masas_pastas',
    title: 'Masas y pastas',
    shortTitle: 'Masas',
    tagline: 'Gluten, hidratación, autólisis, fermentación y hojaldrado',
    description:
      'Controlar el desarrollo de la red de gluten y el reposo define miga, crocantez y elasticidad.',
    scienceFocus:
      'Gliadina y glutenina hidratadas, acción de levaduras y bacterias lácticas, laminado con grasa fría.',
    relatedBookIds: ['book-panaderia', 'book-italiana', 'book-reposteria'],
    relatedRecipeIds: ['rec-masa-madre', 'rec-focaccia', 'rec-medialunas', 'rec-baguette'],
    transferableNote:
      'La hidratación y el reposo del gluten aplican tanto a la focaccia italiana como a la baguette.',
    accentHex: 'var(--culina-accent-gold)',
    softBgClass: 'bg-[var(--culina-bg-gold-soft)]',
    borderTintClass: 'border-[var(--culina-border-gold)]',
    accentTextClass: 'text-[var(--culina-accent-gold-text)]',
    progressFillClass: 'bg-[var(--culina-accent-gold)]',
  },
  {
    id: 'temperaturas',
    title: 'Temperaturas',
    shortTitle: 'Temperaturas',
    tagline: 'Puntos de cuajado, fritura, almíbar y horneado',
    description:
      'Unos pocos grados cambian por completo la textura de huevos, grasas, azúcar y carnes.',
    scienceFocus:
      'Coagulación de huevo (63–72 °C), punto de humo en aceites, etapas del caramelo y control de horno.',
    relatedBookIds: ['book-reposteria', 'book-argentina', 'book-italiana'],
    relatedRecipeIds: ['rec-volcan', 'rec-flan', 'rec-milanesa', 'rec-carbonara'],
    transferableNote:
      'Controlar la temperatura evita que un flan haga burbujas, que la carbonara cuaje o que el aceite queme.',
    accentHex: 'var(--culina-accent-danger)',
    softBgClass: 'bg-[var(--culina-bg-danger-soft)]',
    borderTintClass: 'border-[var(--culina-border-danger)]',
    accentTextClass: 'text-[var(--culina-accent-danger-text)]',
    progressFillClass: 'bg-[var(--culina-accent-danger)]',
  },
  {
    id: 'organizacion',
    title: 'Organización y planificación',
    shortTitle: 'Planificación',
    tagline: 'Mise en place, estaciones paralelas y sincronización',
    description:
      'Cocinar con orden reduce errores, evita quemados y permite que todo llegue caliente a la mesa.',
    scienceFocus:
      'Gestión de tiempos térmicos, preparación previa (mise en place) y enfriado anticipado.',
    relatedBookIds: ['book-argentina', 'book-mexicana', 'book-saludable'],
    relatedRecipeIds: ['rec-empanadas', 'rec-tacos-pastor', 'rec-bowl-quinoa'],
    transferableNote:
      'La mise en place profesional optimiza desde el armado de empanadas hasta un menú completo.',
    accentHex: 'var(--culina-accent-info-text)',
    softBgClass: 'bg-[var(--culina-bg-info-soft)]',
    borderTintClass: 'border-[var(--culina-border-accent)]',
    accentTextClass: 'text-[var(--culina-accent-info-text)]',
    progressFillClass: 'bg-[var(--culina-accent-primary)]',
  },
  {
    id: 'seguridad',
    title: 'Seguridad alimentaria',
    shortTitle: 'Inocuidad',
    tagline: 'Zona de peligro térmico, contaminación cruzada y conservación',
    description:
      'Cuidar higiene, temperaturas internas y cadena de frío es parte indispensable del oficio.',
    scienceFocus:
      'Zona de peligro (5 °C a 60 °C), desinfección de superficies y separación crudo/cocido.',
    relatedBookIds: ['book-argentina', 'book-saludable', 'book-mexicana'],
    relatedRecipeIds: ['rec-milanesa', 'rec-empanadas', 'rec-salmon'],
    transferableNote:
      'Evitar contaminación cruzada y respetar la cadena de frío protege cualquier preparación diaria.',
    accentHex: 'var(--culina-accent-primary)',
    softBgClass: 'bg-[var(--culina-bg-accent-soft)]',
    borderTintClass: 'border-[var(--culina-border-accent)]',
    accentTextClass: 'text-[var(--culina-accent-primary)]',
    progressFillClass: 'bg-[var(--culina-accent-primary)]',
  },
];

export const GYM_DRILLS: AnyGymDrill[] = [
  // 1. CORTES
  {
    id: 'gym-cortes-1',
    skillId: 'cortes',
    mechanic: 'simulation',
    difficulty: 'principiante',
    title: 'Calibrar corte para cocción pareja',
    subtitle: 'Simulación de corte y sartén',
    prompt: 'Tenés que preparar papas y cebolla para un relleno rápido de empanadas.',
    situation:
      'Las papas deben cocinarse en 4 minutos al blanquear sin deshacerse, y la cebolla debe caramelizar pareja sin quemar puntas.',
    targetOutcome: 'Tamaño uniforme en cubos pequeños, cuchillo firme y tabla estable.',
    scienceWhy:
      'Piezas de igual espesor absorben energía térmica al mismo ritmo, evitando bordes quemados y centros crudos.',
    relatedBookIds: ['book-argentina', 'book-saludable'],
    relatedCategory: 'argentina',
    variables: [
      {
        id: 'var-tamano',
        label: 'Uniformidad del corte en papas',
        options: [
          {
            id: 'opt-mix',
            label: 'Trozos rústicos de distintos tamaños',
            isOptimal: false,
            effectNote: 'Los cubos chicos se hacen puré mientras los grandes quedan duros.',
          },
          {
            id: 'opt-parejo',
            label: 'Cubos parejos de ~6–8 mm (macedonia chica)',
            isOptimal: true,
            effectNote: 'Todas las piezas alcanzan ternura exacta en el mismo tiempo.',
          },
        ],
      },
      {
        id: 'var-cuchillo',
        label: 'Postura de mano guía y hoja',
        options: [
          {
            id: 'opt-garra',
            label: 'Dedos en "garra" protegiendo nudillos + movimiento basculante',
            isOptimal: true,
            effectNote: 'Control milimétrico del ancho y seguridad total en los dedos.',
          },
          {
            id: 'opt-plano',
            label: 'Dedos extendidos sosteniendo desde arriba y golpe seco',
            isOptimal: false,
            effectNote: 'Aumenta riesgo de corte y aplasta fibras en lugar de rebanar.',
          },
        ],
      },
    ],
  },
  {
    id: 'gym-cortes-2',
    skillId: 'cortes',
    mechanic: 'error_detection',
    difficulty: 'intermedio',
    title: 'Auditoría de corte en hierbas y vegetales',
    subtitle: 'Detección de errores en mesada',
    prompt: 'Revisá el procedimiento de preparación previa e identificá el fallo técnico.',
    scenarioContext: 'Preparación de albahaca fresca, cebolla y zanahoria antes del servicio.',
    scienceWhy:
      'Un filo sin mantenimiento o picar aplastando rompe paredes celulares y oxida rápidamente hojas delicadas.',
    relatedBookIds: ['book-italiana', 'book-mexicana'],
    relatedCategory: 'italiana',
    lines: [
      {
        id: 'l1',
        text: 'Colocar un paño húmedo debajo de la tabla para inmovilizarla.',
        isError: false,
        reason: 'Estabilizar la tabla evita accidentes al ejercer presión.',
      },
      {
        id: 'l2',
        text: 'Repasar la albahaca picándola repetidas veces en vaivén fuerte sobre la tabla húmeda.',
        isError: true,
        reason:
          'Macerar y aplastar la albahaca rompe células, libera polifenol oxidasa y ennegrece las hojas.',
      },
      {
        id: 'l3',
        text: 'Cortar bastones iguales de zanahoria antes de pasarlos a brunoise.',
        isError: false,
        reason: 'El corte en bastones uniformes asegura cubos consistentes.',
      },
    ],
    fixOptions: [
      {
        id: 'fix-chiffonade',
        label: 'Apilar hojas secas, enrollar y cortar en chiffonade limpia en un solo trazo',
        isCorrect: true,
        feedback: 'Exacto: un corte limpio sin repasar preserva color, aroma y aceites esenciales.',
      },
      {
        id: 'fix-agua',
        label: 'Sumergir la albahaca picada en agua tibia para quitar el color oscuro',
        isCorrect: false,
        feedback: 'El agua tibia acelera la pérdida de aroma y marchita la hoja.',
      },
    ],
  },

  // 2. COCCION
  {
    id: 'gym-coccion-1',
    skillId: 'coccion',
    mechanic: 'experimentation',
    difficulty: 'principiante',
    title: 'Sellado vs. hervido accidental en sartén',
    subtitle: 'Experimentación térmica',
    prompt: 'Querés dorar 500 g de carne cortada a cuchillo o cubos de pollo con buena costra.',
    hypothesisPrompt: '¿Qué ocurre si colocás toda la carne fría de una vez en una sartén chica?',
    variableChange: 'Sobrecargar la sartén frente a dorar en tandas con superficie libre.',
    scienceWhy:
      'La humedad liberada por demasiada carne enfría el metal por debajo de 100 °C; el agua no se evapora a tiempo y la carne se hierve en su jugo.',
    relatedBookIds: ['book-argentina', 'book-saludable'],
    relatedCategory: 'argentina',
    options: [
      {
        id: 'exp-1',
        label: 'Se dora más rápido porque la carne comparte calor entre sí',
        isCorrect: false,
        outcomeExplanation:
          'Al contrario: baja la temperatura de la sartén y se acumula vapor húmedo, impidiendo la reacción de Maillard.',
      },
      {
        id: 'exp-2',
        label: 'La temperatura cae a ~100 °C, suelta líquido y termina hirviéndose grisácea',
        isCorrect: true,
        outcomeExplanation:
          'Correcto: para lograr dorado real hay que dejar espacio entre piezas para que el vapor escape al instante.',
      },
      {
        id: 'exp-3',
        label: 'Queda igual siempre que la sartén sea antiadherente',
        isCorrect: false,
        outcomeExplanation:
          'El recubrimiento no evita la caída térmica ni la evaporación lenta por exceso de carga.',
      },
    ],
  },
  {
    id: 'gym-coccion-2',
    skillId: 'coccion',
    mechanic: 'technique_combo',
    difficulty: 'intermedio',
    title: 'Combinar técnicas para corte con colágeno',
    subtitle: 'Combinación estratégica',
    prompt: 'Necesitás transformar un corte duro con tejido conectivo en un plato tierno y sabroso.',
    goalDescription:
      'Seleccioná las 2 técnicas clave que trabajan juntas para generar sabor superficial y luego ternura profunda.',
    scienceWhy:
      'El sellado previo crea compuestos aromáticos por Maillard; luego el calor húmedo prolongado entre 80 y 95 °C convierte el colágeno en gelatina.',
    relatedBookIds: ['book-argentina', 'book-mexicana'],
    relatedCategory: 'argentina',
    requiredCount: 2,
    idealSequenceHint: 'Primero dorado seco intenso, luego líquido parcial tapado a fuego suave.',
    techniques: [
      {
        id: 't-sellar',
        name: 'Sellado en calor seco (Maillard)',
        role: 'Desarrolla base tostada aromática en el exterior',
        isRequired: true,
      },
      {
        id: 't-brasear',
        name: 'Braseado lento en líquido parcial',
        role: 'Hidrólisis lenta de colágeno en gelatina sin resecar fibras',
        isRequired: true,
      },
      {
        id: 't-hervir-fuerte',
        name: 'Hervor vigoroso a borbotones continuos',
        role: 'Contrae fibras musculares y expulsa agua dejándolas fibrosas',
        isRequired: false,
      },
      {
        id: 't-microondas',
        name: 'Vapor rápido de 3 minutos',
        role: 'Insuficiente para transformar tejido conectivo denso',
        isRequired: false,
      },
    ],
  },

  // 3. CIENCIA CULINARIA
  {
    id: 'gym-ciencia-1',
    skillId: 'ciencia',
    mechanic: 'association',
    difficulty: 'principiante',
    title: 'Conectar fenómenos de cocina con su ciencia',
    subtitle: 'Asociación técnica',
    prompt: 'Emparejá cada transformación real en cocina con el principio físico o químico que la explica.',
    scienceWhy:
      'Reconocer cada mecanismo te permite diagnosticar cualquier receta sin depender de memoria.',
    relatedBookIds: ['book-italiana', 'book-reposteria', 'book-panaderia'],
    pairs: [
      {
        id: 'p-maillard',
        leftLabel: 'Corteza dorada y aroma tostado en sartén seca',
        rightLabel: 'Reacción de Maillard (aminoácidos + azúcares >140 °C)',
      },
      {
        id: 'p-almidon',
        leftLabel: 'Agua de pasta o risotto que espesa al mezclar con queso',
        rightLabel: 'Almidón gelatinizado que aumenta viscosidad y estabiliza',
      },
      {
        id: 'p-coag',
        leftLabel: 'Clara de huevo que pasa de líquida a firme con calor',
        rightLabel: 'Desnaturalización y red proteica entre 62 °C y 80 °C',
      },
      {
        id: 'p-osmosis',
        leftLabel: 'Cebolla o berenjena que libera agua al recibir sal',
        rightLabel: 'Ósmosis: migración de agua hacia mayor concentración salina',
      },
    ],
  },
  {
    id: 'gym-ciencia-2',
    skillId: 'ciencia',
    mechanic: 'experimentation',
    difficulty: 'avanzado',
    title: 'Almidón en el punto justo del arroz',
    subtitle: 'Experimentación científica',
    prompt: 'Estás preparando risotto cremoso sin crema de leche.',
    hypothesisPrompt: '¿Qué sucede si lavás el arroz arborio/carnaroli bajo el chorro de agua antes de nacararlo?',
    variableChange: 'Lavar el almidón superficial vs. tostar el grano en seco/grasa sin lavar.',
    scienceWhy:
      'La amilopectina superficial del grano de grano corto se libera progresivamente al remover con caldo caliente, creando la cremosidad del mantecato.',
    relatedBookIds: ['book-italiana'],
    relatedCategory: 'italiana',
    options: [
      {
        id: 'ris-1',
        label: 'Se pierde gran parte del almidón superficial y el risotto queda menos ligado',
        isCorrect: true,
        outcomeExplanation:
          'Exacto: a diferencia del arroz suelto estilo pilaf, en el risotto se conserva ese almidón superficial.',
      },
      {
        id: 'ris-2',
        label: 'Queda más cremoso porque el agua fría activa el gluten del arroz',
        isCorrect: false,
        outcomeExplanation:
          'El arroz no forma red de gluten como el trigo; su textura depende de la relación amilosa/amilopectina.',
      },
      {
        id: 'ris-3',
        label: 'No cambia nada porque el almidón está solo en el centro del grano',
        isCorrect: false,
        outcomeExplanation:
          'El pulido deja almidón libre en superficie fundamental para ligar el caldo durante la cocción.',
      },
    ],
  },

  // 4. INGREDIENTES Y SUS PROPIEDADES
  {
    id: 'gym-ingredientes-1',
    skillId: 'ingredientes',
    mechanic: 'association',
    difficulty: 'principiante',
    title: 'Propiedades funcionales de ingredientes clave',
    subtitle: 'Asociación de rol culinario',
    prompt: 'Relacioná cada ingrediente con su función real dentro de una preparación.',
    scienceWhy:
      'Cuando falta un ingrediente o querés ajustar un plato, necesitás conocer su papel químico.',
    relatedBookIds: ['book-mexicana', 'book-saludable', 'book-argentina'],
    pairs: [
      {
        id: 'i-acido',
        leftLabel: 'Jugo de lima / limón al final de una cocción',
        rightLabel: 'Realza percepción de sal, aporta frescura y frena oxidación',
      },
      {
        id: 'i-grasa',
        leftLabel: 'Aceite o manteca en el sofrito inicial',
        rightLabel: 'Transporta compuestos aromáticos liposolubles y conduce calor',
      },
      {
        id: 'i-chile',
        leftLabel: 'Tueste breve de chiles secos sin quemar semillas',
        rightLabel: 'Despierta notas frutales y ahumadas sin volverlas amargas',
      },
      {
        id: 'i-sal-temprana',
        leftLabel: 'Sal temprana sobre cebolla en sartén',
        rightLabel: 'Acelera liberación de agua y favorece dorado parejo',
      },
    ],
  },
  {
    id: 'gym-ingredientes-2',
    skillId: 'ingredientes',
    mechanic: 'error_detection',
    difficulty: 'intermedio',
    title: 'Tratamiento de especias y ajo en calor',
    subtitle: 'Detección en cocción aromática',
    prompt: 'Auditá este arranque de sofrito y detectá por qué resultó amargo.',
    scenarioContext: 'Sofrito aromático para mole o salsa de tomate rápida.',
    scienceWhy:
      'El ajo picado fino tiene poco agua y alto azúcar: se quema por encima de 160 °C en segundos generando compuestos amargos.',
    relatedBookIds: ['book-mexicana', 'book-italiana'],
    relatedCategory: 'mexicana',
    lines: [
      {
        id: 's1',
        text: 'Calentar aceite a fuego alto hasta que empiece a humear levemente.',
        isError: false,
        reason: 'Aunque conviene fuego medio para sofrito, el fallo crítico ocurre al ordenarlos.',
      },
      {
        id: 's2',
        text: 'Echar primero el ajo picado muy fino y el pimentón seco durante 2 minutos antes que la cebolla.',
        isError: true,
        reason:
          'El ajo fino y el pimentón se queman en segundos en aceite muy caliente, volviendo amarga toda la base.',
      },
      {
        id: 's3',
        text: 'Agregar tomate triturado luego para desglasar el fondo.',
        isError: false,
        reason: 'La acidez y humedad del tomate detienen el tostado y levantan sabor del fondo.',
      },
    ],
    fixOptions: [
      {
        id: 'fix-order',
        label: 'Rehogar primero la cebolla con su humedad y sumar ajo y pimentón al final a fuego bajo',
        isCorrect: true,
        feedback: 'Exacto: la humedad de la cebolla amortigua el calor y protege al ajo y al pimentón.',
      },
      {
        id: 'fix-sugar',
        label: 'Dejar el ajo quemado y taparlo con dos cucharadas de azúcar',
        isCorrect: false,
        feedback: 'El azúcar enmascara apenas el sabor, pero el amargor de pirólisis persiste.',
      },
    ],
  },

  // 5. SALSAS Y EMULSIONES
  {
    id: 'gym-emulsiones-1',
    skillId: 'salsas_emulsiones',
    mechanic: 'sequence',
    difficulty: 'principiante',
    title: 'Secuencia exacta de una emulsión con yema y queso',
    subtitle: 'Orden técnico paso a paso',
    prompt: 'Ordená los pasos para lograr una salsa carbonara sedosa sin que el huevo se vuelva revuelto.',
    scienceWhy:
      'La yema coagula cerca de 65–70 °C; trabajar fuera del fuego directo usando calor residual y agua almidonada mantiene una emulsión estable.',
    relatedBookIds: ['book-italiana'],
    relatedCategory: 'italiana',
    correctSteps: [
      'Mezclar yemas, queso rallado fino y pimienta negra en un bowl hasta formar pasta densa.',
      'Reservar un cucharón del agua de cocción rica en almidón antes de colar la pasta.',
      'Retirar la sartén con el guanciale/panceta del fuego directo para templar.',
      'Incorporar la pasta caliente con un poco de agua almidonada y mezclar.',
      'Volcar la pasta de yema y queso fuera de la hornalla removiendo enérgicamente hasta emulsionar.',
    ],
  },
  {
    id: 'gym-emulsiones-2',
    skillId: 'salsas_emulsiones',
    mechanic: 'simulation',
    difficulty: 'intermedio',
    title: 'Estabilizar una vinagreta o emulsión tibia',
    subtitle: 'Simulación de fases y textura',
    prompt: 'Tu emulsión se está cortando en gotas de aceite separadas del líquido ácido.',
    situation:
      'Agregaste todo el aceite de golpe sobre el vinagre sin ningún puente emulsionante.',
    targetOutcome: 'Emulsión estable, brillante y homogénea sin separación inmediata.',
    scienceWhy:
      'Agregar la fase dispersa (aceite) en hilo lento bajo agitación continua con un agente anfifílico (mostaza/yema/miel) reduce el tamaño de gota.',
    relatedBookIds: ['book-saludable', 'book-italiana'],
    relatedCategory: 'saludable',
    variables: [
      {
        id: 'em-agente',
        label: 'Puente emulsionante',
        options: [
          {
            id: 'em-mostaza',
            label: '1 cdita de mostaza (mucílagos que estabilizan interfaz agua-aceite)',
            isOptimal: true,
            effectNote: 'Estabiliza físicamente las microgotas de aceite dispersas.',
          },
          {
            id: 'em-agua',
            label: 'Más agua fría sin emulsionante',
            isOptimal: false,
            effectNote: 'Aumenta la fase acuosa pero vuelve a separarse en segundos.',
          },
        ],
      },
      {
        id: 'em-incorporacion',
        label: 'Forma de incorporar el aceite',
        options: [
          {
            id: 'em-golpe',
            label: 'Volcar todo el aceite de una sola vez y revolver despacio',
            isOptimal: false,
            effectNote: 'Las fases se invierten y la emulsión se rompe.',
          },
          {
            id: 'em-hilo',
            label: 'Incorporar en hilo fino batiendo de forma constante',
            isOptimal: true,
            effectNote: 'Permite fragmentar el aceite en gotas microscópicas estables.',
          },
        ],
      },
    ],
  },

  // 6. MASAS Y PASTAS
  {
    id: 'gym-masas-1',
    skillId: 'masas_pastas',
    mechanic: 'experimentation',
    difficulty: 'principiante',
    title: 'El poder oculto de la autólisis en panadería',
    subtitle: 'Experimentación en panificación',
    prompt: 'Mezclás harina y agua dejando reposar 40 minutos antes de sumar sal, masa madre y amasar.',
    hypothesisPrompt: '¿Qué efecto real produce este reposo previo sin amasado?',
    variableChange: 'Reposo harina+agua (autólisis) vs. amasar todo junto sin reposo.',
    scienceWhy:
      'La hidratación pasiva permite que glutenina y gliadina se enlacen naturalmente y que enzimas proteasas relajen la extensibilidad.',
    relatedBookIds: ['book-panaderia', 'book-italiana'],
    relatedCategory: 'panaderia',
    options: [
      {
        id: 'aut-1',
        label: 'Se desarrolla red de gluten con mucho menos esfuerzo mecánico y mejor extensibilidad',
        isCorrect: true,
        outcomeExplanation:
          'Exacto: la masa queda más elástica, fácil de plegar y con miga más abierta sin sobreoxidarla.',
      },
      {
        id: 'aut-2',
        label: 'Mata las levaduras antes de empezar a fermentar',
        isCorrect: false,
        outcomeExplanation:
          'En la autólisis clásica la levadura todavía no se incorporó; al contrario, prepara el entorno ideal.',
      },
      {
        id: 'aut-3',
        label: 'Seca la masa evaporando toda el agua',
        isCorrect: false,
        outcomeExplanation:
          'Al estar tapada, el agua queda ligada a las proteínas y al almidón dañado de la harina.',
      },
    ],
  },
  {
    id: 'gym-masas-2',
    skillId: 'masas_pastas',
    mechanic: 'sequence',
    difficulty: 'avanzado',
    title: 'Secuencia de masa laminada y fermentación controlada',
    subtitle: 'Orden de panadería artesanal',
    prompt: 'Ordená el proceso correcto para que las láminas de manteca no se fundan dentro de la masa.',
    scienceWhy:
      'Si la manteca supera ~24–26 °C se absorbe en la harina perdiendo capas de hojaldrado y vapor.',
    relatedBookIds: ['book-panaderia', 'book-reposteria'],
    relatedCategory: 'panaderia',
    correctSteps: [
      'Amasar el amasijo base, bolear y enfriar por completo en heladera antes de empastar.',
      'Encerrar el bloque de manteca maleable pero fría (12–14 °C) con textura similar a la masa.',
      'Realizar el primer pliegue simple manteniendo bordes rectos y llevar nuevamente a frío.',
      'Completar los pliegues restantes con descansos fríos intermedios para relajar el gluten.',
      'Formar piezas y fermentar a ~25–26 °C (nunca por encima de 28 °C) antes de hornear.',
    ],
  },

  // 7. TEMPERATURAS
  {
    id: 'gym-temp-1',
    skillId: 'temperaturas',
    mechanic: 'simulation',
    difficulty: 'principiante',
    title: 'Calibrar horno y baño María para un flan liso',
    subtitle: 'Simulación de control térmico',
    prompt: 'Preparás un flan clásico de huevos, leche y azúcar.',
    situation:
      'Querés una textura sedosa, sin hoyuelos ni olor a huevo hervido.',
    targetOutcome: 'Coagulación uniforme y cremosa alrededor de 82–84 °C internos.',
    scienceWhy:
      'Si el agua del baño María hierve a 100 °C, forma burbujas de vapor atrapadas en el flan coagulado y provoca sinéresis (pérdida de suero).',
    relatedBookIds: ['book-reposteria', 'book-argentina'],
    relatedCategory: 'reposteria',
    variables: [
      {
        id: 'flan-horno',
        label: 'Temperatura de horno',
        options: [
          {
            id: 'horno-alto',
            label: '210 °C para que cuaje rápido',
            isOptimal: false,
            effectNote: 'El agua del baño hierve vigorosamente y llena el flan de agujeritos.',
          },
          {
            id: 'horno-suave',
            label: '150–160 °C suaves a baño María con agua tibia inicial',
            isOptimal: true,
            effectNote: 'Permite coagulación lenta sin ebullición del agua circundante.',
          },
        ],
      },
      {
        id: 'flan-punto',
        label: 'Indicador para retirar del horno',
        options: [
          {
            id: 'centro-temblor',
            label: 'Bordes firmes y centro levemente tembloroso tipo gelatina',
            isOptimal: true,
            effectNote: 'El calor residual termina de asentar el centro al enfriarse.',
          },
          {
            id: 'centro-duro',
            label: 'Esperar hasta que esté totalmente rígido e inflado',
            isOptimal: false,
            effectNote: 'Sobrecocción: la proteína se contrae en exceso y libera líquido.',
          },
        ],
      },
    ],
  },
  {
    id: 'gym-temp-2',
    skillId: 'temperaturas',
    mechanic: 'error_detection',
    difficulty: 'intermedio',
    title: 'Control térmico en fritura de milanesas',
    subtitle: 'Auditoría térmica',
    prompt: 'Las milanesas salieron grasosas por fuera y con el empanado despegado. Detectá la causa.',
    scenarioContext: 'Fritura en sartén profunda con aceite de girasol.',
    scienceWhy:
      'Por debajo de 160 °C el agua del alimento no genera suficiente presión de vapor hacia afuera y el aceite penetra en la cobertura.',
    relatedBookIds: ['book-argentina'],
    relatedCategory: 'argentina',
    lines: [
      {
        id: 'fr1',
        text: 'Empanar presionando firme el pan rallado y dejar orear unos minutos.',
        isError: false,
        reason: 'La presión mejora la adhesión de la huevada al pan.',
      },
      {
        id: 'fr2',
        text: 'Sumergir cuatro milanesas recién salidas de heladera juntas en aceite apenas tibio (135 °C).',
        isError: true,
        reason:
          'El aceite frío + sobrecarga impiden crear costra inmediata, absorbiendo grasa y desprendiendo el pan.',
      },
      {
        id: 'fr3',
        text: 'Escurrir sobre rejilla metálica al finalizar.',
        isError: false,
        reason: 'La rejilla evita que el vapor inferior humedezca el crocante.',
      },
    ],
    fixOptions: [
      {
        id: 'fix-175',
        label: 'Precalentar aceite a 170–175 °C y freír de a 1 o 2 piezas para no desplomar la temperatura',
        isCorrect: true,
        feedback: 'Correcto: la ebullición superficial instantánea sella la corteza y expulsa exceso de aceite.',
      },
      {
        id: 'fix-tapar',
        label: 'Tapar la sartén mientras se fríen a fuego mínimo',
        isCorrect: false,
        feedback: 'El vapor atrapado ablanda el pan rallado y arruina el crocante.',
      },
    ],
  },

  // 8. ORGANIZACION Y PLANIFICACION
  {
    id: 'gym-org-1',
    skillId: 'organizacion',
    mechanic: 'sequence',
    difficulty: 'principiante',
    title: 'Planificar mise en place de servicio en casa',
    subtitle: 'Secuencia de organización',
    prompt: 'Ordená cómo planificarías un plato compuesto (proteína + salsa + guarnición) para no improvisar sobre la marcha.',
    scienceWhy:
      'Separar preparación previa, cocciones largas y terminaciones sensibles evita sobrecocciones y quemados.',
    relatedBookIds: ['book-saludable', 'book-mexicana', 'book-argentina'],
    correctSteps: [
      'Leer toda la preparación y reunir ingredientes, balanza, bowls y utensilios (mise en place).',
      'Ejecutar cortes de vegetales, marinados o blanqueados que requieren frío o tiempo previo.',
      'Iniciar la preparación de cocción más larga o que tolera espera caliente.',
      'Cocinar al último minuto la proteína o salsa sensible al calor.',
      'Ajustar acidez/sal final, emplatar en caliente y servir de inmediato.',
    ],
  },
  {
    id: 'gym-org-2',
    skillId: 'organizacion',
    mechanic: 'technique_combo',
    difficulty: 'intermedio',
    title: 'Coordinar relleno de empanadas sin contratiempos',
    subtitle: 'Estrategia y logística',
    prompt: 'Tenés que hornear 24 empanadas crujientes sin que se rompan en el armado ni se sequen.',
    goalDescription: 'Elegí las 2 decisiones organizativas indispensables para lograrlo.',
    scienceWhy:
      'La grasa del recado necesita tiempo de heladera para solidificar; el horno requiere precalentamiento previo para golpe térmico inicial.',
    relatedBookIds: ['book-argentina'],
    relatedCategory: 'argentina',
    requiredCount: 2,
    idealSequenceHint: 'Preparar recado con anticipación y hornear con golpe fuerte precalentado.',
    techniques: [
      {
        id: 'org-frio',
        name: 'Preparar y enfriar el recado al menos 2 h antes de armar',
        role: 'Solidifica grasa/caldo evitando roturas en la masa durante el repulgue',
        isRequired: true,
      },
      {
        id: 'org-preheat',
        name: 'Precalentar horno fuerte (220–230 °C) antes de terminar el repulgue',
        role: 'Permite cocción rápida que dora la masa antes de que hierva el relleno',
        isRequired: true,
      },
      {
        id: 'org-caliente',
        name: 'Armar las tapas con el relleno recién salido de la olla',
        role: 'Derrite la grasa de la masa y abre los pliegues en minutos',
        isRequired: false,
      },
      {
        id: 'org-horno-frio',
        name: 'Meter al horno apagado para que suba despacio la temperatura',
        role: 'Reseca el relleno y deja la masa blanda y pálida',
        isRequired: false,
      },
    ],
  },

  // 9. SEGURIDAD ALIMENTARIA
  {
    id: 'gym-seguridad-1',
    skillId: 'seguridad',
    mechanic: 'error_detection',
    difficulty: 'principiante',
    title: 'Inspector de inocuidad en la mesada',
    subtitle: 'Seguridad alimentaria real',
    prompt: 'Revisá esta rutina con pollo crudo y vegetales frescos e identificá el riesgo grave.',
    scenarioContext: 'Preparación simultánea de milanesas de pollo y ensalada fresca.',
    scienceWhy:
      'Campylobacter y Salmonella presentes en ave cruda sobreviven en tablas de madera/plástico y contaminan alimentos listos para consumir sin cocción posterior.',
    relatedBookIds: ['book-saludable', 'book-argentina'],
    relatedCategory: 'saludable',
    lines: [
      {
        id: 'seg1',
        text: 'Lavarse las manos con agua y jabón 20 segundos antes de empezar.',
        isError: false,
        reason: 'Higiene base indispensable.',
      },
      {
        id: 'seg2',
        text: 'Limpiar el pollo sobre una tabla, pasarle un repasador húmedo rápido y picar allí mismo el tomate de la ensalada.',
        isError: true,
        reason:
          'Contaminación cruzada directa: un repasador no desinfecta bacterias de ave cruda que luego irán al tomate crudo.',
      },
      {
        id: 'seg3',
        text: 'Mantener la carne refrigerada por debajo de 5 °C hasta el momento de empanar.',
        isError: false,
        reason: 'Mantiene el alimento fuera de la zona de peligro térmico.',
      },
    ],
    fixOptions: [
      {
        id: 'fix-sep',
        label: 'Usar tablas y cuchillos separados (o lavar con detergente y desinfectar entre uso) y cortar vegetales primero',
        isCorrect: true,
        feedback: 'Correcto: separar crudo de listo para consumo y sanitizar utensilios elimina el riesgo cruzado.',
      },
      {
        id: 'fix-limon',
        label: 'Exprimir limón sobre la tabla usada para desinfectarla al instante',
        isCorrect: false,
        feedback: 'El jugo de limón no reemplaza el lavado con detergente y desinfectante apto.',
      },
    ],
  },
  {
    id: 'gym-seguridad-2',
    skillId: 'seguridad',
    mechanic: 'association',
    difficulty: 'intermedio',
    title: 'Temperaturas seguras y cadena de frío',
    subtitle: 'Asociación de inocuidad',
    prompt: 'Conectá cada rango térmico o práctica con su criterio real de seguridad alimentaria.',
    scienceWhy:
      'Entre 5 °C y 60 °C las bacterias patógenas se multiplican rápidamente; el control de tiempo y temperatura es la barrera principal.',
    relatedBookIds: ['book-argentina', 'book-saludable', 'book-mexicana'],
    pairs: [
      {
        id: 'z-peligro',
        leftLabel: '5 °C a 60 °C (Zona de peligro térmico)',
        rightLabel: 'No dejar alimentos cocidos o perecederos más de 2 h en este rango',
      },
      {
        id: 'z-descongelar',
        leftLabel: 'Descongelado seguro de carnes',
        rightLabel: 'En heladera (<5 °C) en recipiente cerrado, nunca sobre mesada tibia',
      },
      {
        id: 'z-enfriado',
        leftLabel: 'Enfriar olla grande de guiso o relleno',
        rightLabel: 'Dividir en recipientes bajos para cruzar rápido la zona de peligro',
      },
      {
        id: 'z-ave',
        leftLabel: 'Cocción segura de pollo',
        rightLabel: 'Alcanzar al menos 74 °C en el centro de la pieza más gruesa',
      },
    ],
  },
];
