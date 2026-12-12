import {
  AnyGameScenario,
  ChefChallengeScenario,
  FlavorLabScenario,
  GameDefinition,
  GameDifficulty,
  GameId,
  GastroDetectiveScenario,
  RescueDishScenario,
  TechniqueDuelScenario,
  TimeAttackScenario,
} from '../types/games';

export const GAME_DEFINITIONS: GameDefinition[] = [
  {
    id: 'chef_challenge',
    title: 'Desafío de Chef',
    shortTitle: 'Desafío de Chef',
    tagline: 'Seleccioná ingredientes, elegí utensilio, regulá el fuego y cociná en orden.',
    categoryFocus: 'Simulación de cocina',
    mechanicSummary: 'Despensa limitada · Hornalla 2D · Secuencia de cocción',
    maxXpByDifficulty: { principiante: 30, intermedio: 45, experto: 65 },
  },
  {
    id: 'rescue_dish',
    title: 'Rescatá el Plato',
    shortTitle: 'Rescatá el Plato',
    tagline: 'Diagnosticá qué salió mal en la cocina y aplicá rescates reales con fundamento.',
    categoryFocus: 'Estrategia culinaria',
    mechanicSummary: 'Diagnóstico técnico · Intervención en cocina',
    maxXpByDifficulty: { principiante: 30, intermedio: 45, experto: 65 },
  },
  {
    id: 'flavor_lab',
    title: 'Laboratorio de Sabores',
    shortTitle: 'Laboratorio',
    tagline: 'Experimentá con salado, ácido, dulce, amargo y umami hasta lograr armonía.',
    categoryFocus: 'Química y sabor',
    mechanicSummary: 'Mezclador interactivo · Medidor de 5 sabores',
    maxXpByDifficulty: { principiante: 30, intermedio: 45, experto: 65 },
  },
  {
    id: 'technique_duel',
    title: 'Duelo de Técnicas',
    shortTitle: 'Duelo de Técnicas',
    tagline: 'Decidí método de cocción, intensidad de calor y medio para cada alimento.',
    categoryFocus: 'Técnica real',
    mechanicSummary: 'Cocina ilustrada 2D · Calor y humedad',
    maxXpByDifficulty: { principiante: 30, intermedio: 45, experto: 65 },
  },
  {
    id: 'time_attack',
    title: 'Cocina Contrarreloj',
    shortTitle: 'Contrarreloj',
    tagline: 'Organizá estaciones y tiempos para que todos los componentes salgan en su punto.',
    categoryFocus: 'Organización',
    mechanicSummary: 'Línea de tiempo · Estaciones en paralelo',
    maxXpByDifficulty: { principiante: 30, intermedio: 45, experto: 65 },
  },
  {
    id: 'gastro_detective',
    title: 'Detective Gastronómico',
    shortTitle: 'Detective',
    tagline: 'Inspeccioná fichas de cocina y detectá errores de técnica, temperatura e higiene.',
    categoryFocus: 'Ojo clínico',
    mechanicSummary: 'Auditoría interactiva · Pistas opcionales',
    maxXpByDifficulty: { principiante: 30, intermedio: 45, experto: 65 },
  },
];

export const CHEF_CHALLENGE_SCENARIOS: ChefChallengeScenario[] = [
  {
    id: 'chef-arroz-huevo',
    gameId: 'chef_challenge',
    difficulty: 'principiante',
    title: 'Salteado rápido de arroz con huevo y tomate',
    subtitle: 'Aprovechamiento cotidiano en una sola sartén',
    category: 'saludable',
    illustrationKey: 'bowl',
    objective: 'Preparar un plato sabroso, suelto y nutritivo sin pastosidades.',
    situation:
      'Tenés arroz blanco ya cocido de ayer, huevos frescos, cebolla, tomate maduro y algunos extras en la heladera.',
    availableIngredients: [
      {
        id: 'ing-cebolla',
        name: 'Cebolla picada',
        role: 'aromatic',
        note: 'Aporta dulzor base si se rehoga primero.',
      },
      {
        id: 'ing-tomate',
        name: 'Tomate en cubos',
        role: 'base',
        note: 'Suma jugosidad y acidez suave sin ahogar el arroz.',
      },
      {
        id: 'ing-arroz',
        name: 'Arroz cocido frío',
        role: 'base',
        note: 'Al estar frío y seco, los granos se doran sueltos.',
      },
      {
        id: 'ing-huevo',
        name: 'Huevos batidos',
        role: 'protein',
        note: 'Se agregan al final en un hueco caliente para cuajar tiernos.',
      },
      {
        id: 'ing-aceite',
        name: 'Aceite neutro',
        role: 'aromatic',
        note: 'Medio graso necesario para saltear sin pegar.',
      },
      {
        id: 'ing-agua',
        name: 'Agua fría abundante',
        role: 'incompatible',
        note: 'Recocer arroz en agua lo vuelve blando y pastoso.',
      },
      {
        id: 'ing-azucar',
        name: 'Azúcar blanco',
        role: 'incompatible',
        note: 'Desbalancea el perfil salado en exceso.',
      },
    ],
    minIngredients: 4,
    maxIngredients: 5,
    requiredIngredientIds: ['ing-cebolla', 'ing-tomate', 'ing-arroz', 'ing-huevo'],
    idealIngredientIds: ['ing-aceite', 'ing-cebolla', 'ing-tomate', 'ing-arroz', 'ing-huevo'],
    incompatibleIngredientIds: ['ing-agua', 'ing-azucar'],
    cookwareOptions: [
      {
        id: 'pan-wide',
        name: 'Sartén amplia o wok',
        description: 'Superficie ancha que evapora humedad rápido y dora el grano.',
      },
      {
        id: 'pot-deep',
        name: 'Olla honda de hervor',
        description: 'Retiene vapor en las paredes y tiende a hervir en vez de saltear.',
      },
    ],
    idealCookwareId: 'pan-wide',
    idealHeat: 'medio',
    heatReason:
      'El fuego medio-alto evapora el agua del tomate y permite cuajar el huevo en segundos sin quemar la cebolla.',
    idealOrderIds: ['ing-aceite', 'ing-cebolla', 'ing-tomate', 'ing-arroz', 'ing-huevo'],
    orderExplanation:
      'Primero se calienta el aceite y se rehoga la cebolla; luego el tomate suelta su jugo controlado; recién ahí entra el arroz frío para calentarse y absorber sabor, dejando el huevo batido para el final.',
    safetyNote:
      'El arroz cocido sobrante debe conservarse refrigerado por debajo de 5 °C y recalentarse bien caliente (al menos 74 °C) antes de servir.',
  },
  {
    id: 'chef-milanesa-dorada',
    gameId: 'chef_challenge',
    difficulty: 'intermedio',
    title: 'Milanesa crocante con apanado firme',
    subtitle: 'Control de adherencia, temperatura de fritura y escurrido',
    category: 'argentina',
    linkedRecipeId: 'rec-milanesa',
    illustrationKey: 'milanesa',
    objective: 'Lograr una costra adherida, dorada y seca al paladar.',
    situation:
      'Querés cocinar filetes finos de nalga para cuatro personas sin que el pan rallado se desprenda en el aceite.',
    availableIngredients: [
      {
        id: 'ing-nalga',
        name: 'Filetes finos de nalga',
        role: 'protein',
        note: 'Corte magro y parejo si se retiran nervios.',
      },
      {
        id: 'ing-huevada',
        name: 'Huevos batidos con ajo y perejil',
        role: 'aromatic',
        note: 'Líquido ligante y aromático para fijar el pan.',
      },
      {
        id: 'ing-pan',
        name: 'Pan rallado fino',
        role: 'base',
        note: 'Cobertura crocante si se presiona firme con la palma.',
      },
      {
        id: 'ing-aceite-fritura',
        name: 'Aceite para fritura limpia',
        role: 'base',
        note: 'Debe alcanzar 170–175 °C para sellar al instante.',
      },
      {
        id: 'ing-rejilla',
        name: 'Sal y rejilla de escurrido',
        role: 'acid_finish',
        note: 'Permite circular aire debajo y mantiene la base crocante.',
      },
      {
        id: 'ing-leche-fria',
        name: 'Leche en exceso sobre el pan',
        role: 'incompatible',
        note: 'Humedecer el pan rallado lo vuelve pasta gomosa.',
      },
    ],
    minIngredients: 4,
    maxIngredients: 5,
    requiredIngredientIds: ['ing-nalga', 'ing-huevada', 'ing-pan', 'ing-aceite-fritura'],
    idealIngredientIds: [
      'ing-nalga',
      'ing-huevada',
      'ing-pan',
      'ing-aceite-fritura',
      'ing-rejilla',
    ],
    incompatibleIngredientIds: ['ing-leche-fria'],
    cookwareOptions: [
      {
        id: 'pan-deep-oil',
        name: 'Sartén profunda con aceite a 175 °C',
        description: 'Permite inmersión pareja sin enfriar el aceite al entrar la carne.',
      },
      {
        id: 'pan-cold-butter',
        name: 'Sartén apenas untada con manteca',
        description: 'La manteca quema rápido y no dora de forma uniforme el empanado.',
      },
    ],
    idealCookwareId: 'pan-deep-oil',
    idealHeat: 'medio',
    heatReason:
      'Mantener fuego medio-fuerte sostiene el aceite cerca de 175 °C: si cae por debajo de 150 °C el empanado absorbe grasa; si supera 190 °C se quema por fuera dejando cruda la carne.',
    idealOrderIds: ['ing-nalga', 'ing-huevada', 'ing-pan', 'ing-aceite-fritura', 'ing-rejilla'],
    orderExplanation:
      'Se empareja y limpia la carne, se sumerge en huevada condimentada, se presiona en pan rallado seco, se fríe en aceite caliente y se escurre sobre rejilla metálica.',
    safetyNote:
      'Usá pinzas distintas o lavalas al manipular carne cruda y luego retirar milanesas ya cocidas para evitar contaminación cruzada.',
  },
  {
    id: 'chef-carbonara-romana',
    gameId: 'chef_challenge',
    difficulty: 'experto',
    title: 'Carbonara romana emulsionada sin crema',
    subtitle: 'Precisión térmica entre yemas, queso curado y almidón',
    category: 'italiana',
    linkedRecipeId: 'rec-carbonara',
    illustrationKey: 'carbonara',
    image: '/src/assets/images/dish_pasta_carbonara_1796754477461.jpg',
    objective: 'Conseguir una salsa brillante y sedosa sin coagular el huevo.',
    situation:
      'Tenés que emulsionar pasta caliente con yemas y queso Pecorino sin usar crema de leche ni terminar con huevo revuelto.',
    availableIngredients: [
      {
        id: 'ing-guanciale',
        name: 'Guanciale en bastones',
        role: 'protein',
        note: 'Se rinde desde sartén fría para liberar grasa limpia.',
      },
      {
        id: 'ing-spaghetti',
        name: 'Spaghetti al dente',
        role: 'base',
        note: 'Aporta cuerpo y temperatura controlada.',
      },
      {
        id: 'ing-agua-coccion',
        name: 'Agua almidonada de la pasta',
        role: 'acid_finish',
        note: 'El almidón estabiliza la emulsión de grasa y yema.',
      },
      {
        id: 'ing-yemas-pecorino',
        name: 'Yemas + Pecorino + pimienta',
        role: 'aromatic',
        note: 'Pasta densa que se incorpora fuera del fuego.',
      },
      {
        id: 'ing-crema',
        name: 'Crema de leche espesa',
        role: 'incompatible',
        note: 'Enmascara el sabor del pecorino y reemplaza la emulsión real.',
      },
      {
        id: 'ing-ajo-quemado',
        name: 'Ajo picado a fuego máximo',
        role: 'incompatible',
        note: 'Se amarga rápido y no pertenece a la carbonara clásica.',
      },
    ],
    minIngredients: 4,
    maxIngredients: 4,
    requiredIngredientIds: [
      'ing-guanciale',
      'ing-spaghetti',
      'ing-agua-coccion',
      'ing-yemas-pecorino',
    ],
    idealIngredientIds: [
      'ing-guanciale',
      'ing-spaghetti',
      'ing-agua-coccion',
      'ing-yemas-pecorino',
    ],
    incompatibleIngredientIds: ['ing-crema', 'ing-ajo-quemado'],
    cookwareOptions: [
      {
        id: 'pan-off-heat',
        name: 'Sartén amplia fuera del fuego al emulsionar',
        description: 'Aprovecha solo el calor residual de la pasta por debajo de 68 °C.',
      },
      {
        id: 'pan-high-flame',
        name: 'Sartén sobre hornalla encendida al máximo',
        description: 'Supera los 75 °C y coagula las yemas en grumos secos.',
      },
    ],
    idealCookwareId: 'pan-off-heat',
    idealHeat: 'bajo',
    heatReason:
      'El guanciale rinde mejor a fuego medio-bajo y la emulsión de yemas debe hacerse con el fuego apagado (por debajo de ~68 °C) para lograr textura de crema sin cuajar.',
    idealOrderIds: ['ing-guanciale', 'ing-spaghetti', 'ing-agua-coccion', 'ing-yemas-pecorino'],
    orderExplanation:
      'Primero se dora el guanciale y se apaga la hornalla; luego se pasa la pasta al dente con un poco de agua almidonada para templar la sartén, y al final se bate enérgicamente la mezcla de yemas y pecorino.',
    safetyNote:
      'Utilizá huevos frescos limpios con cáscara intacta; el calor residual de la pasta tibia pasteuriza parcialmente sin llegar al punto de coagulación brusca.',
  },
];

