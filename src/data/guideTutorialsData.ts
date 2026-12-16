import { GuideTutorialDefinition, GuideTutorialReward } from '../types/guide';

const STANDARD_TUTORIAL_REWARD: GuideTutorialReward = {
  xp: 15,
  culicoins: 10,
  prestige: 0,
  summaryLabel: '+15 XP · +10 Culicoins',
};

export const ONBOARDING_TOUR_REWARD: GuideTutorialReward = {
  xp: 25,
  culicoins: 20,
  prestige: 0,
  badgeId: 'col-guide-first-tour',
  kitchenItemId: 'decor-guide-codex',
  summaryLabel:
    '+25 XP · +20 Culicoins · Insignia "Primer Recorrido" · Compendio 3D',
};

export const CULINA_TUTORIALS: GuideTutorialDefinition[] = [
  {
    id: 'tut-recorrido-inicial',
    title: 'Recorrido inicial guiado por Culina',
    shortTitle: 'Recorrido inicial',
    categoryLabel: 'Bienvenida interactiva',
    section: 'inicio',
    summary:
      'Recorré las áreas esenciales realizando acciones reales en pantalla con avance automático y recompensa de bienvenida.',
    estimatedMinutes: 3,
    featureKey: 'feat-recorrido-inicial',
    isInteractiveOnboarding: true,
    reward: ONBOARDING_TOUR_REWARD,
    steps: [
      {
        id: 'onb-1',
        title: 'Tu punto de partida en Inicio',
        explanation:
          'Esta tarjeta concentra tu nombre, XP acumulada, racha diaria y el acceso directo a tu próxima lección.',
        detailNote:
          'Desde aquí ves cuánto del recetario oficial ya dominás mediante evaluaciones aprobadas. Podés pausar o retomar este recorrido en cualquier momento.',
        advancedTip:
          'Si ya sabés moverte, podés saltar directo al paso que te interese o pausar el guía para retomar después.',
        practicalExample:
          'Tocá la tarjeta destacada o el botón "Siguiente" para avanzar al módulo de Libros.',
        targetKey: 'home-user-card',
        arrowDirection: 'down',
        requiredSection: 'inicio',
        actionTrigger: {
          type: 'click_target',
          targetKey: 'home-user-card',
          instructionLabel: 'Tocá tu tarjeta de bienvenida (o Siguiente) para comenzar',
        },
      },
      {
        id: 'onb-2',
        title: 'Abrí tus Libros y colecciones',
        explanation:
          'Toda la formación de Culina se organiza en libros temáticos con recetas, lecciones teóricas y examen integrador final.',
        detailNote:
          'Al entrar a "Libros" el tutorial avanza solo y te deja filtrar tomos En curso, Dominados o Pendientes.',
        advancedTip:
          'Los libros desbloquean habilidades transferibles y su examen final otorga la insignia Especialista de Tomo.',
        practicalExample:
          'Tocá "Libros" en la barra de navegación superior (o inferior en móvil) para pasar automáticamente al siguiente paso.',
        targetKey: 'nav-libros',
        arrowDirection: 'up',
        actionTrigger: {
          type: 'enter_section',
          section: 'libros',
          instructionLabel: 'Acción requerida: entrá a la sección "Libros" para avanzar automáticamente',
        },
        authorizedAction: {
          kind: 'navigate_tab',
          tabId: 'libros',
          label: 'Ir a Libros ahora',
          requiresConfirmation: false,
        },
      },
      {
        id: 'onb-3',
        title: 'Visitá el Gimnasio Culinario',
        explanation:
          'El Gimnasio entrena 9 disciplinas prácticas y científicas independientes (cortes, cocción, emulsiones, temperaturas e inocuidad).',
        detailNote:
          'También reúne las Certificaciones Oficiales y experimentos dinámicos con IA para reforzar antes de un examen.',
        advancedTip:
          'Usá los experimentos adaptativos en nivel avanzado para generar hipótesis culinarias inéditas.',
        practicalExample:
          'Tocá "Gimnasio" en la barra de navegación para conocer el mapa de habilidades y avanzar.',
        targetKey: 'nav-gimnasio',
        arrowDirection: 'up',
        actionTrigger: {
          type: 'enter_section',
          section: 'gimnasio',
          instructionLabel: 'Acción requerida: abrí "Gimnasio" para avanzar automáticamente',
        },
        authorizedAction: {
          kind: 'navigate_tab',
          tabId: 'gimnasio',
          label: 'Ir al Gimnasio ahora',
          requiresConfirmation: false,
        },
      },
      {
        id: 'onb-4',
        title: 'Ingresá a tu Perfil de estudiante',
        explanation:
          'En Perfil consultás tu Prestigio Académico, insignias evolutivas, bitácora real, temas visuales y respaldo portátil JSON.',
        detailNote:
          'La XP y las insignias de exploración reconocen tu constancia, mientras que el Prestigio Académico sube solo por evaluaciones formales aprobadas.',
        advancedTip:
          'Desde Perfil → Voz y respaldo podés descargar todo tu progreso en un archivo .json cuando quieras.',
        practicalExample:
          'Tocá "Perfil" en la barra principal para pasar al último tramo del recorrido.',
        targetKey: 'nav-perfil',
        arrowDirection: 'up',
        actionTrigger: {
          type: 'enter_section',
          section: 'perfil',
          instructionLabel: 'Acción requerida: entrá a "Perfil" para avanzar automáticamente',
        },
        authorizedAction: {
          kind: 'navigate_tab',
          tabId: 'perfil',
          label: 'Ir a Perfil ahora',
          requiresConfirmation: false,
        },
      },
      {
        id: 'onb-5',
        title: 'Descubrí Personalización, Cocina 3D y Temas',
        explanation:
          'En "Personalización" equipás emblemas, marcos y efectos o entrás a tu Cocina 3D. Además, desde "Ajustes y temas" podés alternar al instante entre los temas Cristo y Cyberpunk.',
        detailNote:
          'Al completar este paso recibís tu primera recompensa de exploración: XP, Culicoins, la insignia Primer Recorrido y un Compendio 3D decorativo.',
        advancedTip:
          'Podés alternar ornamentos y temas visuales sin afectar tus notas, recetas ni inventario 3D.',
        practicalExample:
          'Tocá la pestaña "Personalización" destacada para completar el recorrido y reclamar tu recompensa.',
        targetKey: 'profile-cosmetics-tab',
        arrowDirection: 'down',
        requiredSection: 'perfil',
        actionTrigger: {
          type: 'click_target',
          targetKey: 'profile-cosmetics-tab',
          instructionLabel: 'Acción final: tocá "Personalización" para completar y recibir tu recompensa',
        },
        authorizedAction: {
          kind: 'open_profile_section',
          profileSection: 'cosmeticos',
          label: 'Abrir Personalización',
          requiresConfirmation: false,
        },
      },
    ],
  },
  {
    id: 'tut-inicio-navegacion',
    title: 'Inicio y navegación general',
    shortTitle: 'Inicio y navegación',
    categoryLabel: 'Orientación',
    section: 'inicio',
    reward: STANDARD_TUTORIAL_REWARD,
    summary:
      'Recorré la pantalla principal, la barra de navegación y tus accesos directos para moverte por Culina sin perderte.',
    estimatedMinutes: 2,
    featureKey: 'feat-navegacion-general',
    steps: [
      {
        id: 'inicio-1',
        title: 'Tu barra principal de secciones',
        explanation:
          'Desde la barra superior en escritorio o inferior en móvil entrás a las 6 áreas clave: Inicio, Libros, Gimnasio, Jugar, Comunidad y Perfil.',
        detailNote:
          'El botón "Profesor" en la barra abre tu estudio de consultas científicas profundas, mientras que este botón flotante te acompaña en cualquier pantalla.',
        practicalExample:
          'Si estás en Libros y querés practicar técnica rápida, tocá "Gimnasio" y volvés luego sin perder tu lugar.',
        targetKey: 'nav-main',
        arrowDirection: 'up',
        requiredSection: 'inicio',
      },
      {
        id: 'inicio-2',
        title: 'Tu resumen de estudiante',
        explanation:
          'Esta tarjeta muestra tu nombre, rango académico actual, XP acumulada, racha diaria y el porcentaje global de dominio del recetario.',
        detailNote:
          'También te muestra la próxima clase recomendada para retomar el estudio con un solo toque.',
        practicalExample:
          'Al completar una lección o aprobar un examen, acá ves subir tu XP y tu dominio real del recetario.',
        targetKey: 'home-user-card',
        arrowDirection: 'down',
        requiredSection: 'inicio',
      },
      {
        id: 'inicio-3',
        title: 'El Plato del Día y tu progreso práctico',
        explanation:
          'Cuando ya dominás recetas, Culina te sugiere un Plato del Día listo para escuchar por voz paso a paso o cocinar con temporizadores reales.',
        detailNote:
          'Si todavía no dominaste ninguna receta, este bloque te guía directo hacia tu primera lección o evaluación.',
        practicalExample:
          'Tocá "Continuar aprendiendo" o "Preparar ahora" para pasar directo de la teoría a la cocina.',
        targetKey: 'home-dish-of-day',
        arrowDirection: 'down',
        requiredSection: 'inicio',
      },
      {
        id: 'inicio-4',
        title: 'Atajo a tu Cocina 3D y libros sugeridos',
        explanation:
          'Más abajo encontrás el acceso a Mi Cocina 3D, las evaluaciones pendientes y tres libros recomendados según lo que venís estudiando.',
        practicalExample:
          'Usá "Explorar todos" si buscás una cocina específica como Panadería o Repostería.',
        targetKey: 'home-books-strip',
        arrowDirection: 'down',
        requiredSection: 'inicio',
      },
    ],
  },
  {
    id: 'tut-academia',
    title: 'Cómo funciona la Academia Culinaria',
    shortTitle: 'Academia Culina',
    categoryLabel: 'Método educativo',
    section: 'inicio',
    summary:
      'Entendé el camino progresivo de Culina: lecciones teóricas, práctica en el Gimnasio, evaluaciones estrictas y certificaciones.',
    estimatedMinutes: 2,
    featureKey: 'feat-academia-culinaria',
    steps: [
      {
        id: 'acad-1',
        title: 'Aprender antes de aprobar',
        explanation:
          'En Culina no se regalan recetas como "dominadas": primero estudiás sus lecciones, comprendés la ciencia detrás y luego rendís su evaluación.',
        detailNote:
          'Tu rango académico sube únicamente por mérito real: exámenes de recetas, finales de libro y certificaciones.',
        practicalExample:
          'Por ejemplo, para dominar Risotto al Limone primero completás su lección sobre almidón y temperatura, y luego aprobás el examen.',
        knowledgeCheck: {
          question: '¿Qué tenés que hacer antes de que una receta figure como dominada?',
          options: [
            'Leer la receta una sola vez',
            'Completar sus lecciones y aprobar la evaluación',
            'Conseguir Culicoins en la tienda',
          ],
          correctIndex: 1,
          explanation: '¡Exacto! Culina reconoce el dominio cuando estudiás la lección y aprobás la evaluación correspondiente.',
        },
        targetKey: 'home-user-card',
        arrowDirection: 'down',
        requiredSection: 'inicio',
      },
      {
        id: 'acad-2',
        title: 'Libros como columna vertebral',
        explanation:
          'Cada libro agrupa recetas de una especialidad. Cuando dominás todas las recetas de un tomo, se habilita su Examen Final Integrador.',
        practicalExample:
          'Podés combinar libros de distintas culturas sin bloqueo por perfil: cualquier estudiante accede a todo el catálogo.',
        targetKey: 'nav-libros',
        arrowDirection: 'up',
        authorizedAction: {
          kind: 'navigate_tab',
          tabId: 'libros',
          label: 'Ir a Libros',
          requiresConfirmation: true,
        },
      },
      {
        id: 'acad-3',
        title: 'Gimnasio para reforzar fundamentos',
        explanation:
          'El Gimnasio entrena 9 habilidades transversales (cortes, emulsiones, cocción, inocuidad) y alberga las Certificaciones Oficiales.',
        practicalExample:
          'Si un examen te marcó errores en temperaturas, entrená esa habilidad en el Gimnasio antes de reintentar.',
        targetKey: 'nav-gimnasio',
        arrowDirection: 'up',
        authorizedAction: {
          kind: 'navigate_tab',
          tabId: 'gimnasio',
          label: 'Ir al Gimnasio',
          requiresConfirmation: true,
        },
      },
    ],
  },
  {
    id: 'tut-libros',
    title: 'Libros y colecciones temáticas',
    shortTitle: 'Libros y colecciones',
    categoryLabel: 'Estudio',
    section: 'libros',
    summary:
      'Aprendé a filtrar colecciones, revisar el dominio de cada tomo y ubicar recetas, lecciones y exámenes finales de libro.',
    estimatedMinutes: 2,
    featureKey: 'feat-libros-colecciones',
    steps: [
      {
        id: 'lib-1',
        title: 'Filtros por estado de avance',
        explanation:
          'Arriba podés filtrar los libros entre Todos, En curso, Dominados y Pendientes para organizar tu estudio sin abrumarte.',
        practicalExample:
          'Elegí "En curso" cuando quieras cerrar un tomo que ya empezaste antes de abrir uno nuevo.',
        knowledgeCheck: {
          question: '¿Qué filtro conviene usar para retomar un libro que ya empezaste?',
          options: ['Dominados', 'En curso', 'Pendientes'],
          correctIndex: 1,
          explanation: 'Correcto. El filtro "En curso" te ayuda a continuar lo que ya empezaste.',
        },
        targetKey: 'books-filters',
        arrowDirection: 'down',
        requiredSection: 'libros',
        authorizedAction: {
          kind: 'navigate_tab',
          tabId: 'libros',
          label: 'Abrir Libros',
          requiresConfirmation: true,
        },
      },
      {
        id: 'lib-2',
        title: 'Lista de compras inteligente',
        explanation:
          'El botón "Lista de compras" reúne los ingredientes de tus recetas ya dominadas para planificar tu cocina real.',
        practicalExample:
          'Úsala antes de hacer las compras de la semana para verificar cantidades exactas.',
        targetKey: 'books-shopping-list',
        arrowDirection: 'down',
        requiredSection: 'libros',
      },
      {
        id: 'lib-3',
        title: 'Tarjetas de cada libro y progreso',
        explanation:
          'Cada tarjeta indica cuántas recetas dominaste del libro, cuántas están en aprendizaje y si el examen final integrador del tomo ya está listo.',
        detailNote:
          'Al entrar a un libro ves sus habilidades transferibles al Gimnasio y el detalle de cada receta.',
        practicalExample:
          'Tocá cualquier libro para ver sus recetas, iniciar una lección o rendir su evaluación integradora.',
        targetKey: 'books-grid',
        arrowDirection: 'up',
        requiredSection: 'libros',
      },
    ],
  },
  {
    id: 'tut-recetas',
    title: 'Recetas y modo preparación',
    shortTitle: 'Recetas y preparación',
    categoryLabel: 'Práctica real',
    section: 'libros',
    summary:
      'Cómo pasar de la vista previa de estudio a la ficha completa con escala de porciones, voz narrada, temporizadores y bitácora.',
    estimatedMinutes: 2,
    featureKey: 'feat-recetas-preparacion',
    steps: [
      {
        id: 'rec-1',
        title: 'Vista previa vs. receta dominada',
        explanation:
          'Antes de aprobar la evaluación de una receta podés consultar su vista previa de estudio. Una vez aprobada, queda marcada como "Lista para cocinar".',
        practicalExample:
          'Entrá a cualquier libro en Libros y tocá una receta para abrir su ficha técnica.',
        targetKey: 'books-grid',
        arrowDirection: 'up',
        requiredSection: 'libros',
        authorizedAction: {
          kind: 'navigate_tab',
          tabId: 'libros',
          label: 'Ver recetas en Libros',
          requiresConfirmation: true,
        },
      },
      {
        id: 'rec-2',
        title: 'Escuchar paso a paso y cocinar con manos libres',
        explanation:
          'Dentro de una receta dominada podés activar la narración por voz (con velocidad y timbre elegidos en Perfil), escalar porciones y usar temporizadores.',
        detailNote:
          'Al terminar de cocinar en la vida real, anotá cómo te salió en la Bitácora de Cocción para que el Profesor registre aciertos o desvíos.',
        practicalExample:
          'En Inicio, El Plato del Día incluye botones directos de "Preparar ahora" y "Escuchar".',
        targetKey: 'home-dish-of-day',
        arrowDirection: 'down',
        requiredSection: 'inicio',
      },
    ],
  },
  {
    id: 'tut-examenes',
    title: 'Exámenes, evaluaciones y certificaciones',
    shortTitle: 'Exámenes y evaluaciones',
    categoryLabel: 'Evaluación',
    section: 'inicio',
    summary:
      'Conocé los tres niveles de evaluación (por receta, final de libro y misiones de certificación) y sus reglas de rigor.',
    estimatedMinutes: 2,
    featureKey: 'feat-examenes-evaluaciones',
    steps: [
      {
        id: 'ex-1',
        title: 'Evaluación por receta',
        explanation:
          'Cuando completás las lecciones de una receta, aparece lista para rendir su examen de 1 a 3 etapas según su dificultad.',
        detailNote:
          'Si ya aprobaste, podés repasarla sin inflar artificialmente tu XP ni tu prestigio.',
        practicalExample:
          'Mirá el bloque "Listas para evaluación final" en Inicio o dentro de cada libro.',
        targetKey: 'home-pending-evals',
        arrowDirection: 'down',
        requiredSection: 'inicio',
      },
      {
        id: 'ex-2',
        title: 'Certificaciones Oficiales con límite diario',
        explanation:
          'En Gimnasio → Certificaciones oficiales encontrás misiones de especialidad con límite de intentos por día y criterio estricto de inocuidad.',
        detailNote:
          'Durante cualquier examen formal activo, el Profesor bloquea pistas y asistencia para garantizar validez académica.',
        practicalExample:
          'Si aprobás una certificación con excelencia y sin pistas, sumás prestigio adicional y Culicoins.',
        targetKey: 'gym-subtabs',
        arrowDirection: 'down',
        requiredSection: 'gimnasio',
        authorizedAction: {
          kind: 'navigate_tab',
          tabId: 'gimnasio',
          label: 'Ir a Gimnasio y Certificaciones',
          requiresConfirmation: true,
        },
      },
    ],
  },
  {
    id: 'tut-gimnasio-juegos',
    title: 'Gimnasio Culinario y Juegos educativos',
    shortTitle: 'Gimnasio y juegos',
    categoryLabel: 'Entrenamiento',
    section: 'gimnasio',
    summary:
      'Diferenciá el entrenamiento técnico del Gimnasio (9 habilidades + IA adaptativa) de los 6 minijuegos rápidos de Jugar.',
    estimatedMinutes: 2,
    featureKey: 'feat-gimnasio-juegos',
    steps: [
      {
        id: 'gym-1',
        title: 'Mapa de 9 habilidades técnicas',
        explanation:
          'El Gimnasio separa la práctica en 9 disciplinas: Cortes, Cocción, Ciencia, Ingredientes, Salsas, Masas, Temperaturas, Organización y Seguridad.',
        detailNote:
          'Además incluye experimentos adaptativos generados con IA cuando querés practicar un caso inédito.',
        practicalExample:
          'Elegí cualquier tarjeta del mapa de habilidades para abrir ejercicios graduados y ver libros vinculados.',
        targetKey: 'gym-skills-map',
        arrowDirection: 'up',
        requiredSection: 'gimnasio',
        authorizedAction: {
          kind: 'navigate_tab',
          tabId: 'gimnasio',
          label: 'Abrir Gimnasio',
          requiresConfirmation: true,
        },
      },
      {
        id: 'gym-2',
        title: 'Juegos rápidos y Desafío Diario',
        explanation:
          'En la pestaña Jugar tenés 6 minijuegos (como Rescata el Plato, Laboratorio de Sabores y Contrarreloj) más un Desafío Diario.',
        detailNote:
          'Los juegos suman XP y desbloquean utensilios/títulos lúdicos, pero nunca reemplazan ni alteran tus exámenes oficiales.',
        practicalExample:
          'Cuando tengas 3 minutos libres, probá el Desafío Diario para mantener tu racha activa.',
        targetKey: 'play-modes',
        arrowDirection: 'up',
        requiredSection: 'jugar',
        authorizedAction: {
          kind: 'navigate_tab',
          tabId: 'jugar',
          label: 'Ir a Jugar',
          requiresConfirmation: true,
        },
      },
    ],
  },
  {
    id: 'tut-cocina-3d',
    title: 'Tu Cocina 3D interactiva',
    shortTitle: 'Cocina 3D',
    categoryLabel: 'Espacio 3D',
    section: 'cocina_3d',
    summary:
      'Mové la cámara, probá los 7 estilos visuales, ampliá hasta Nivel 3 sin perder objetos y decorá tu espacio.',
    estimatedMinutes: 3,
    featureKey: 'feat-cocina-3d',
    steps: [
      {
        id: 'c3d-1',
        title: 'Entrá a Mi Cocina 3D',
        explanation:
          'Podés abrir tu cocina 3D desde Inicio o desde tu Perfil. Todos los usuarios tienen acceso libre a cualquier estilo sin restricciones por perfil.',
        detailNote:
          'Tu cocina es un espacio estético y de orgullo por logros: no otorga ventajas académicas ni modifica notas.',
        practicalExample:
          'Tocá "Abrir 3D" en la tarjeta de Inicio para ingresar al estudio interactivo.',
        targetKey: 'home-kitchen-3d',
        arrowDirection: 'down',
        requiredSection: 'inicio',
        authorizedAction: {
          kind: 'open_kitchen_3d',
          label: 'Abrir Mi Cocina 3D',
          requiresConfirmation: true,
        },
      },
      {
        id: 'c3d-2',
        title: 'Controles de cámara y vista 3D',
        explanation:
          'Arriba tenés atajos rápidos de cámara (General, Mesada, Isla y Estante) y también podés rotar o hacer zoom arrastrando la escena.',
        practicalExample:
          'Elegí "Mesada" antes de ubicar una cafetera o tabla de corte para verla bien de cerca.',
        targetKey: 'kitchen-camera-bar',
        arrowDirection: 'down',
        requiredSection: 'cocina_3d',
      },
      {
        id: 'c3d-3',
        title: 'Estilos visuales y 3 niveles de tamaño',
        explanation:
          'En "Estilos y Nivel" alternás entre 7 ambientes (Hogareña, Profesional, Moderna, Rústica, Estudio, Educativa y Comercial) y ampliás hasta Nivel 3.',
        detailNote:
          'Al subir de nivel se suman nuevas zonas como Isla y Vitrina de Trofeos conservando todos tus muebles ya colocados.',
        practicalExample:
          'Usá "Probar 3D" en un estilo o nivel nuevo antes de decidir desbloquearlo.',
        targetKey: 'kitchen-styles-list',
        arrowDirection: 'left',
        requiredSection: 'cocina_3d',
      },
    ],
  },
  {
    id: 'tut-personalizacion',
    title: 'Personalización y objetos desbloqueables',
    shortTitle: 'Personalización y objetos',
    categoryLabel: 'Colección',
    section: 'cocina_3d',
    summary:
      'Aprendé cómo se desbloquean objetos reales por logros académicos, juegos, profesor y perfil estético.',
    estimatedMinutes: 2,
    featureKey: 'feat-personalizacion-objetos',
    steps: [
      {
        id: 'pers-1',
        title: 'Inventario de objetos 3D',
        explanation:
          'En la pestaña "Inventario" dentro de Cocina 3D ves tus muebles, electrodomésticos, utensilios, iluminación y trofeos desbloqueados.',
        detailNote:
          'Tocá un objeto en tu inventario y elegí uno de los marcadores dorados en la escena para ubicarlo, rotarlo 45° o cambiar su acabado.',
        practicalExample:
          'Los objetos especiales —como el Cuchillo de Chef o el Trofeo de Libro— se desbloquean automáticamente al cumplir hitos académicos reales.',
        targetKey: 'kitchen-tab-inventario',
        arrowDirection: 'down',
        requiredSection: 'cocina_3d',
        authorizedAction: {
          kind: 'open_kitchen_3d',
          label: 'Abrir Cocina 3D',
          requiresConfirmation: true,
        },
      },
      {
        id: 'pers-2',
        title: 'Personalización visual del perfil',
        explanation:
          'En Perfil → Personalización equipás emblemas, marcos, fondos y efectos sutiles usando tus Culicoins.',
        practicalExample:
          'Cambiar tu marco o emblema actualiza de inmediato la cabecera de tu perfil sin afectar tus estadísticas.',
        targetKey: 'profile-cosmetics-tab',
        arrowDirection: 'down',
        requiredSection: 'perfil',
        authorizedAction: {
          kind: 'open_profile_section',
          profileSection: 'cosmeticos',
          label: 'Ir a Personalización en Perfil',
          requiresConfirmation: true,
        },
      },
    ],
  },
  {
    id: 'tut-tienda',
    title: 'Tienda Culina (Cocina 3D y Aspectos)',
    shortTitle: 'Tienda Culina',
    categoryLabel: 'Economía',
    section: 'tienda_3d',
    summary:
      'Explorá categorías, buscá objetos, probalos en vivo dentro de la escena 3D antes de comprar y mirá qué logros desbloquean piezas especiales.',
    estimatedMinutes: 2,
    featureKey: 'feat-tienda-culina',
    steps: [
      {
        id: 'tnd-1',
        title: 'Entrar a la Tienda desde Cocina 3D',
        explanation:
          'La pestaña "Tienda" dentro de Mi Cocina 3D reúne los 7 ambientes y el catálogo completo de equipamiento, decoración y piezas especiales.',
        practicalExample:
          'Usá los filtros por categoría (Muebles, Electrodomésticos, Iluminación, Coleccionables) o por fuente de desbloqueo.',
        targetKey: 'kitchen-tab-tienda',
        arrowDirection: 'down',
        requiredSection: 'tienda_3d',
        authorizedAction: {
          kind: 'open_kitchen_shop',
          label: 'Abrir Tienda de Cocina 3D',
          requiresConfirmation: true,
        },
      },
      {
        id: 'tnd-2',
        title: 'Probar en vivo antes de gastar Culicoins',
        explanation:
          'Cada artículo de la tienda incluye un botón "Probar 3D" que lo ubica temporalmente en tu cocina y te deja cambiar color y zona sin comprarlo todavía.',
        detailNote:
          'Los artículos marcados como logro académico o juego muestran exactamente qué meta tenés que cumplir para obtenerlos sin monedas.',
        practicalExample:
          'Probá una lámpara colgante de cobre en la escena antes de confirmar la compra.',
        targetKey: 'kitchen-shop-catalog',
        arrowDirection: 'left',
        requiredSection: 'tienda_3d',
      },
    ],
  },
  {
    id: 'tut-culicoins',
    title: 'Culicoins: cómo se ganan y para qué sirven',
    shortTitle: 'Culicoins',
    categoryLabel: 'Economía',
    section: 'perfil',
    summary:
      'Entendé las fuentes reales de Culicoins y por qué la economía respeta siempre la integridad académica.',
    estimatedMinutes: 2,
    featureKey: 'feat-culicoins',
    steps: [
      {
        id: 'coin-1',
        title: 'Tu saldo de Culicoins',
        explanation:
          'Ganás Culicoins aprobando exámenes de recetas, exámenes finales de libros, certificaciones oficiales y desafíos asincrónicos diarios en Comunidad.',
        detailNote:
          'Los Culicoins sirven exclusivamente para aspectos del perfil, niveles visuales y objetos estéticos de tu Cocina 3D. Nunca compran XP, notas ni aprobaciones.',
        practicalExample:
          'Revisá tu saldo disponible arriba en Cocina 3D o en la pestaña Personalización de tu Perfil.',
        targetKey: 'profile-culicoins-card',
        arrowDirection: 'down',
        requiredSection: 'perfil',
        authorizedAction: {
          kind: 'open_profile_section',
          profileSection: 'cosmeticos',
          label: 'Ver saldo en Perfil',
          requiresConfirmation: true,
        },
      },
    ],
  },
  {
    id: 'tut-xp-prestigio',
    title: 'XP y Prestigio Académico',
    shortTitle: 'XP y Prestigio',
    categoryLabel: 'Progresión',
    section: 'perfil',
    summary:
      'Distinguí entre XP (actividad constante en clases, juegos y retos) y Prestigio Académico (rango otorgado por evaluaciones formales).',
    estimatedMinutes: 2,
    featureKey: 'feat-xp-prestigio',
    steps: [
      {
        id: 'xp-1',
        title: 'XP y nivel de práctica diaria',
        explanation:
          'La XP refleja tu ritmo de estudio y constancia: sube con lecciones, preguntas comunitarias, juegos, desafíos y exámenes.',
        practicalExample:
          'Ajustá tu meta diaria en Perfil → Voz y respaldo entre 30, 60 o 100 XP según tu tiempo.',
        targetKey: 'profile-stats-kpi',
        arrowDirection: 'down',
        requiredSection: 'perfil',
        authorizedAction: {
          kind: 'open_profile_section',
          profileSection: 'stats',
          label: 'Ver Stats en Perfil',
          requiresConfirmation: true,
        },
      },
      {
        id: 'xp-2',
        title: 'Prestigio Académico y rangos',
        explanation:
          'El Prestigio Académico sube únicamente cuando aprobás evaluaciones oficiales (recetas, libros, certificaciones y menciones de excelencia).',
        detailNote:
          'Define tu rango en la Academia (desde Aspirante hasta Gran Maestro) y habilita certificaciones más exigentes.',
        practicalExample:
          'En el historial "Últimos reconocimientos" ves exactamente cada evaluación que sumó prestigio.',
        targetKey: 'profile-prestige-card',
        arrowDirection: 'up',
        requiredSection: 'perfil',
      },
    ],
  },
  {
    id: 'tut-insignias',
    title: 'Insignias, hitos y progresión',
    shortTitle: 'Insignias y progresión',
    categoryLabel: 'Reconocimientos',
    section: 'perfil',
    summary:
      'Descubrí cómo evolucionan las insignias por méritos reales, cómo se registran los hitos y cómo funciona la bitácora de cocción.',
    estimatedMinutes: 2,
    featureKey: 'feat-insignias-progresion',
    steps: [
      {
        id: 'ins-1',
        title: 'Insignias evolutivas y coleccionables',
        explanation:
          'En Perfil → Insignias encontrás insignias que suben de rango (Bronce, Plata, Oro, Maestro) según tu dominio real y medallas coleccionables por hitos únicos.',
        practicalExample:
          'Al dominar más recetas de un libro o completar prácticas del Gimnasio, las insignias se actualizan solas.',
        targetKey: 'profile-badges-tab',
        arrowDirection: 'down',
        requiredSection: 'perfil',
        authorizedAction: {
          kind: 'open_profile_section',
          profileSection: 'insignias',
          label: 'Ver Insignias',
          requiresConfirmation: true,
        },
      },
      {
        id: 'ins-2',
        title: 'Hitos culinarios y Bitácora de cocción real',
        explanation:
          'En "Hitos y bitácora" revisás logros clave del recorrido junto a tus notas reales de cada plato que cocinaste en casa.',
        practicalExample:
          'Anotar en tu bitácora que "se cortó" o "quedó al punto" alimenta la memoria pedagógica del Profesor.',
        targetKey: 'profile-hitos-tab',
        arrowDirection: 'down',
        requiredSection: 'perfil',
        authorizedAction: {
          kind: 'open_profile_section',
          profileSection: 'hitos',
          label: 'Ver Hitos y Bitácora',
          requiresConfirmation: true,
        },
      },
    ],
  },
  {
    id: 'tut-perfil-config',
    title: 'Perfil, voz y respaldo portátil',
    shortTitle: 'Perfil y configuración',
    categoryLabel: 'Ajustes',
    section: 'perfil',
    summary:
      'Editá tu nombre de estudiante, configurá la narración por voz y exportá o importá todo tu progreso en un archivo JSON.',
    estimatedMinutes: 2,
    featureKey: 'feat-perfil-configuracion',
    steps: [
      {
        id: 'perf-1',
        title: 'Nombre de estudiante y cabecera',
        explanation:
          'En la cabecera de Perfil podés editar tu nombre tocando el ícono del lápiz y ver tu rango y nivel de un vistazo.',
        practicalExample:
          'Tu nombre actualizado se usa en Comunidad, certificaciones y cuando el Profesor conversa con vos.',
        targetKey: 'profile-header',
        arrowDirection: 'down',
        requiredSection: 'perfil',
        authorizedAction: {
          kind: 'navigate_tab',
          tabId: 'perfil',
          label: 'Abrir Perfil',
          requiresConfirmation: true,
        },
      },
      {
        id: 'perf-2',
        title: 'Apariencia, temas, voz y respaldo JSON',
        explanation:
          'En "Ajustes y temas" elegís el tema visual global (Cristo o Cyberpunk), la voz del Profesor, tu meta diaria y exportás un respaldo .json con todo tu progreso.',
        detailNote:
          'Guardá un archivo .json periódicamente si cambiás de navegador o querés llevar tu cuenta portátil a otro dispositivo.',
        practicalExample:
          'Tocá "Exportar progreso" antes de limpiar datos del navegador para conservar todo intacto.',
        targetKey: 'profile-backup-card',
        arrowDirection: 'up',
        requiredSection: 'perfil',
        authorizedAction: {
          kind: 'open_profile_section',
          profileSection: 'ajustes',
          label: 'Ir a Ajustes y temas',
          requiresConfirmation: true,
        },
      },
    ],
  },
];

export function getTutorialById(tutorialId: string): GuideTutorialDefinition | undefined {
  return CULINA_TUTORIALS.find((t) => t.id === tutorialId);
}

export function getTutorialReward(tutorialId: string): GuideTutorialReward {
  const tut = getTutorialById(tutorialId);
  if (tut?.reward) return tut.reward;
  return {
    xp: 15,
    culicoins: 10,
    prestige: 0,
    summaryLabel: '+15 XP · +10 Culicoins',
  };
}
