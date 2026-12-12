import { CertificationMission } from '../types/academy';

export const CERTIFICATION_MISSIONS: CertificationMission[] = [
  {
    id: 'cert-service-precision',
    title: 'Servicio de Cocina Salada de Precisión',
    specialty: 'Fuegos, sellado y despacho bajo presión',
    categoryFocus: 'argentina',
    skillFocusIds: ['coccion', 'temperaturas', 'seguridad', 'organizacion'],
    minAcademicRank: 'aspirante',
    difficulty: 'intermedio',
    briefing:
      'Viernes 21:30 hs: estás a cargo de la partida caliente con seis comandas simultáneas entre carnes selladas, guarniciones y salsa de acompañamiento.',
    professorIntro:
      'En un servicio real no alcanza con saber la teoría: importa qué decides cuando el calor, los tiempos y la seguridad alimentaria compiten en el mismo minuto.',
    competencies: [
      { id: 'comp-calor', label: 'Control térmico y sellado', isFundamental: true },
      { id: 'comp-org', label: 'Organización de partida', isFundamental: true },
      { id: 'comp-seg', label: 'Inocuidad alimentaria', isFundamental: true },
      { id: 'comp-crit', label: 'Criterio de emplatado', isFundamental: false },
    ],
    steps: [
      {
        id: 'csp-1',
        competencyId: 'comp-calor',
        title: 'Primer turno · Sartén sobrecargada',
        narrativeSituation:
          'Debes sellar 4 bifes de carne al mismo tiempo. La sartén de hierro mediana ya tiene 2 bifes chisporroteando y notas que la superficie pierde fuerza.',
        question: '¿Qué decisión técnica mantiene la reacción de Maillard sin hervir la carne?',
        hint: 'Piensa en la humedad acumulada y en la energía térmica disponible por centímetro cuadrado.',
        options: [
          {
            id: 'a',
            label: 'Sellar en dos tandas dejando espacio entre piezas y secando primero la carne',
            scoreImpact: 100,
            consequence:
              'La evaporación rápida preserva la temperatura de contacto por encima de 150 °C y forma costra pareja.',
          },
          {
            id: 'b',
            label: 'Colocar los 4 bifes apretados juntos para ahorrar tiempo y tapar la sartén',
            scoreImpact: 25,
            consequence:
              'El vapor atrapado y la caída brusca de temperatura hierven la carne en su propio jugo dejándola gris.',
          },
          {
            id: 'c',
            label: 'Agregar medio cucharón de caldo frío desde el primer segundo',
            scoreImpact: 15,
            consequence:
              'El agua limita la temperatura máxima a 100 °C e impide cualquier dorado superficial.',
          },
        ],
      },
      {
        id: 'csp-2',
        competencyId: 'comp-seg',
        title: 'Crisis en mesa de guarniciones',
        narrativeSituation:
          'Un ayudante apoyó pechugas de pollo crudas durante 30 segundos sobre la tabla donde ibas a cortar ensalada verde fresca lista para servir.',
        question: 'La comanda pide salir en 4 minutos. ¿Cómo procedes?',
        hint: 'En inocuidad, ningún apuro justifica riesgo biológico en un producto que no tendrá cocción.',
        options: [
          {
            id: 'a',
            label: 'Frenar la guarnición, descartar lo que tocó la tabla, lavar/desinfectar o cambiar tabla y cuchillo',
            scoreImpact: 100,
            consequence:
              'Evitas contaminación cruzada por Campylobacter/Salmonella. Cuatro minutos de demora valen más que intoxicar a un comensal.',
          },
          {
            id: 'b',
            label: 'Secar la tabla con papel absorbente limpio y cortar la lechuga encima rápidamente',
            scoreImpact: 0,
            isCriticalSafetyError: true,
            consequence:
              'Fallo crítico de inocuidad: el papel seco no elimina bacterias transferidas por jugos de ave cruda en un alimento que se sirve crudo.',
          },
          {
            id: 'c',
            label: 'Pasar un chorro de vinagre tibio sin lavar con detergente ni cambiar de tabla',
            scoreImpact: 10,
            isCriticalSafetyError: true,
            consequence:
              'Fallo crítico de inocuidad: la higiene superficial improvisada sin lavado completo no garantiza eliminación patógena.',
          },
        ],
      },
      {
        id: 'csp-3',
        competencyId: 'comp-org',
        title: 'Despacho escalonado de guarniciones',
        narrativeSituation:
          'La salsa reducida tarda 3 minutos, las papas asadas están saliendo del horno ahora y las carnes necesitan 5 minutos de reposo.',
        question: '¿Cómo ordenas el flujo para servir todo caliente y en su punto?',
        hint: 'El reposo redistribuye jugos mientras terminas el elemento más sensible a perder temperatura.',
        options: [
          {
            id: 'a',
            label: 'Reposar carnes sobre rejilla tibia, glasear o terminar salsa y mantener papas calientes antes de emplatar',
            scoreImpact: 100,
            consequence:
              'Los jugos internos se estabilizan en la carne y todo converge al pase con temperatura uniforme.',
          },
          {
            id: 'b',
            label: 'Cortar las carnes al instante recién salidas del fuego antes de que reposen',
            scoreImpact: 40,
            consequence:
              'Al cortar sin reposo la presión interna expulsa los jugos hacia la tabla y la carne llega seca.',
          },
          {
            id: 'c',
            label: 'Apagar todo y esperar 15 minutos con el plato armado frío antes de calentar salsa',
            scoreImpact: 20,
            consequence:
              'Las papas pierden crocancia y la carne se enfría mientras la salsa sigue pendiente.',
          },
        ],
      },
      {
        id: 'csp-4',
        competencyId: 'comp-crit',
        title: 'Contrarreloj · Último ajuste antes del pase',
        narrativeSituation:
          'El plato está montado y notas que la salsa de reducción tiene exceso de brillo graso separado en los bordes.',
        question: 'Tienes 25 segundos para rescatar la textura antes de entregar:',
        hint: 'Piensa en cómo reemulsionar fase acuosa y grasa fuera del hervor.',
        isTimed: true,
        timeLimitSec: 25,
        options: [
          {
            id: 'a',
            label: 'Retirar del fuego intenso, sumar una cucharada de fondo tibio o manteca fría batiendo enérgicamente',
            scoreImpact: 100,
            consequence:
              'Restituyes la emulsión logrando napado sedoso y brillante al instante.',
          },
          {
            id: 'b',
            label: 'Hervir a fuego máximo tapada esperando que la grasa desaparezca sola',
            scoreImpact: 20,
            consequence:
              'La evaporación rompe todavía más la emulsión y concentra demasiado la sal.',
          },
          {
            id: 'c',
            label: 'Volcar harina cruda directo sobre la salsa ya servida en el plato',
            scoreImpact: 5,
            consequence:
              'Deja grumos y sabor a almidón crudo inaceptable en el pase.',
          },
        ],
      },
    ],
    prestigeReward: 75,
    xpReward: 150,
    culicoinsReward: 60,
  },
  {
    id: 'cert-emulsions-science',
    title: 'Especialización en Emulsiones y Ciencia Térmica',
    specialty: 'Físico-química de proteínas, yemas y grasas',
    categoryFocus: 'italiana',
    skillFocusIds: ['ciencia', 'salsas_emulsiones', 'temperaturas'],
    minAcademicRank: 'brigada',
    difficulty: 'avanzado',
    briefing:
      'Misión técnica de laboratorio culinario: debes resolver tres emulsiones inestables (yema, lácteos y almidón) bajo exigencia de restaurante.',
    professorIntro:
      'Detrás de cada salsa sedosa hay física y química puras. No memorices recetas: controla energía térmica, viscosidad y fase dispersa.',
    competencies: [
      { id: 'comp-prot', label: 'Control proteico y coagulación', isFundamental: true },
      { id: 'comp-emul', label: 'Estabilidad de emulsiones', isFundamental: true },
      { id: 'comp-inoc', label: 'Pasteurización e higiene en yemas', isFundamental: true },
      { id: 'comp-almidon', label: 'Uso de almidones naturales', isFundamental: false },
    ],
    steps: [
      {
        id: 'ces-1',
        competencyId: 'comp-prot',
        title: 'Salsa sabayón y carbonara al límite',
        narrativeSituation:
          'Emulsionas yemas y queso duro con pasta recién colada. El termómetro de superficie marca 79 °C en la sartén.',
        question: '¿Qué ocurre si incorporas las yemas directo a esa sartén sin enfriar levemente?',
        hint: 'Recuerda el rango crítico de desnaturalización y coagulación de proteínas de yema.',
        options: [
          {
            id: 'a',
            label: 'Las proteínas coagulan bruscamente por encima de ~68–70 °C formando grumos secos',
            scoreImpact: 100,
            consequence:
              'Diagnosticaste con exactitud: moderar el calor y templar con agua tibia almidonada protege la textura sedosa.',
          },
          {
            id: 'b',
            label: 'Las yemas se vuelven más líquidas y pierden color al superar 80 °C',
            scoreImpact: 20,
            consequence:
              'Ocurre lo contrario: forman una red proteica rígida que expulsa humedad y queda granulosa.',
          },
          {
            id: 'c',
            label: 'El queso se transforma en espuma aireada estable por sí solo',
            scoreImpact: 15,
            consequence:
              'A alta temperatura la caseína y grasa también tienden a separarse en hilos elásticos.',
          },
        ],
      },
      {
        id: 'ces-2',
        competencyId: 'comp-emul',
        title: 'Mayonesa casera cortada a mitad de servicio',
        narrativeSituation:
          'Al emulsionar yema y aceite, se vertió el aceite demasiado rápido y la mezcla se separó en gotas aceitosas flotantes.',
        question: '¿Cómo rescatas esa misma base sin tirar los ingredientes?',
        hint: 'Necesitas reiniciar la fase continua acuosa e incorporar la mezcla cortada como si fuera el aceite.',
        options: [
          {
            id: 'a',
            label: 'Colocar una cucharada de agua tibia o yema fresca en bol limpio e ir batiendo en hilo la mezcla cortada',
            scoreImpact: 100,
            consequence:
              'Reestableces el equilibrio fase acuosa/fase oleosa y recuperas toda la emulsión firme.',
          },
          {
            id: 'b',
            label: 'Seguir agregando un vaso entero de aceite crudo de golpe y calentar al fuego',
            scoreImpact: 10,
            consequence:
              'Aumentar aún más la fase grasa o aplicar calor termina de destruir la emulsión.',
          },
          {
            id: 'c',
            label: 'Congelar la mezcla 20 minutos y volver a batir con hielo',
            scoreImpact: 15,
            consequence:
              'El hielo añade agua sin emulsionante activo y rompe la estabilidad al descongelar.',
          },
        ],
      },
      {
        id: 'ces-3',
        competencyId: 'comp-inoc',
        title: 'Seguridad en preparaciones con huevo poco cocido',
        narrativeSituation:
          'Preparas una crema inglesa / salsa emulsionada para comensales mayores usando huevos frescos de cáscara algo sucia.',
        question: '¿Qué práctica garantiza inocuidad sin dañar el producto?',
        hint: 'La cáscara puede transportar Salmonella hacia el interior al cascar si no se manipula bien.',
        options: [
          {
            id: 'a',
            label: 'Cascado limpio en recipiente aparte, manos lavadas después y cocción controlada sin dejar zona de peligro prolongada',
            scoreImpact: 100,
            consequence:
              'Controlas contaminación física y biológica manteniendo higiene rigurosa.',
          },
          {
            id: 'b',
            label: 'Lavar los huevos con detergente 2 días antes y dejar la salsa 3 horas a temperatura ambiente',
            scoreImpact: 0,
            isCriticalSafetyError: true,
            consequence:
              'Fallo crítico de inocuidad: lavar días antes retira la cutícula protectora y dejar la salsa 3 horas entre 5 °C y 60 °C multiplica bacterias.',
          },
          {
            id: 'c',
            label: 'Servir los huevos cascados sobre la mesa tibia para que cada uno mezcle después',
            scoreImpact: 20,
            isCriticalSafetyError: true,
            consequence:
              'Fallo crítico de inocuidad: exposición prolongada fuera de frío y sin control térmico seguro.',
          },
        ],
      },
      {
        id: 'ces-4',
        competencyId: 'comp-almidon',
        title: 'Contrarreloj · Ligazón brillante de risotto y pasta',
        narrativeSituation:
          'Un risotto está casi listo pero su caldo luce acuoso y suelto en el borde del cucharón.',
        question: 'En 25 segundos, ¿qué combinación genera cremosidad genuina sin crema de leche?',
        hint: 'Temperatura baja + agitación + grasa fría.',
        isTimed: true,
        timeLimitSec: 25,
        options: [
          {
            id: 'a',
            label: 'Apagar el fuego, agregar manteca bien fría en cubos + queso rallado y batir (mantecato)',
            scoreImpact: 100,
            consequence:
              'El almidón liberado del arroz y la manteca fría emulsionan al instante en onda cremosa.',
          },
          {
            id: 'b',
            label: 'Agregar medio litro de agua fría y dejar sin revolver',
            scoreImpact: 10,
            consequence:
              'Diluye todavía más el almidón y corta el punto del grano.',
          },
          {
            id: 'c',
            label: 'Licuar todo el arroz en procesadora 30 segundos',
            scoreImpact: 15,
            consequence:
              'Destruye la estructura del grano generando un engrudo gomoso.',
          },
        ],
      },
    ],
    prestigeReward: 95,
    xpReward: 185,
    culicoinsReward: 75,
  },
  {
    id: 'cert-bakery-ferment',
    title: 'Certificación en Masas y Fermentación Artesanal',
    specialty: 'Gluten, hidratación, laminado y horneado',
    categoryFocus: 'panaderia',
    skillFocusIds: ['masas_pastas', 'ciencia', 'temperaturas'],
    minAcademicRank: 'brigada',
    difficulty: 'avanzado',
    briefing:
      'Turno de madrugada en obrador: debes guiar fermentaciones largas, masas hojaldradas y control de horno con vapor.',
    professorIntro:
      'La panadería perdona poco la impaciencia. Cada pliegue, cada grado de temperatura de agua y cada minuto de fermentación dejan huella en la miga.',
    competencies: [
      { id: 'comp-gluten', label: 'Desarrollo y relajación del gluten', isFundamental: true },
      { id: 'comp-ferm', label: 'Control de fermentación', isFundamental: true },
      { id: 'comp-horno', label: 'Vapor y horneado preciso', isFundamental: true },
      { id: 'comp-hig-masa', label: 'Higiene y conservación de fermentos', isFundamental: false },
    ],
    steps: [
      {
        id: 'cbf-1',
        competencyId: 'comp-gluten',
        title: 'Autólisis con harina e hidratación al 75%',
        narrativeSituation:
          'Vas a amasar pan de masa madre de alta hidratación y quieres lograr extensibilidad sin sobrecargar la batidora.',
        question: '¿Qué ocurre si mezclas solo harina y agua durante 45 minutos antes de sumar la sal?',
        hint: 'Piensa en la hidratación libre de gliadinas y gluteninas.',
        options: [
          {
            id: 'a',
            label: 'Las proteínas se hidratan sin restricción de la sal y empiezan a enlazar la red de gluten suavemente',
            scoreImpact: 100,
            consequence:
              'Acortas el amasado mecánico, mejoras la extensibilidad y obtienes miga más abierta.',
          },
          {
            id: 'b',
            label: 'La harina se seca por falta de sal y pierde capacidad de absorción',
            scoreImpact: 20,
            consequence:
              'La sal tensa y frena parcialmente la hidratación inicial; la autólisis justamente la facilita.',
          },
          {
            id: 'c',
            label: 'La mezcla fermenta al triple sin ningún microorganismo ni levadura',
            scoreImpact: 15,
            consequence:
              'Sin masa madre ni levadura no hay fermentación alcohólica/láctica significativa en 45 minutos.',
          },
        ],
      },
      {
        id: 'cbf-2',
        competencyId: 'comp-ferm',
        title: 'Manteca en el empaste de medialunas',
        narrativeSituation:
          'Durante la segunda vuelta simple de hojaldre fermentado notas que la manteca empieza a ablandarse y amenaza con fundirse dentro de la masa.',
        question: '¿Cuál es la respuesta correcta de obrador?',
        hint: 'Si la grasa y la masa se mezclan en una sola pasta, desaparecen las capas.',
        options: [
          {
            id: 'a',
            label: 'Detener el estirado de inmediato, cubrir y llevar a frío 30–40 minutos para devolver firmeza plástica a la manteca',
            scoreImpact: 100,
            consequence:
              'Salvas la estratificación de capas manteniendo láminas continuas entre masa y grasa.',
          },
          {
            id: 'b',
            label: 'Espolvorear mucha harina y seguir pasando el palo con fuerza hasta que se integre todo',
            scoreImpact: 25,
            consequence:
              'Integras la grasa en la masa logrando un brioche compacto sin láminas hojaldradas.',
          },
          {
            id: 'c',
            label: 'Poner la masa encima del horno caliente para terminar más rápido',
            scoreImpact: 10,
            consequence:
              'Derrite por completo el empaste arruinando el laminado.',
          },
        ],
      },
      {
        id: 'cbf-3',
        competencyId: 'comp-horno',
        title: 'Contrarreloj · Masa lista para el horno',
        narrativeSituation:
          'El pan alcanzó la tensión justa al presionar con el dedo y el horno está a 250 °C.',
        question: '¿Qué decides en los primeros 15 minutos dentro del horno para lograr máxima expansión?',
        hint: '¿Por qué la corteza necesita humedad al principio y calor seco después?',
        isTimed: true,
        timeLimitSec: 25,
        options: [
          {
            id: 'a',
            label: 'Hornear con vapor inicial (olla tapada o bandeja con agua) los primeros minutos y luego destapar para dorar',
            scoreImpact: 100,
            consequence:
              'El vapor retrasa la formación rígida de la corteza permitiendo el máximo empuje en horno (oven spring).',
          },
          {
            id: 'b',
            label: 'Abrir y cerrar la puerta del horno cada minuto con ventilador fuerte desde el segundo 1',
            scoreImpact: 20,
            consequence:
              'Seca y sella la piel de inmediato impidiendo que el pan abra el greñado.',
          },
          {
            id: 'c',
            label: 'Hornear a 110 °C sin precalentar durante 15 minutos',
            scoreImpact: 10,
            consequence:
              'Sin choque térmico inicial no hay expansión vigorosa del gas atrapado.',
          },
        ],
      },
      {
        id: 'cbf-4',
        competencyId: 'comp-hig-masa',
        title: 'Estado del fermento natural',
        narrativeSituation:
          'Un alumno trae un frasco de masa madre olvidada fuera de heladera con manchas rosadas/naranjas filamentosas y olor pútrido.',
        question: '¿Qué dictaminas como responsable de obrador?',
        hint: 'Distingue el líquido grisáceo normal (hooch) de la contaminación por mohos extraños.',
        options: [
          {
            id: 'a',
            label: 'Descartar por completo ese frasco e higienizar utensilios; moho rosado/naranja indica contaminación insegura',
            scoreImpact: 100,
            consequence:
              'Criterio impecable: ante mohos pigmentados no se rescata ni se hornea la cepa.',
          },
          {
            id: 'b',
            label: 'Quitar solo la capa superior con cuchara y usar el fondo para panes de servicio hoy',
            scoreImpact: 0,
            isCriticalSafetyError: true,
            consequence:
              'Fallo crítico de inocuidad: las hifas y micotoxinas penetran en todo el cultivo húmedo.',
          },
          {
            id: 'c',
            label: 'Agregar azúcar para tapar el olor y amasar igual',
            scoreImpact: 0,
            isCriticalSafetyError: true,
            consequence:
              'Fallo crítico de inocuidad: enmascarar signos de deterioro pone en riesgo al consumidor.',
          },
        ],
      },
    ],
    prestigeReward: 95,
    xpReward: 185,
    culicoinsReward: 75,
  },
  {
    id: 'cert-brigade-safety',
    title: 'Dirección de Brigada e Inocuidad Crítica',
    specialty: 'Estándar profesional de seguridad y gestión de cocina',
    categoryFocus: 'saludable',
    skillFocusIds: ['seguridad', 'organizacion', 'temperaturas', 'ingredientes'],
    minAcademicRank: 'oficial',
    difficulty: 'profesional',
    briefing:
      'Auditoría completa en servicio real: cadena de frío, alérgenos, cocciones de proteínas y reacción inmediata bajo presión.',
    professorIntro:
      'Un verdadero chef responde por la salud de cada persona que se sienta a la mesa. Aquí un solo error crítico de seguridad invalida todo lo demás.',
    competencies: [
      { id: 'comp-cadena', label: 'Cadena de frío y zona de peligro', isFundamental: true },
      { id: 'comp-alerg', label: 'Gestión de alérgenos y trazabilidad', isFundamental: true },
      { id: 'comp-coc-seg', label: 'Cocción segura de proteínas', isFundamental: true },
      { id: 'comp-lider', label: 'Resolución rápida de crisis', isFundamental: false },
    ],
    steps: [
      {
        id: 'cbs-1',
        competencyId: 'comp-cadena',
        title: 'Enfriamiento de un fondo caliente de 8 litros',
        narrativeSituation:
          'Terminaste un caldo concentrado de olla grande y debes guardarlo en heladera para mañana.',
        question: '¿Cuál es el protocolo correcto para atravesar rápido la zona de peligro (5 °C a 60 °C)?',
        hint: 'Una olla enorme caliente dentro de la heladera tarda horas en enfriar el centro.',
        options: [
          {
            id: 'a',
            label: 'Dividir en recipientes bajos metálicos sobre baño de hielo/agua fría y refrigerar tapado una vez enfriado',
            scoreImpact: 100,
            consequence:
              'Maximizas superficie de transferencia térmica, bajas rápido de 60 °C a menos de 5 °C y proteges la heladera.',
          },
          {
            id: 'b',
            label: 'Meter la olla entera hirviendo a la heladera pegada a los lácteos crudos',
            scoreImpact: 15,
            isCriticalSafetyError: true,
            consequence:
              'Fallo crítico de cadena de frío: elevas la temperatura interna de toda la heladera poniendo en riesgo alimentos listos para consumir.',
          },
          {
            id: 'c',
            label: 'Dejar la olla tapada en la mesada de cocina tibia hasta la mañana siguiente',
            scoreImpact: 0,
            isCriticalSafetyError: true,
            consequence:
              'Fallo crítico de cadena de frío: más de 8 horas en zona de peligro térmico favorece esporas y toxinas.',
          },
        ],
      },
      {
        id: 'cbs-2',
        competencyId: 'comp-alerg',
        title: 'Comanda con alergia severa a frutos secos',
        narrativeSituation:
          'Un plato originalmente lleva almendras tostadas. El comensal informó alergia grave y ya habías preparado la guarnición cerca de la zona de emplatado.',
        question: '¿Cómo garantizas cero trazas?',
        hint: 'Quitar los trozos visibles con pinza NO elimina proteínas alergénicas.',
        options: [
          {
            id: 'a',
            label: 'Elaborar desde cero en superficie, utensilios y sartén recién lavados separados físicamente',
            scoreImpact: 100,
            consequence:
              'Previene anafilaxia por contacto cruzado con absoluta responsabilidad profesional.',
          },
          {
            id: 'b',
            label: 'Retirar con pinza las almendras visibles del plato ya armado',
            scoreImpact: 0,
            isCriticalSafetyError: true,
            consequence:
              'Fallo crítico de alérgenos: las trazas proteicas invisibles bastan para desencadenar una reacción grave.',
          },
          {
            id: 'c',
            label: 'Saltear en la misma sartén donde recién tostaste almendras sin lavarla',
            scoreImpact: 0,
            isCriticalSafetyError: true,
            consequence:
              'Fallo crítico de alérgenos: el aceite y fondo residual transfieren alérgenos directamente.',
          },
        ],
      },
      {
        id: 'cbs-3',
        competencyId: 'comp-coc-seg',
        title: 'Descongelamiento seguro de carnes',
        narrativeSituation:
          'Necesitas descongelar 3 kg de filetes de pescado y ave para el servicio de mañana.',
        question: '¿Qué método apruebas en tu cocina?',
        hint: 'El exterior nunca debe quedarse tibio mientras el centro sigue congelado.',
        options: [
          {
            id: 'a',
            label: 'En bandeja cerrada en el estante inferior de la heladera (entre 1 °C y 4 °C)',
            scoreImpact: 100,
            consequence:
              'Descongelación pareja sin goteo hacia otros alimentos ni exposición térmica peligrosa.',
          },
          {
            id: 'b',
            label: 'Dejar sumergido en pileta con agua caliente estancada durante 4 horas',
            scoreImpact: 0,
            isCriticalSafetyError: true,
            consequence:
              'Fallo crítico de inocuidad: el exterior permanece en zona de multiplicación bacteriana rápida.',
          },
          {
            id: 'c',
            label: 'Apoyado en una bandeja sobre la cocina encendida toda la tarde',
            scoreImpact: 0,
            isCriticalSafetyError: true,
            consequence:
              'Fallo crítico de inocuidad: choque térmico inseguro para proteínas crudas.',
          },
        ],
      },
      {
        id: 'cbs-4',
        competencyId: 'comp-lider',
        title: 'Contrarreloj · Corte de suministro eléctrico en heladera de pase',
        narrativeSituation:
          'El termómetro de la heladera de servicio subió a 9 °C hace 20 minutos durante un pico de trabajo.',
        question: 'En 20 segundos, ¿qué decisión inmediata ordenas a la brigada?',
        hint: 'Aísla el frío existente y prioriza alimentos de mayor riesgo.',
        isTimed: true,
        timeLimitSec: 20,
        options: [
          {
            id: 'a',
            label: 'Mantener puertas cerradas, trasladar salsas/proteínas críticas a cámara operativa y revisar técnico',
            scoreImpact: 100,
            consequence:
              'Reacción ejecutiva correcta: proteges la cadena térmica antes de que supere el tiempo límite.',
          },
          {
            id: 'b',
            label: 'Dejar las puertas abiertas para ventilar y seguir sirviendo todo el día sin revisar',
            scoreImpact: 10,
            consequence:
              'Disipas el frío residual al instante y expones todo el stock.',
          },
          {
            id: 'c',
            label: 'Desconectar el termómetro para no ver la alerta durante el servicio',
            scoreImpact: 0,
            isCriticalSafetyError: true,
            consequence:
              'Fallo crítico de dirección: ocultar mediciones viola cualquier norma básica de seguridad.',
          },
        ],
      },
    ],
    prestigeReward: 130,
    xpReward: 240,
    culicoinsReward: 100,
  },
];