export const RESCUE_DISH_SCENARIOS: RescueDishScenario[] = [
  {
    id: 'rescue-salsa-salada',
    gameId: 'rescue_dish',
    difficulty: 'principiante',
    title: 'Salsa de tomate demasiado salada',
    subtitle: 'Corrección real de concentración sin mitos de cocina',
    category: 'italiana',
    illustrationKey: 'crema',
    crisisTitle: 'Tu salsa redujo demasiado y quedó pasada de sal',
    kitchenContext:
      'Cocinaste una salsa de tomate 40 minutos destapada. Al concentrarse el líquido, el nivel de sal quedó agresivo.',
    symptomMeterLabel: 'Exceso de concentración salina',
    causes: [
      {
        id: 'cause-reduction',
        label: 'Se evaporó demasiada agua y concentró la sal existente',
        isCorrect: true,
        feedback: 'Exacto: la sal no se evapora con el vapor, así que al reducir la salsa aumenta su concentración.',
      },
      {
        id: 'cause-cold-pan',
        label: 'La sartén estaba demasiado fría al principio',
        isCorrect: false,
        feedback: 'La temperatura inicial no crea sal; el problema es la reducción del volumen líquido.',
      },
      {
        id: 'cause-tomato-skin',
        label: 'El tomate no fue pelado antes de triturar',
        isCorrect: false,
        feedback: 'La piel puede aportar textura rústica, pero no exceso de sodio.',
      },
    ],
    actions: [
      {
        id: 'act-dilute',
        label: 'Diluir con tomate triturado o caldo sin sal',
        detail: 'Aumenta el volumen total manteniendo el perfil de la salsa.',
        isValid: true,
        feedback: 'Correcto: ampliar el volumen con base sin sal baja realmente la proporción de sodio por cucharada.',
      },
      {
        id: 'act-acid-fat',
        label: 'Suavizar la percepción con un toque graso o dulce equilibrado',
        detail: 'Una cucharada de oliva/ricotta o pizca moderada suaviza el filo salado.',
        isValid: true,
        feedback: 'Válido como complemento: la grasa recubre el paladar y atenúa el impacto directo de la sal.',
      },
      {
        id: 'act-raw-potato',
        label: 'Poner una papa cruda entera para que "absorba toda la sal"',
        detail: 'Truco popular repetido en redes.',
        isValid: false,
        feedback: 'Mito culinario: la papa absorbe líquido con sal en la misma proporción que la salsa, así que apenas modifica la salinidad.',
      },
      {
        id: 'act-boil-more',
        label: 'Hervir 20 minutos más a fuego fuerte',
        detail: 'Para intentar evaporar la sal.',
        isValid: false,
        feedback: 'Empeora el problema: se evapora más agua y queda aún más salada.',
      },
    ],
    maxSelectableActions: 2,
    culinaryScience:
      'La única forma química de bajar la concentración real de sal es diluir con líquido o base sin sal (tomate natural, caldo sin sal o agua), ajustando luego acidez y cuerpo.',
  },
  {
    id: 'rescue-carbonara-cortada',
    gameId: 'rescue_dish',
    difficulty: 'intermedio',
    title: 'Emulsión de yemas a punto de cortarse',
    subtitle: 'Rescate térmico de salsa sedosa antes de que coagule',
    category: 'italiana',
    linkedRecipeId: 'rec-carbonara',
    illustrationKey: 'carbonara',
    image: '/src/assets/images/dish_pasta_carbonara_1796754477461.jpg',
    crisisTitle: 'La salsa de tu pasta empezó a separarse y verse granulosa',
    kitchenContext:
      'Al mezclar las yemas con el queso sobre la pasta caliente, la base perdió brillo y comenzó a espesar demasiado rápido.',
    symptomMeterLabel: 'Riesgo de coagulación proteica',
    causes: [
      {
        id: 'cause-heat-emulsion',
        label: 'Exceso de temperatura y falta de agua almidonada para dispersar grasa y proteína',
        isCorrect: true,
        feedback: 'Exacto: arriba de ~68–70 °C las proteínas de la yema se enlazan de golpe y expulsan el líquido.',
      },
      {
        id: 'cause-too-much-pepper',
        label: 'Demasiada pimienta negra recién molida',
        isCorrect: false,
        feedback: 'La pimienta aporta aroma, no rompe emulsiones.',
      },
      {
        id: 'cause-pasta-shape',
        label: 'Usar pasta larga en lugar de pasta corta',
        isCorrect: false,
        feedback: 'El formato no corta la salsa; lo hace el exceso de calor.',
      },
    ],
    actions: [
      {
        id: 'act-off-heat-water',
        label: 'Retirar de inmediato del calor y batir con agua tibia almidonada',
        detail: 'Baja la temperatura y reintroduce fase acuosa ligante.',
        isValid: true,
        feedback: 'Bien hecho: enfriar rápido el fondo y emulsionar con almidón recupera la cremosidad si aún no coaguló por completo.',
      },
      {
        id: 'act-fresh-yolk',
        label: 'Pasar a un bol templado y emulsionar con una yema fresca extra',
        detail: 'La lecitina de la yema ayuda a unir de nuevo grasa y agua.',
        isValid: true,
        feedback: 'Válido: la lecitina fresca actúa como puente emulsionante en un recipiente fuera del calor directo.',
      },
      {
        id: 'act-high-heat',
        label: 'Subir la hornalla para fundir el queso más rápido',
        detail: 'Aplicar calor intenso directo.',
        isValid: false,
        feedback: 'Peligroso: transforma las yemas en huevo revuelto seco e irreversible.',
      },
      {
        id: 'act-cold-ice',
        label: 'Agregar cubos de hielo directo a la sartén',
        detail: 'Choque térmico extremo.',
        isValid: false,
        feedback: 'Solidifica la grasa del guanciale y el queso en grumos cerosos.',
      },
    ],
    maxSelectableActions: 2,
    culinaryScience:
      'Las emulsiones con yema son sensibles al calor: bajar de los 68 °C y sumar fase acuosa tibia con almidón recompone la suspensión antes de que la proteína solidifique.',
  },
  {
    id: 'rescue-olla-quemada',
    gameId: 'rescue_dish',
    difficulty: 'experto',
    title: 'Fondo de guiso o crema pegándose al quemarse',
    subtitle: 'Protocolo correcto para salvar el sabor sin contaminar con amargor',
    category: 'argentina',
    linkedRecipeId: 'rec-locro',
    illustrationKey: 'locro',
    crisisTitle: 'Sentís olor a tostado intenso desde el fondo de la olla',
    kitchenContext:
      'Un guiso espeso con zapallo y maíz llevaba 40 minutos sin remover en una hornalla un poco alta. El fondo empezó a adherirse.',
    symptomMeterLabel: 'Riesgo de sabor quemado irreversible',
    causes: [
      {
        id: 'cause-starch-settle',
        label: 'Los almidones se asentaron sin movimiento y se carbonizaron sobre el foco de calor',
        isCorrect: true,
        feedback: 'Correcto: en preparaciones espesas con zapallo o harina, el fondo no circula por convección y se quema rápido.',
      },
      {
        id: 'cause-lid-open',
        label: 'Faltó sal al inicio de la cocción',
        isCorrect: false,
        feedback: 'La sal no evita que el almidón sedimente y se queme.',
      },
      {
        id: 'cause-wooden-spoon',
        label: 'Usar cuchara de madera en lugar de acero',
        isCorrect: false,
        feedback: 'La cuchara de madera es ideal; el error fue no raspar suavemente el fondo a tiempo.',
      },
    ],
    actions: [
      {
        id: 'act-transfer-clean',
        label: 'Cambiar inmediatamente a una olla limpia SIN raspar la costra del fondo',
        detail: 'Se recupera la capa superior intacta y se abandona la parte carbonizada.',
        isValid: true,
        feedback: 'Regla de oro: nunca raspes el fondo quemado porque dispersarías partículas amargas en toda la preparación.',
      },
      {
        id: 'act-gentle-simmer',
        label: 'Bajar a hervor mínimo, sumar un poco de caldo y remover cada 5 minutos',
        detail: 'Estabiliza la cocción en la olla nueva.',
        isValid: true,
        feedback: 'Correcto: más fluidez y fuego suave evitan que vuelva a pegarse.',
      },
      {
        id: 'act-scrape-bottom',
        label: 'Raspar fuerte el fondo negro para mezclar el "sabor dorado"',
        detail: 'Aprovechar todo lo pegado.',
        isValid: false,
        feedback: 'Error grave: no es dorado Maillard, es carbón amargo que arruina el lote completo.',
      },
      {
        id: 'act-sugar-cover',
        label: 'Tapar el sabor a quemado con varias cucharadas de azúcar',
        detail: 'Enmascarar el gusto.',
        isValid: false,
        feedback: 'El azúcar no neutraliza compuestos carbonizados y vuelve pesado el guiso.',
      },
    ],
    maxSelectableActions: 2,
    culinaryScience:
      'Cuando un fondo se quema, los compuestos amargos permanecen concentrados abajo al principio. Trasvasar sin raspar salva hasta el 85% del plato sin arrastrar humo ni carbón.',
  },
];

export const FLAVOR_LAB_SCENARIOS: FlavorLabScenario[] = [
  {
    id: 'flavor-guacamole',
    gameId: 'flavor_lab',
    difficulty: 'principiante',
    title: 'Equilibrio en guacamole tradicional',
    subtitle: 'Balanceá grasa vegetal con acidez fresca, sal y picor',
    category: 'mexicana',
    linkedRecipeId: 'rec-guacamole',
    illustrationKey: 'guacamole',
    dishContext:
      'Partís de pulpa de palta Hass madura: untuosa y rica en grasas saludables, pero naturalmente neutra y propensa a oxidarse.',
    goalDescription:
      'Llevá la acidez y la salinidad al rango ideal sin tapar la suavidad de la palta con exceso de amargor o azúcar.',
    startingProfile: {
      salado: 10,
      acido: 10,
      dulce: 15,
      amargo: 10,
      umami: 45,
    },
    targetRanges: {
      salado: [40, 70],
      acido: [45, 75],
      dulce: [15, 40],
      amargo: [10, 35],
      umami: [45, 80],
    },
    minAdditions: 3,
    maxAdditions: 4,
    ingredients: [
      {
        id: 'fl-lima',
        name: 'Jugo de lima fresca',
        roleLabel: 'Acidez viva',
        delta: { acido: 40, amargo: 5 },
        scienceNote: 'El ácido cítrico corta la untuosidad grasa y frena la enzima que oscurece la palta.',
      },
      {
        id: 'fl-sal-grano',
        name: 'Sal fina o entrefina',
        roleLabel: 'Realce',
        delta: { salado: 40, umami: 10 },
        scienceNote: 'Despierta las notas herbales del cilantro y redondea la grasa.',
      },
      {
        id: 'fl-tomate',
        name: 'Tomate maduro en cubos',
        roleLabel: 'Umami y dulzor',
        delta: { umami: 20, dulce: 12, acido: 12 },
        scienceNote: 'Aporta glutamato natural (umami) y frescura jugosa.',
      },
      {
        id: 'fl-cilantro-chile',
        name: 'Cilantro y chile serrano',
        roleLabel: 'Aromático',
        delta: { amargo: 12, acido: 8, umami: 10 },
        scienceNote: 'Aportan contraste herbal y calidez sin pesar el paladar.',
      },
      {
        id: 'fl-vinagre-blanco',
        name: 'Vinagre destilado fuerte',
        roleLabel: 'Acidez punzante',
        delta: { acido: 38, amargo: 10 },
        scienceNote: 'Funciona como alternativa ácida en emergencia, aunque resulta más directo que la lima.',
      },
      {
        id: 'fl-miel',
        name: 'Miel en cantidad',
        roleLabel: 'Dulzor denso',
        delta: { dulce: 45 },
        scienceNote: 'Desvía el perfil fresco hacia un tono dulce innecesario.',
      },
    ],
    multipleValidNote:
      'Existen varias combinaciones válidas: podés equilibrar con lima + sal + cilantro/chile, o sumar tomate para aportar umami y acidez más suave.',
  },
  {
    id: 'flavor-crema-calabaza',
    gameId: 'flavor_lab',
    difficulty: 'intermedio',
    title: 'Crema de calabaza asada con carácter',
    subtitle: 'Cómo evitar que una sopa dulce quede plana y empalagosa',
    category: 'saludable',
    linkedRecipeId: 'rec-crema-calabaza',
    illustrationKey: 'crema',
    dishContext:
      'La calabaza asada concentra muchos azúcares naturales. Al procesarla con caldo suave, el resultado todavía se siente muy dulce y chato.',
    goalDescription:
      'Equilibrá el dulzor con sal justa, un contraste ácido ligero y profundidad aromática o umami.',
    startingProfile: {
      salado: 15,
      acido: 10,
      dulce: 75,
      amargo: 10,
      umami: 25,
    },
    targetRanges: {
      salado: [45, 75],
      acido: [35, 65],
      dulce: [50, 80],
      amargo: [15, 45],
      umami: [45, 80],
    },
    minAdditions: 3,
    maxAdditions: 4,
    ingredients: [
      {
        id: 'fl-jengibre',
        name: 'Jengibre fresco rallado',
        roleLabel: 'Calidez y amargor fino',
        delta: { amargo: 18, acido: 10, umami: 10 },
        scienceNote: 'El picor cítrico del jengibre corta el dulzor pesado de la calabaza.',
      },
      {
        id: 'fl-sal-marina',
        name: 'Sal marina medida',
        roleLabel: 'Contrapunto',
        delta: { salado: 42, umami: 10 },
        scienceNote: 'Contrasta el azúcar natural y define el sabor vegetal.',
      },
      {
        id: 'fl-limon-gota',
        name: 'Gotas de limón o naranja agria',
        roleLabel: 'Brillo ácido',
        delta: { acido: 35 },
        scienceNote: 'Un toque ácido final despierta el paladar sin volver agria la sopa.',
      },
      {
        id: 'fl-semillas',
        name: 'Semillas tostadas y oliva',
        roleLabel: 'Umami tostado',
        delta: { umami: 28, amargo: 10 },
        scienceNote: 'Las notas tostadas aportan amargor noble y profundidad.',
      },
      {
        id: 'fl-miso-suave',
        name: 'Media cdita de miso blanco o queso estacionado',
        roleLabel: 'Umami intenso',
        delta: { umami: 35, salado: 25 },
        scienceNote: 'Excelente alternativa rica en aminoácidos que profundiza el caldo vegetal.',
      },
      {
        id: 'fl-azucar-morena',
        name: 'Azúcar mascabo',
        roleLabel: 'Dulzor extra',
        delta: { dulce: 35 },
        scienceNote: 'Satura aún más el perfil dulce y vuelve cansador el plato.',
      },
    ],
    multipleValidNote:
      'Podés lograr un plato redondo combinando jengibre + sal + limón + semillas, o usar miso blanco + limón + jengibre como ruta alternativa rica en umami.',
  },
  {
    id: 'flavor-mole-equilibrio',
    gameId: 'flavor_lab',
    difficulty: 'experto',
    title: 'Armonía de salsa oscura de chiles tostados',
    subtitle: 'Control del amargor del cacao y chiles secos mediante sal, grasa y dulzor',
    category: 'mexicana',
    linkedRecipeId: 'rec-mole',
    illustrationKey: 'mole',
    dishContext:
      'Licuaste chiles ancho y pasilla tostados con caldo de pollo. La salsa tiene gran cuerpo, pero se siente amarga y astringente.',
    goalDescription:
      'Domá el amargor del tostado elevando umami, dulzor equilibrado, sal y acidez justa.',
    startingProfile: {
      salado: 20,
      acido: 15,
      dulce: 15,
      amargo: 72,
      umami: 35,
    },
    targetRanges: {
      salado: [45, 75],
      acido: [30, 58],
      dulce: [40, 68],
      amargo: [35, 65],
      umami: [55, 90],
    },
    minAdditions: 3,
    maxAdditions: 4,
    ingredients: [
      {
        id: 'fl-chocolate-70',
        name: 'Chocolate amargo 70% (medido)',
        roleLabel: 'Cuerpo y dulzor sutil',
        delta: { dulce: 22, umami: 20, amargo: 6 },
        scienceNote: 'La manteca de cacao suaviza la astringencia y aporta brillo sedoso.',
      },
      {
        id: 'fl-almendra-sesamo',
        name: 'Almendras y sésamo tostados',
        roleLabel: 'Umami y grasa dulce',
        delta: { umami: 28, dulce: 14, amargo: -10 },
        scienceNote: 'Los frutos secos aportan grasas nobles que amortiguan el amargor.',
      },
      {
        id: 'fl-tomate-asado',
        name: 'Tomate asado con cebolla',
        roleLabel: 'Acidez y umami',
        delta: { acido: 25, umami: 22, dulce: 10 },
        scienceNote: 'Aporta acidez frutal natural que levanta las especias.',
      },
      {
        id: 'fl-sal-mole',
        name: 'Sal fina graduada',
        roleLabel: 'Supresor de amargor',
        delta: { salado: 38, amargo: -16 },
        scienceNote: 'En fisiología del gusto, la sal moderada suprime la percepción del amargor.',
      },
      {
        id: 'fl-pasas-piloncillo',
        name: 'Pasas hidratadas o piloncillo',
        roleLabel: 'Dulzor frutal',
        delta: { dulce: 32, acido: 6, amargo: -8 },
        scienceNote: 'Redondea las aristas secas de los chiles sin invadir como un jarabe.',
      },
      {
        id: 'fl-cafe-puro',
        name: 'Café expreso concentrado extra',
        roleLabel: 'Amargor fuerte',
        delta: { amargo: 32 },
        scienceNote: 'En una base ya amarga, refuerza la astringencia si no se compensa.',
      },
    ],
    multipleValidNote:
      'No hay una única receta rígida: chocolate + almendras + tomate asado + sal funciona genial, igual que pasas + almendras + tomate + sal.',
  },
];

export const TECHNIQUE_DUEL_SCENARIOS: TechniqueDuelScenario[] = [
  {
    id: 'tech-salmon-piel',
    gameId: 'technique_duel',
    difficulty: 'principiante',
    title: 'Piel crujiente y centro jugoso en pescado',
    subtitle: 'Deshidratar superficie vs cocción húmeda',
    category: 'saludable',
    linkedRecipeId: 'rec-salmon',
    illustrationKey: 'salmon',
    ingredientFocus: 'Lomo de salmón con piel bien seca',
    culinaryGoal: 'Conseguir piel crocante sin secar los ácidos grasos del centro.',
    idealTechniqueId: 'sellar',
    idealHeat: 'medio',
    idealMedium: 'seco',
    outcomes: [
      {
        techniqueId: 'sellar',
        label: 'Sellar por el lado de la piel',
        score: 100,
        consequence:
          'La piel seca en contacto directo con la sartén elimina su humedad rápido, dora crocante en el 80% del tiempo y protege la carne.',
        isIdeal: true,
      },
      {
        techniqueId: 'vapor',
        label: 'Cocinar al vapor',
        score: 62,
        consequence:
          'Mantiene el interior tierno y saludable, pero la piel queda blanda y húmeda sin textura crocante.',
        isIdeal: false,
      },
      {
        techniqueId: 'hervir',
        label: 'Hervir en agua turbulenta',
        score: 25,
        consequence:
          'Rompe las láminas musculares del pescado, diluye el sabor en el agua y vuelve gomosa la piel.',
        isIdeal: false,
      },
      {
        techniqueId: 'brasear',
        label: 'Brasear tapado por largo tiempo',
        score: 30,
        consequence:
          'El salmón casi no tiene tejido conectivo duro; sobrecocerlo largo tiempo expulsa sus jugos y lo reseca.',
        isIdeal: false,
      },
    ],
    heatAndMediumNote:
      'Fuego medio-alto en sartén con apenas un hilo de aceite y piel bien seca (sin exceso de líquido) permite dorar sin arrebatar el centro.',
    safetyNote:
      'Para pescados enteros/lomos frescos cocidos, el centro debe quedar opaco y laminarse con facilidad (~60–63 °C según gusto y seguridad).',
  },
  {
    id: 'tech-cerdo-pastor',
    gameId: 'technique_duel',
    difficulty: 'intermedio',
    title: 'Láminas finas marinadas con azúcar frutal',
    subtitle: 'Caramelización rápida sin que la carne hierva en sus jugos',
    category: 'mexicana',
    linkedRecipeId: 'rec-tacos-pastor',
    illustrationKey: 'tacos',
    image: '/src/assets/images/dish_tacos_al_pastor_1796754478064.jpg',
    ingredientFocus: 'Láminas finas de bondiola adobadas con achiote y jugo de naranja',
    culinaryGoal: 'Bordes dorados y caramelizados manteniendo interior tierno.',
    idealTechniqueId: 'saltear',
    idealHeat: 'fuerte',
    idealMedium: 'seco',
    outcomes: [
      {
        techniqueId: 'saltear',
        label: 'Saltear / dorar en plancha caliente en tandas',
        score: 100,
        consequence:
          'El calor fuerte de la plancha o sartén de hierro evapora rápido el líquido del adobo y carameliza bordes por reacción de Maillard.',
        isIdeal: true,
      },
      {
        techniqueId: 'sellar',
        label: 'Sellar a fuego alto sin amontonar',
        score: 92,
        consequence:
          'Muy similar al salteado en plancha: funciona excelente siempre que no sobrecargues la sartén para no generar vapor.',
        isIdeal: true,
      },
      {
        techniqueId: 'hervir',
        label: 'Hervir en su propio adobo líquido',
        score: 35,
        consequence:
          'La carne queda grisácea y sin aromas tostados porque el agua impide superar los 100 °C necesarios para dorar.',
        isIdeal: false,
      },
      {
        techniqueId: 'freir',
        label: 'Freír en inmersión profunda',
        score: 48,
        consequence:
          'Los azúcares del jugo de naranja del adobo se queman rápidamente y ensucian el aceite.',
        isIdeal: false,
      },
    ],
    heatAndMediumNote:
      'Fuego fuerte sobre hierro o plancha amplia (en tandas sin amontonar) evita que suelte líquido y hierva.',
    safetyNote:
      'La carne de cerdo debe alcanzar al menos 63–71 °C internos según el corte; en láminas finas bien doradas se alcanza con rapidez y seguridad.',
  },
  {
    id: 'tech-osobuco-colageno',
    gameId: 'technique_duel',
    difficulty: 'experto',
    title: 'Corte duro rico en colágeno y tendones',
    subtitle: 'Transformar tejido conectivo rígido en gelatina untuosa',
    category: 'argentina',
    linkedRecipeId: 'rec-locro',
    illustrationKey: 'locro',
    ingredientFocus: 'Osobuco o falda en trozos con tejido conectivo',
    culinaryGoal: 'Conseguir carne que se deshaga con tenedor sin quedar seca ni fibrosa.',
    idealTechniqueId: 'brasear',
    idealHeat: 'suave',
    idealMedium: 'liquido',
    outcomes: [
      {
        techniqueId: 'brasear',
        label: 'Sellar primero y brasear en líquido suave tapado',
        score: 100,
        consequence:
          'El calor húmedo constante entre 85 y 95 °C durante 90+ minutos transforma el colágeno duro en gelatina sedosa.',
        isIdeal: true,
      },
      {
        techniqueId: 'sellar',
        label: 'Solo sellar rápido 4 minutos a fuego fuerte',
        score: 28,
        consequence:
          'El exterior dora bien, pero el colágeno interno no tiene tiempo ni humedad para ablandarse: queda muy duro.',
        isIdeal: false,
      },
      {
        techniqueId: 'freir',
        label: 'Freír en aceite a 180 °C',
        score: 22,
        consequence:
          'Contrae las fibras bruscamente y endurece los tendones.',
        isIdeal: false,
      },
      {
        techniqueId: 'hornear',
        label: 'Hornear destapado a 230 °C en seco',
        score: 38,
        consequence:
          'Evapora toda la humedad superficial antes de que el colágeno pueda hidrolizarse.',
        isIdeal: false,
      },
    ],
    heatAndMediumNote:
      'Después de dorar brevemente, requiere fuego suave (burbujeo mínimo, sin hervor violento) y líquido parcial que aporte humedad continua.',
  },
];

export const TIME_ATTACK_SCENARIOS: TimeAttackScenario[] = [
  {
    id: 'time-bowl-quinoa',
    gameId: 'time_attack',
    difficulty: 'principiante',
    title: 'Servicio completo: Bowl tibio con huevo poqué',
    subtitle: 'Asar, hervir y escalfar para servir todo en su punto',
    category: 'saludable',
    linkedRecipeId: 'rec-bowl-quinoa',
    illustrationKey: 'bowl',
    image: '/src/assets/images/dish_bowl_saludable_1796754479530.jpg',
    serviceOrder:
      'Entregá batata asada caramelizada, quinoa esponjosa y huevo poqué con yema líquida al mismo tiempo.',
    planningTimeLimitSec: 90,
    tasks: [
      {
        id: 'tk-batata',
        station: 'horno',
        stationLabel: 'Horno 210 °C',
        title: 'Hornear cubos de batata',
        durationSec: 22,
        idealPhase: 1,
        heatSensitive: false,
        tip: 'Es la cocción más larga y mantiene bien el calor al salir.',
      },
      {
        id: 'tk-quinoa',
        station: 'hornalla_1',
        stationLabel: 'Hornalla 1',
        title: 'Lavar y cocer quinoa',
        durationSec: 15,
        idealPhase: 2,
        heatSensitive: false,
        tip: 'Se inicia mientras la batata está en el horno; reposa tapada al final.',
      },
      {
        id: 'tk-aderezo',
        station: 'mesada',
        stationLabel: 'Mesada fría',
        title: 'Procesar aderezo verde y laminar palta',
        durationSec: 8,
        idealPhase: 2,
        heatSensitive: false,
        tip: 'La palta se corta cerca del armado para no oxidar.',
      },
      {
        id: 'tk-huevo',
        station: 'hornalla_2',
        stationLabel: 'Hornalla 2 (85 °C)',
        title: 'Escalfar huevo 3 minutos',
        durationSec: 10,
        idealPhase: 3,
        heatSensitive: true,
        tip: 'Siempre al final: un huevo poqué recalentado o frío arruina la textura de la yema.',
      },
    ],
    organizationLesson:
      'En cocina profesional siempre se disparan primero las preparaciones largas o estables (horno), luego las guarniciones medias y al último instante los elementos delicados como un huevo poqué.',
  },
  {
    id: 'time-risotto-funghi',
    gameId: 'time_attack',
    difficulty: 'intermedio',
    title: 'Servicio italiano: Risotto ai funghi porcini',
    subtitle: 'Coordinación de caldo caliente, hongos salteados y mantecato',
    category: 'italiana',
    linkedRecipeId: 'rec-risotto',
    illustrationKey: 'risotto',
    serviceOrder:
      'El arroz debe salir con centro firme (al dente) y crema brillante; jamás esperando en la olla.',
    planningTimeLimitSec: 95,
    tasks: [
      {
        id: 'tk-caldo',
        station: 'hornalla_1',
        stationLabel: 'Hornalla 1',
        title: 'Hidratar porcini y mantener caldo hirviendo suave',
        durationSec: 12,
        idealPhase: 1,
        heatSensitive: false,
        tip: 'Sin caldo caliente listo, no se debe empezar a tostar el arroz.',
      },
      {
        id: 'tk-hongos',
        station: 'hornalla_2',
        stationLabel: 'Hornalla 2',
        title: 'Saltear portobellos dorados y reservar',
        durationSec: 10,
        idealPhase: 1,
        heatSensitive: false,
        tip: 'Dorar antes libera la sartén y conserva textura firme sin recocerse.',
      },
      {
        id: 'tk-tostatura',
        station: 'hornalla_2',
        stationLabel: 'Hornalla 2',
        title: 'Tostar arroz, desglasar e hidratar de a cucharones',
        durationSec: 20,
        idealPhase: 2,
        heatSensitive: true,
        tip: 'Requiere atención continua de 16–18 minutos reales con caldo caliente.',
      },
      {
        id: 'tk-mantecato',
        station: 'mesada',
        stationLabel: 'Fuera del fuego',
        title: 'Mantecato con manteca fría y queso al instante',
        durationSec: 8,
        idealPhase: 3,
        heatSensitive: true,
        tip: 'El choque entre grano caliente y manteca fría crea la emulsión cremosa justa antes de emplatar.',
      },
    ],
    organizationLesson:
      'Un buen risotto exige mise en place previa: caldo caliente y hongos listos antes de empezar la tostatura del arroz.',
  },
  {
    id: 'time-lemon-pie',
    gameId: 'time_attack',
    difficulty: 'experto',
    title: 'Brigada de pastelería: Lemon Pie en tres tiempos',
    subtitle: 'Horneado a blanco, enfriado de curd y merengue suizo estable',
    category: 'reposteria',
    linkedRecipeId: 'rec-lemon-pie',
    illustrationKey: 'lemon_pie',
    image: '/src/assets/images/dish_lemon_tart_reposteria_1796754478952.jpg',
    serviceOrder:
      'Armá masa crocante, relleno firme sin grietas y merengue brillante que no sude agua.',
    planningTimeLimitSec: 105,
    tasks: [
      {
        id: 'tk-sablee',
        station: 'horno',
        stationLabel: 'Horno 180 °C',
        title: 'Hornear a blanco la base sablée y dejar enfriar',
        durationSec: 18,
        idealPhase: 1,
        heatSensitive: false,
        tip: 'La base fría evita que el relleno ablande la masa.',
      },
      {
        id: 'tk-curd',
        station: 'hornalla_1',
        stationLabel: 'Hornalla suave',
        title: 'Cocinar crema de limón y enfriar sobre la base',
        durationSec: 14,
        idealPhase: 2,
        heatSensitive: false,
        tip: 'El curd debe asentar firme antes de sostener el peso del merengue.',
      },
      {
        id: 'tk-suizo',
        station: 'hornalla_2',
        stationLabel: 'Baño María 60 °C',
        title: 'Calentar claras con azúcar a 60 °C y batir a picos',
        durationSec: 12,
        idealPhase: 3,
        heatSensitive: true,
        tip: 'El merengue se bate al momento de decorar para conservar estabilidad y volumen.',
      },
      {
        id: 'tk-gratin',
        station: 'horno',
        stationLabel: 'Grill / Soplete',
        title: 'Decorar picos y dorar superficialmente',
        durationSec: 6,
        idealPhase: 3,
        heatSensitive: true,
        tip: 'Un toque final rápido dora las puntas sin calentar la crema interior.',
      },
    ],
    organizationLesson:
      'Respetar los tiempos de enfriado entre base, curd y merengue evita que el merengue suelte líquido sobre una crema demasiado caliente.',
  },
];

export const GASTRO_DETECTIVE_SCENARIOS: GastroDetectiveScenario[] = [
  {
    id: 'det-milanesa-higiene',
    gameId: 'gastro_detective',
    difficulty: 'principiante',
    title: 'Auditoría de milanesas y seguridad en mesada',
    subtitle: 'Detectá fallas de temperatura y contaminación cruzada',
    category: 'argentina',
    linkedRecipeId: 'rec-milanesa',
    illustrationKey: 'milanesa',
    briefing:
      'Revisá esta hoja de preparación antes del servicio. Hay 3 errores técnicos o de higiene alimentaria escondidos entre pasos correctos.',
    hints: [
      'Observá con qué temperatura entra la carne al aceite.',
      'Prestá atención a las tablas usadas para carne cruda y vegetales frescos.',
      'Pensá en qué superficie mantiene crocante la parte inferior después de freír.',
    ],
    lines: [
      {
        id: 'dl-1',
        section: 'paso',
        text: 'Emparejar el grosor de los filetes de nalga retirando bordes fibrosos.',
        hasError: false,
        explanation: 'Paso correcto: asegura cocción uniforme.',
      },
      {
        id: 'dl-2',
        section: 'temperatura',
        text: 'Calentar el aceite a 115 °C para freír despacio sin dorar demasiado rápido.',
        hasError: true,
        errorType: 'Temperatura insuficiente',
        explanation:
          'A 115 °C el agua del empanado no sella al instante y el pan rallado absorbe muchísimo aceite. La fritura limpia requiere ~170–175 °C.',
      },
      {
        id: 'dl-3',
        section: 'paso',
        text: 'Presionar firmemente la carne sobre el pan rallado con la palma seca.',
        hasError: false,
        explanation: 'Correcto: mejora la adherencia al freír.',
      },
      {
        id: 'dl-4',
        section: 'higiene',
        text: 'Picar tomate y lechuga de guarnición sobre la misma tabla donde apoyaste la carne cruda, sin lavarla.',
        hasError: true,
        errorType: 'Contaminación cruzada',
        explanation:
          'Riesgo sanitario grave: jugos de carne cruda contaminan vegetales que se consumirán crudos. Siempre separá o lavá y desinfectá tabla y cuchillo.',
      },
      {
        id: 'dl-5',
        section: 'paso',
        text: 'Apilar todas las milanesas calientes unas sobre otras dentro de un plato hondo tapado.',
        hasError: true,
        errorType: 'Pérdida de textura',
        explanation:
          'El vapor atrapado ablanda el empanado en minutos; conviene escurrirlas separadas sobre rejilla metálica.',
      },
    ],
  },
  {
    id: 'det-empanadas-saltenas',
    gameId: 'gastro_detective',
    difficulty: 'intermedio',
    title: 'Inspección de empanadas salteñas',
    subtitle: 'Errores clásicos de relleno, especias y armado',
    category: 'argentina',
    linkedRecipeId: 'rec-empanadas',
    illustrationKey: 'empanadas',
    image: '/src/assets/images/dish_empanadas_argentinas_1796754477182.jpg',
    briefing:
      'Un cocinero novato anotó su método de empanadas. Encontrá los 3 errores que arruinan sabor, humedad y cerrado.',
    hints: [
      '¿Qué pasa si agregás pimentón seco a grasa humeante?',
      '¿Conviene armar el disco con relleno caliente?',
      '¿En qué momento entra la cebolla de verdeo cruda?',
    ],
    lines: [
      {
        id: 'dl-e1',
        section: 'paso',
        text: 'Cortar la carne en cubos pequeños a cuchillo en vez de procesarla.',
        hasError: false,
        explanation: 'Correcto: mantiene mejor mordida y jugosidad.',
      },
      {
        id: 'dl-e2',
        section: 'temperatura',
        text: 'Añadir el pimentón dulce directo a la grasa humeante a 210 °C antes que la cebolla.',
        hasError: true,
        errorType: 'Especia quemada',
        explanation:
          'El pimentón tiene azúcares y pigmentos delicados que se queman en segundos y vuelven amargo todo el recado. Siempre se agrega fuera del fuego o sobre vegetales húmedos.',
      },
      {
        id: 'dl-e3',
        section: 'paso',
        text: 'Agregar la papa blanqueada y el verdeo fresco justo antes del armado.',
        hasError: false,
        explanation: 'Correcto: conserva frescura del verdeo y firmeza de la papa.',
      },
      {
        id: 'dl-e4',
        section: 'paso',
        text: 'Rellenar las tapas con el recado todavía hirviendo para ahorrar tiempo de heladera.',
        hasError: true,
        errorType: 'Temperatura de armado',
        explanation:
          'El relleno caliente derrite la grasa de la masa, rompe la tapa al repulgar y hace que se abran en el horno.',
      },
      {
        id: 'dl-e5',
        section: 'temperatura',
        text: 'Hornear a horno mínimo (130 °C) durante 45 minutos para que no se abran.',
        hasError: true,
        errorType: 'Horneado inadecuado',
        explanation:
          'El horno lento seca la carne ya cocida y cocina poco la masa; las empanadas necesitan golpe de calor alto (220–240 °C) breve.',
      },
    ],
  },
  {
    id: 'det-flan-inocuidad',
    gameId: 'gastro_detective',
    difficulty: 'experto',
    title: 'Auditoría de flan casero y cadena de frío',
    subtitle: 'Emulsión suave, baño María controlado e inocuidad',
    category: 'reposteria',
    linkedRecipeId: 'rec-flan',
    illustrationKey: 'flan',
    briefing:
      'Revisá esta receta de flan para restaurante. Detectá los 3 fallos de técnica e inocuidad alimentaria.',
    hints: [
      '¿Qué pasa con el huevo cuando el baño María hierve fuerte?',
      '¿Conviene batir vigorosamente huevo y leche?',
      '¿Cuánto tiempo puede quedar un lácteo con huevo en la zona de peligro (5 °C a 60 °C)?',
    ],
    lines: [
      {
        id: 'dl-f1',
        section: 'paso',
        text: 'Preparar caramelo seco a fuego medio sin revolver con cuchara hasta color ámbar.',
        hasError: false,
        explanation: 'Correcto: evita cristalización del azúcar.',
      },
      {
        id: 'dl-f2',
        section: 'paso',
        text: 'Batir la mezcla de huevos, yemas y leche con batidora eléctrica a máxima velocidad durante 4 minutos.',
        hasError: true,
        errorType: 'Incorporación excesiva de aire',
        explanation:
          'Batir enérgicamente incorpora microburbujas que luego dejan el flan esponjoso y lleno de agujeros en vez de sedoso.',
      },
      {
        id: 'dl-f3',
        section: 'temperatura',
        text: 'Hornear el baño María a 220 °C dejando que el agua del recipiente hierva a borbotones.',
        hasError: true,
        errorType: 'Sobrecoagulación térmica',
        explanation:
          'El agua hirviendo a 100 °C cuaja violentamente la proteína del huevo formando burbujas internas y textura seca. Debe hornearse suave (~150 °C, baño sin hervor fuerte).',
      },
      {
        id: 'dl-f4',
        section: 'paso',
        text: 'Colar la preparación antes de volcarla en el molde acaramelado.',
        hasError: false,
        explanation: 'Correcto: retiene chalazas del huevo y espuma.',
      },
      {
        id: 'dl-f5',
        section: 'higiene',
        text: 'Dejar enfriar el flan afuera sobre la mesada tibia durante 5 horas antes de pasarlo a la heladera.',
        hasError: true,
        errorType: 'Zona de peligro bacteriano',
        explanation:
          'Postres ricos en huevo y leche no deben permanecer más de 2 horas entre 5 °C y 60 °C por riesgo de proliferación bacteriana; entibiar breve y refrigerar pronto.',
      },
    ],
  },
];

export const EXTRA_GAME_SCENARIOS: AnyGameScenario[] = [
  // Extra 1: Chef Challenge (Principiante variation)
  {
    id: 'chef-tortilla-papa',
    gameId: 'chef_challenge',
    difficulty: 'principiante',
    title: 'Tortilla española de papas jugosa',
    subtitle: 'Confitado suave en aceite y cuajado rápido sin secar',
    category: 'argentina',
    illustrationKey: 'empanadas',
    objective: 'Lograr interior cremoso y papa tierna sin bordes quemados.',
    situation:
      'Tenés papas laminadas finas, cebolla, huevos frescos y aceite de oliva. Querés evitar una tortilla seca o cruda por dentro.',
    availableIngredients: [
      {
        id: 'ing-papa-lamina',
        name: 'Papas en láminas parejas',
        role: 'base',
        note: 'Grosor uniforme para confitar parejo sin romperse.',
      },
      {
        id: 'ing-cebolla-pluma',
        name: 'Cebolla en pluma fina',
        role: 'aromatic',
        note: 'Aporta dulzor suave cuando pocha junto a la papa.',
      },
      {
        id: 'ing-oliva-confit',
        name: 'Aceite para confitar y escurrir',
        role: 'base',
        note: 'Cocina la papa suave sin dorarla en exceso.',
      },
      {
        id: 'ing-huevo-batido',
        name: 'Huevos batidos con sal (reposo 10 min)',
        role: 'protein',
        note: 'Reposar la papa tibia en el huevo da textura jugosa.',
      },
      {
        id: 'ing-agua-hervir',
        name: 'Hervir la papa en agua con mucha sal',
        role: 'incompatible',
        note: 'La papa hervida suelta agua en el huevo y desarma el cuajado.',
      },
      {
        id: 'ing-harina-espesar',
        name: 'Harina blanca para espesar',
        role: 'incompatible',
        note: 'Vuelve densa y gomosa la tortilla.',
      },
    ],
    minIngredients: 4,
    maxIngredients: 4,
    requiredIngredientIds: [
      'ing-papa-lamina',
      'ing-cebolla-pluma',
      'ing-oliva-confit',
      'ing-huevo-batido',
    ],
    idealIngredientIds: [
      'ing-papa-lamina',
      'ing-cebolla-pluma',
      'ing-oliva-confit',
      'ing-huevo-batido',
    ],
    incompatibleIngredientIds: ['ing-agua-hervir', 'ing-harina-espesar'],
    cookwareOptions: [
      {
        id: 'pan-nonstick',
        name: 'Sartén antiadherente o de hierro bien curada',
        description: 'Permite dar vuelta la tortilla limpia sin que se pegue.',
      },
      {
        id: 'pot-tall',
        name: 'Cacerola honda estrecha',
        description: 'Hace un bloque demasiado grueso difícil de cuajar parejo.',
      },
    ],
    idealCookwareId: 'pan-nonstick',
    idealHeat: 'medio',
    heatReason:
      'Se confita suave a fuego medio-bajo y al volcar el huevo se sube apenas a medio-alto 60 segundos por lado para sellar afuera manteniendo corazón jugoso.',
    idealOrderIds: [
      'ing-oliva-confit',
      'ing-papa-lamina',
      'ing-cebolla-pluma',
      'ing-huevo-batido',
    ],
    orderExplanation:
      'Primero se calienta el aceite, se confita la papa con la cebolla hasta ablandar, se escurre el excedente de aceite y se mezcla la papa tibia con el huevo batido antes de cuajar en sartén.',
    safetyNote:
      'Si preferís evitar huevo semicrudo (especialmente para niños, embarazadas o adultos mayores), cociná unos minutos más a fuego suave hasta alcanzar 71 °C en el centro.',
  },
  // Extra 2: Special Unlockable Challenge
  {
    id: 'chef-cena-tres-pasos',
    gameId: 'chef_challenge',
    difficulty: 'experto',
    isSpecialChallenge: true,
    title: 'Especial: Salmón sellado con emulsionado cítrico',
    subtitle: 'Desafío especial desbloqueado: piel crocante y terminación aromática',
    category: 'saludable',
    linkedRecipeId: 'rec-salmon',
    illustrationKey: 'salmon',
    objective: 'Sellar piel crujiente al 80%, proteger omega-3 y terminar con frescura cítrica.',
    situation:
      'Servicio especial para invitados: contás con lomos de salmón con piel, espárragos tiernos y aromáticos frescos.',
    availableIngredients: [
      {
        id: 'ing-salmon-seco',
        name: 'Salmón con piel bien seca',
        role: 'protein',
        note: 'Secar la piel evita vapor y garantiza crocancia.',
      },
      {
        id: 'ing-oliva-hilo',
        name: 'Hilo de aceite de oliva',
        role: 'base',
        note: 'Transfiere calor parejo entre sartén y piel.',
      },
      {
        id: 'ing-esparragos',
        name: 'Espárragos sin tallo leñoso',
        role: 'aromatic',
        note: 'Se saltean al final aprovechando el fondo tibio.',
      },
      {
        id: 'ing-limon-eneldo',
        name: 'Limón asado y eneldo fresco',
        role: 'acid_finish',
        note: 'Aportan acidez limpia y perfume al momento de servir.',
      },
      {
        id: 'ing-crema-hervida',
        name: 'Sumergir todo en crema hirviendo 15 min',
        role: 'incompatible',
        note: 'Reblandece la piel y sobrecocina el centro del salmón.',
      },
    ],
    minIngredients: 4,
    maxIngredients: 4,
    requiredIngredientIds: [
      'ing-salmon-seco',
      'ing-oliva-hilo',
      'ing-esparragos',
      'ing-limon-eneldo',
    ],
    idealIngredientIds: [
      'ing-oliva-hilo',
      'ing-salmon-seco',
      'ing-esparragos',
      'ing-limon-eneldo',
    ],
    incompatibleIngredientIds: ['ing-crema-hervida'],
    cookwareOptions: [
      {
        id: 'pan-steel',
        name: 'Sartén de acero o hierro bien templada',
        description: 'Mantiene temperatura constante al apoyar la piel fría.',
      },
      {
        id: 'pot-steamer',
        name: 'Olla vaporera con tapa',
        description: 'Cocina suave pero impide dorar crujiente la piel.',
      },
    ],
    idealCookwareId: 'pan-steel',
    idealHeat: 'medio',
    heatReason:
      'Fuego medio-alto constante dora la piel en ~4 minutos sin quemar el aceite ni resecar el centro antes de voltear solo 60–90 segundos.',
    idealOrderIds: [
      'ing-oliva-hilo',
      'ing-salmon-seco',
      'ing-esparragos',
      'ing-limon-eneldo',
    ],
    orderExplanation:
      'Se templa la sartén con oliva, entra el salmón seco con la piel hacia abajo, al voltear se saltean los espárragos y se termina fuera del fuego con limón y eneldo.',
    safetyNote:
      'Mantené el pescado crudo refrigerado hasta último momento y verificá que el centro alcance ~62–63 °C o se lamine opaco con facilidad.',
  },
  // Extra 3: Rescue Dish (Principiante variation)
  {
    id: 'rescue-carne-seca',
    gameId: 'rescue_dish',
    difficulty: 'principiante',
    title: 'Pechuga de pollo o lomo que quedó seco',
    subtitle: 'Recuperación de jugosidad percibida sin volver a recocer',
    category: 'saludable',
    illustrationKey: 'salmon',
    crisisTitle: 'La carne magra se pasó 4 minutos y quedó fibrosa al corte',
    kitchenContext:
      'Cocinaste pechugas enteras a fuego fuerte sin reposo y al cortarlas notás textura seca y firme.',
    symptomMeterLabel: 'Pérdida de humedad interna',
    causes: [
      {
        id: 'cause-overcooked-lean',
        label: 'Las fibras musculares se contrajeron por exceso de temperatura y expulsaron agua',
        isCorrect: true,
        feedback: 'Exacto: en cortes magros sin colágeno ni grasa intramuscular, pasar los ~74–76 °C expulsa la humedad de golpe.',
      },
      {
        id: 'cause-too-much-garlic',
        label: 'Usar ajo fresco en la marinada',
        isCorrect: false,
        feedback: 'El ajo aromatiza; no seca las fibras por sí mismo.',
      },
      {
        id: 'cause-cold-plate',
        label: 'Servir en plato de cerámica tibia',
        isCorrect: false,
        feedback: 'El plato tibio ayuda, no causa sequedad interna.',
      },
    ],
    actions: [
      {
        id: 'act-slice-against',
        label: 'Filetear fino a contrafibra después de reposar 5 minutos',
        detail: 'Acorta las fibras musculares para que se perciba tierno.',
        isValid: true,
        feedback: 'Excelente técnica: cortar perpendicular a las fibras reduce drásticamente la resistencia al masticar.',
      },
      {
        id: 'act-warm-emulsion',
        label: 'Napar con salsa tibia emulsionada o jugos desglasados con oliva y limón',
        detail: 'Aporta lubricación en boca y recupera suculencia al instante.',
        isValid: true,
        feedback: 'Correcto: la grasa y humedad de una salsa tibia devuelven jugosidad real sin seguir cociendo la carne.',
      },
      {
        id: 'act-boil-water',
        label: 'Hervir las pechugas otros 15 minutos en agua sola para "rehidratarlas"',
        detail: 'Cocción prolongada en agua.',
        isValid: false,
        feedback: 'Error común: hervir carne ya sobrecocida contrae todavía más las fibras y la deja astillosa.',
      },
      {
        id: 'act-high-broil',
        label: 'Mandarlas 10 minutos más al grill fuerte',
        detail: 'Calor seco intenso.',
        isValid: false,
        feedback: 'Evapora la poca humedad restante y endurece la superficie.',
      },
    ],
    maxSelectableActions: 2,
    culinaryScience:
      'Una vez que las proteínas expulsaron agua, no vuelven a absorberla hirviendo. La solución real combina corte fino a contrafibra con una salsa tibia o emulsión que lubrique cada bocado.',
  },
  // Extra 4: Flavor Lab (Principiante/Intermedio variation)
  {
    id: 'flavor-vinagreta-citrica',
    gameId: 'flavor_lab',
    difficulty: 'intermedio',
    title: 'Vinagreta equilibrada para hojas amargas',
    subtitle: 'Domá el amargor de rúcula y radicheta combinando acidez, sal y dulzor',
    category: 'saludable',
    illustrationKey: 'bowl',
    dishContext:
      'Preparás una ensalada verde con mucha rúcula y radicheta fresca. Sin aderezo bien calibrado, el plato resulta demasiado amargo y astringente.',
    goalDescription:
      'Llevá salado, ácido y dulce al punto justo para abrazar las hojas amargas con sedosidad.',
    startingProfile: {
      salado: 10,
      acido: 15,
      dulce: 15,
      amargo: 70,
      umami: 20,
    },
    targetRanges: {
      salado: [40, 70],
      acido: [45, 75],
      dulce: [35, 65],
      amargo: [35, 65],
      umami: [35, 75],
    },
    minAdditions: 3,
    maxAdditions: 4,
    ingredients: [
      {
        id: 'fl-oliva-virgen',
        name: 'Aceite de oliva extra virgen',
        roleLabel: 'Emulsión y cuerpo',
        delta: { umami: 22, amargo: -10 },
        scienceNote: 'Recubre la lengua y suaviza las notas amargas de las hojas.',
      },
      {
        id: 'fl-jugo-limon',
        name: 'Jugo de limón o vinagre de manzana',
        roleLabel: 'Acidez limpia',
        delta: { acido: 42 },
        scienceNote: 'Aporta frescura y equilibra la densidad del aceite en proporción 1:3.',
      },
      {
        id: 'fl-miel-mostaza',
        name: 'Toque de miel y mostaza Dijon',
        roleLabel: 'Emulsionante y dulzor',
        delta: { dulce: 32, umami: 15, acido: 8 },
        scienceNote: 'La mostaza estabiliza la emulsión agua-aceite y la miel redondea el amargor.',
      },
      {
        id: 'fl-sal-fina',
        name: 'Sal fina disuelta en el ácido',
        roleLabel: 'Supresor de amargor',
        delta: { salado: 42, amargo: -15 },
        scienceNote: 'La sal se disuelve en el limón/vinagre antes de sumar el aceite y atenúa el amargo.',
      },
      {
        id: 'fl-parmesano-rallado',
        name: 'Lascas finas de queso estacionado',
        roleLabel: 'Umami salado',
        delta: { umami: 30, salado: 22 },
        scienceNote: 'Alternativa sabrosa que suma profundidad umami y balance salado.',
      },
      {
        id: 'fl-endibia-extra',
        name: 'Extracto amargo concentrado',
        roleLabel: 'Amargor intenso',
        delta: { amargo: 28 },
        scienceNote: 'Acentúa la astringencia en una base que ya parte amarga.',
      },
    ],
    multipleValidNote:
      'Podés equilibrar con oliva + limón + miel/mostaza + sal, o elegir queso estacionado + limón + miel/mostaza como alternativa rica en umami.',
  },
  // Extra 5: Technique Duel (Principiante variation)
  {
    id: 'tech-verduras-verdes',
    gameId: 'technique_duel',
    difficulty: 'principiante',
    title: 'Brócoli y chauchas verde brillante',
    subtitle: 'Proteger clorofila y textura al dente frente al calor prolongado',
    category: 'saludable',
    illustrationKey: 'bowl',
    ingredientFocus: 'Flores de brócoli y chauchas frescas limpias',
    culinaryGoal: 'Conservar color verde intenso, nutrientes hidrosolubles y mordida crocante.',
    idealTechniqueId: 'vapor',
    idealHeat: 'medio',
    idealMedium: 'vapor',
    outcomes: [
      {
        techniqueId: 'vapor',
        label: 'Cocinar al vapor breve (4–5 minutos)',
        score: 100,
        consequence:
          'Al no sumergir las verduras en exceso de agua, se pierden menos vitaminas hidrosolubles y conservan textura firme y color brillante.',
        isIdeal: true,
      },
      {
        techniqueId: 'saltear',
        label: 'Saltear rápido con un hilo de agua tapado 2 minutos',
        score: 90,
        consequence:
          'Excelente alternativa de sartén: combina dorado leve con vapor mínimo y mantiene crocancia.',
        isIdeal: true,
      },
      {
        techniqueId: 'hervir',
        label: 'Hervir en olla tapada 20 minutos',
        score: 25,
        consequence:
          'Los ácidos vegetales quedan atrapados, destruyen la clorofila (se vuelven verde oliva opaco) y dejan textura pastosa.',
        isIdeal: false,
      },
      {
        techniqueId: 'brasear',
        label: 'Brasear lento por una hora',
        score: 20,
        consequence:
          'Deshace por completo la estructura celular de vegetales tiernos.',
        isIdeal: false,
      },
    ],
    heatAndMediumNote:
      'El vapor indirecto o salteado breve (4 a 5 minutos máximo) ablanda la pared celular lo justo sin decolorar ni aguachar.',
  },
  // Extra 6: Time Attack (Intermedio variation)
  {
    id: 'time-empanadas-horno',
    gameId: 'time_attack',
    difficulty: 'intermedio',
    title: 'Tanda de empanadas salteñas al horno',
    subtitle: 'Enfriado previo del recado, precalentado y horneado fuerte',
    category: 'argentina',
    linkedRecipeId: 'rec-empanadas',
    illustrationKey: 'empanadas',
    image: '/src/assets/images/dish_empanadas_argentinas_1796754477182.jpg',
    serviceOrder:
      'Lográ empanadas cerradas sin roturas, con masa dorada y relleno bien jugoso.',
    planningTimeLimitSec: 95,
    tasks: [
      {
        id: 'tk-emp-recado',
        station: 'hornalla_1',
        stationLabel: 'Hornalla + Frío',
        title: 'Cocinar carne con cebolla, condimentar y llevar a heladera',
        durationSec: 20,
        idealPhase: 1,
        heatSensitive: false,
        tip: 'El recado necesita enfriarse primero para que la grasa solidifique antes de tocar la masa.',
      },
      {
        id: 'tk-emp-papa',
        station: 'hornalla_2',
        stationLabel: 'Hornalla 2',
        title: 'Blanquear cubos de papa 4 min y enfriar',
        durationSec: 8,
        idealPhase: 1,
        heatSensitive: false,
        tip: 'Se integra recién al final sobre el recado frío para no aplastarse.',
      },
      {
        id: 'tk-emp-horno',
        station: 'horno',
        stationLabel: 'Horno 230 °C',
        title: 'Precalentar horno fuerte y preparar placa',
        durationSec: 12,
        idealPhase: 2,
        heatSensitive: false,
        tip: 'Horno bien caliente sella rápido la masa sin secar el relleno.',
      },
      {
        id: 'tk-emp-armado',
        station: 'mesada',
        stationLabel: 'Mesada fría',
        title: 'Sumar verdeo/huevo, repulgar y hornear 16 min',
        durationSec: 16,
        idealPhase: 3,
        heatSensitive: true,
        tip: 'Armar con todo frío y hornear de inmediato evita que la masa se humedezca y se abra.',
      },
    ],
    organizationLesson:
      'Las preparaciones rellenas exigen planificación inversa: el relleno siempre se cocina y enfría mucho antes de sacar las tapas de masa de la heladera.',
  },
  // Extra 7: Gastro Detective (Intermedio variation)
  {
    id: 'det-arroz-higiene',
    gameId: 'gastro_detective',
    difficulty: 'intermedio',
    title: 'Auditoría de arroz salteado e inocuidad',
    subtitle: 'Riesgo microbiológico en cereales cocidos y control de humedad',
    category: 'saludable',
    illustrationKey: 'bowl',
    briefing:
      'Revisá esta ficha de cocina doméstica para preparar arroz salteado con sobras del mediodía. Hay 3 errores técnicos o sanitarios.',
    hints: [
      '¿Qué bacteria resiste cocción en arroz dejado tibio muchas horas a temperatura ambiente?',
      '¿Qué le ocurre al grano si entra en una sartén tibia y amontonado?',
      'Cuidado con agregar sal gruesa si ya usás salsa de soja común.',
    ],
    lines: [
      {
        id: 'dl-ar1',
        section: 'higiene',
        text: 'Dejar la olla con arroz cocido tapada sobre la mesada durante 6 horas a temperatura ambiente antes de guardarla.',
        hasError: true,
        errorType: 'Riesgo microbiológico (Bacillus cereus)',
        explanation:
          'Las esporas de Bacillus cereus sobreviven al hervor y producen toxinas si el arroz queda más de 2 horas entre 5 °C y 60 °C. Hay que enfriarlo rápido en fuente chata y refrigerar.',
      },
      {
        id: 'dl-ar2',
        section: 'paso',
        text: 'Soltar suavemente los granos fríos con la mano limpia o cuchara antes de llevar a la sartén.',
        hasError: false,
        explanation: 'Correcto: evita bloques compactos en el salteado.',
      },
      {
        id: 'dl-ar3',
        section: 'temperatura',
        text: 'Colocar el arroz frío en la sartén apenas tibia junto con medio vaso de agua para calentarlo lento.',
        hasError: true,
        errorType: 'Exceso de humedad',
        explanation:
          'Añadir agua sobre sartén tibia vuelve pastoso el grano. Necesita sartén amplia bien caliente para sellar y evaporar humedad rápido.',
      },
      {
        id: 'dl-ar4',
        section: 'ingrediente',
        text: 'Salar fuerte el arroz y además añadir 5 cucharadas de salsa de soja común al mismo tiempo.',
        hasError: true,
        errorType: 'Desbalance salino',
        explanation:
          'La salsa de soja ya aporta altísima concentración de sodio; siempre se prueba antes de sumar sal extra.',
      },
      {
        id: 'dl-ar5',
        section: 'paso',
        text: 'Agregar cebolla de verdeo fresca picada en los últimos 30 segundos del salteado.',
        hasError: false,
        explanation: 'Correcto: conserva aroma, frescura y color.',
      },
    ],
  },
];

const SURPRISE_EVENTS_BY_GAME: Record<
  GameId,
  NonNullable<AnyGameScenario['surpriseEvent']>[]
> = {
  chef_challenge: [
    {
      id: 'sur-chef-missing-herb',
      title: 'Se terminó un aromático fresco',
      situation:
        'Al abrir la heladera notás que falta el toque fresco final previsto (perejil o cilantro). ¿Cómo resolvés con criterio?',
      choices: [
        {
          id: 'c-good-sub',
          label: 'Usar parte verde de cebolla de verdeo o ralladura cítrica al final',
          isOptimal: true,
          feedback: '¡Buena decisión, chef! Suma frescura real sin alterar el punto de cocción.',
        },
        {
          id: 'c-bad-sub',
          label: 'Duplicar pimentón y sal gruesa sobre el plato terminado',
          isOptimal: false,
          feedback: 'La especia cruda seca y la sal extra no reemplazan frescura aromática.',
        },
      ],
    },
    {
      id: 'sur-chef-light-request',
      title: 'Pedido de ajuste liviano en mesa',
      situation:
        'Un comensal pide el plato menos graso sin perder sabor ni textura. ¿Qué decidís al servir?',
      choices: [
        {
          id: 'c-good-drain',
          label: 'Escurrir bien el exceso graso y balancear con gotas de acidez fresca',
          isOptimal: true,
          feedback: 'Criterio limpio: la acidez levanta el sabor con menos sensación grasa.',
        },
        {
          id: 'c-bad-wash',
          label: 'Enjuagar la preparación con agua caliente del grifo antes de emplatar',
          isOptimal: false,
          feedback: 'Lava los aromas y arruina por completo la textura superficial.',
        },
      ],
    },
  ],
  rescue_dish: [
    {
      id: 'sur-rescue-heat-spike',
      title: 'Subió el fuego de golpe mientras intervenías',
      situation:
        'La hornalla vecina irradió calor extra y la preparación amenaza con volver a espesar rápido.',
      choices: [
        {
          id: 'c-good-move',
          label: 'Pasar un instante fuera del fuego directo y mezclar con base neutra tibia',
          isOptimal: true,
          feedback: 'Exacto: controlar la temperatura frena el daño antes de corregir.',
        },
        {
          id: 'c-bad-lid',
          label: 'Tapar hermético sin mover para que no se vea el vapor',
          isOptimal: false,
          feedback: 'Tapar sin bajar el fuego concentra el calor y acelera el problema.',
        },
      ],
    },
  ],
  flavor_lab: [
    {
      id: 'sur-flavor-guest-mild',
      title: 'Ajuste de servicio en vivo',
      situation:
        'Apareció una porción extra de hierbas frescas en mesada y un comensal prefiere un final más amable al paladar.',
      choices: [
        {
          id: 'c-good-herb',
          label: 'Sumar las hierbas picadas al final fuera del calor para perfumar limpio',
          isOptimal: true,
          feedback: 'El aroma volátil de las hierbas frescas se preserva intacto al final.',
        },
        {
          id: 'c-bad-herb',
          label: 'Hervir las hierbas frescas 15 minutos desde el arranque',
          isOptimal: false,
          feedback: 'Se oscurecen y pierden los aceites esenciales más delicados.',
        },
      ],
    },
  ],
  technique_duel: [
    {
      id: 'sur-tech-smoke',
      title: 'La sartén empezó a humear un poco antes de apoyar',
      situation:
        'El termómetro visual marca que el metal tomó demasiada temperatura previa al contacto.',
      choices: [
        {
          id: 'c-good-cool',
          label: 'Retirar 20 segundos del fuego para bajar al punto justo antes de apoyar',
          isOptimal: true,
          feedback: '¡Perfecto! Evitás quemar la superficie mientras el centro queda crudo.',
        },
        {
          id: 'c-bad-drop',
          label: 'Apoyar igual y subir la campana al máximo',
          isOptimal: false,
          feedback: 'El aceite humeante genera amargor acre y arrebata el exterior.',
        },
      ],
    },
    {
      id: 'sur-tech-batch',
      title: 'Tenés más cantidad de alimento que espacio libre',
      situation:
        'Al mirar la sartén notás que todas las piezas juntas quedarían tocándose sin aire entre sí.',
      choices: [
        {
          id: 'c-good-batches',
          label: 'Cocinar en dos tandas dejando espacio para que escape el vapor',
          isOptimal: true,
          feedback: '¡Buena decisión, chef! Evitás que baje la temperatura y hierva.',
        },
        {
          id: 'c-bad-crowd',
          label: 'Poner todo junto apretado para terminar en una sola tanda',
          isOptimal: false,
          feedback: 'Amontonar suelta agua, baja de 100 °C y cocina al vapor grisáceo.',
        },
      ],
    },
  ],
  time_attack: [
    {
      id: 'sur-time-oven-lag',
      title: 'El horno tardó 3 minutos extra en tomar temperatura',
      situation:
        'Todavía no alcanzó los grados ideales cuando pensabas meter la placa principal.',
      choices: [
        {
          id: 'c-good-prep',
          label: 'Aprovechar ese margen para adelantar la mesada fría sin meter en horno tibio',
          isOptimal: true,
          feedback: 'Gran coordinación: hornear con temperatura estable cuida textura y tiempos.',
        },
        {
          id: 'c-bad-cold-oven',
          label: 'Meter la bandeja igual en horno tibio para "no perder segundos"',
          isOptimal: false,
          feedback: 'Arrancar en horno frío deshidrata y arruina el sellado inicial.',
        },
      ],
    },
  ],
  gastro_detective: [],
};

export const ALL_GAME_SCENARIOS: AnyGameScenario[] = [
  ...CHEF_CHALLENGE_SCENARIOS,
  ...RESCUE_DISH_SCENARIOS,
  ...FLAVOR_LAB_SCENARIOS,
  ...TECHNIQUE_DUEL_SCENARIOS,
  ...TIME_ATTACK_SCENARIOS,
  ...GASTRO_DETECTIVE_SCENARIOS,
  ...EXTRA_GAME_SCENARIOS,
];

export function getScenariosForGame(
  gameId: GameId,
  includeSpecial = true
): AnyGameScenario[] {
  return ALL_GAME_SCENARIOS.filter(
    (s) => s.gameId === gameId && (includeSpecial || !s.isSpecialChallenge)
  );
}

export function getSpecialChallengeScenario(): AnyGameScenario | undefined {
  return ALL_GAME_SCENARIOS.find((s) => s.isSpecialChallenge);
}

export function pickSurpriseEvent(
  scenario: AnyGameScenario,
  variationSeed = 0
): AnyGameScenario['surpriseEvent'] | undefined {
  if (scenario.surpriseEvent) return scenario.surpriseEvent;
  const pool = SURPRISE_EVENTS_BY_GAME[scenario.gameId] || [];
  if (pool.length === 0) return undefined;
  // Trigger surprise events reliably across replays and intermediate/expert runs
  const shouldShow =
    scenario.difficulty !== 'principiante' || variationSeed % 2 === 1;
  if (!shouldShow) return undefined;
  return pool[variationSeed % pool.length];
}

export function getScenarioByGameAndDifficulty(
  gameId: GameId,
  difficulty: GameDifficulty,
  variationIndex = 0
): AnyGameScenario {
  const list = getScenariosForGame(gameId, false);
  const matching = list.filter((s) => s.difficulty === difficulty);
  if (matching.length > 0) {
    return matching[variationIndex % matching.length];
  }
  return list[variationIndex % Math.max(1, list.length)] || list[0];
}

/**
 * Deterministic daily challenge that cycles through all 6 distinct game mechanics
 * so consecutive days never repeat the exact same mechanic.
 */
export function getDailyChallengeScenario(dateKey: string): {
  scenario: AnyGameScenario;
  gameDef: GameDefinition;
  daySeedNumber: number;
} {
  // Parse YYYY-MM-DD into a linear day index so consecutive dates always step +1
  const parts = dateKey.split('-').map((n) => parseInt(n, 10));
  let linearDay = 0;
  if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
    const utcDays = Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000);
    linearDay = Math.abs(utcDays);
  }

  const gameOrder: GameId[] = [
    'chef_challenge',
    'rescue_dish',
    'flavor_lab',
    'technique_duel',
    'time_attack',
    'gastro_detective',
  ];

  const gameId = gameOrder[linearDay % gameOrder.length];
  const difficulties: GameDifficulty[] = ['principiante', 'intermedio', 'experto'];
  const cycleRound = Math.floor(linearDay / gameOrder.length);
  const diff = difficulties[cycleRound % difficulties.length];

  const scenario = getScenarioByGameAndDifficulty(gameId, diff, cycleRound);
  const gameDef = GAME_DEFINITIONS.find((g) => g.id === gameId) || GAME_DEFINITIONS[0];

  return {
    scenario,
    gameDef,
    daySeedNumber: linearDay,
  };
}
