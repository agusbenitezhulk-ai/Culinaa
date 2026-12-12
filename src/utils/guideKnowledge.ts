import {
  GuideAuthorizedAction,
  GuideLiveContextSnapshot,
  GuideMemoryState,
  ProfessorOperationMode,
} from '../types/guide';
import { computeAdaptiveUserLevel } from './guideStorage';

export interface LocalGuideResolution {
  handledLocally: boolean;
  operationMode: ProfessorOperationMode;
  text: string;
  suggestedTutorialId?: string;
  suggestedAction?: GuideAuthorizedAction;
}

function normalizeQuery(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Clasifica automáticamente el contexto de la consulta entre:
 * - 'guia' (MODO GUÍA): navegación, herramientas de Culina, temas, XP, Culicoins, Prestigio, Cocina 3D.
 * - 'docente' (MODO DOCENTE): gastronomía, técnica culinaria, ciencia, recetas, cocciones, emulsiones, errores.
 */
export function detectProfessorOperationMode(
  rawQuestion: string,
  snapshot: GuideLiveContextSnapshot
): ProfessorOperationMode {
  const q = normalizeQuery(rawQuestion);
  const guideKeywords =
    /\b(culina|culicoin|culicoins|prestigio|insignia|insignias|cocina 3d|3d|tienda|tema|temas|cristo|apariencia|respaldo|json|tutorial|tutoriales|navegar|donde esta|como funciona|pestana|perfil|configuracion|racha|nivel|xp|recorrido)\b/;
  const docenteKeywords =
    /\b(corto|cortar|emulsion|maillard|almidon|temperatura|horno|hervir|sellar|saltear|gluten|fermentar|masa|caldo|salsa|cuchillo|inocuidad|contaminacion|punto|coccion|receta se|me quedo seca|agua|aceite|manteca|huevo|levadura|carne|pollo|pescado|harina|arroz|por que pasa|tecnica)\b/;

  const hasGuideSignal = guideKeywords.test(q);
  const hasDocenteSignal = docenteKeywords.test(q);

  if (hasDocenteSignal && !hasGuideSignal) return 'docente';
  if (hasGuideSignal && !hasDocenteSignal) return 'guia';
  if (snapshot.currentSection === 'leccion' || snapshot.currentSection === 'receta') {
    return 'docente';
  }
  return hasDocenteSignal ? 'docente' : 'guia';
}

export function resolveLocalGuideAnswer(
  rawQuestion: string,
  snapshot: GuideLiveContextSnapshot,
  memory: GuideMemoryState
): LocalGuideResolution {
  const q = normalizeQuery(rawQuestion);
  const operationMode = detectProfessorOperationMode(rawQuestion, snapshot);

  if (!q) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: 'Escribime cualquier duda sobre cómo funciona Culina (Modo Guía) o sobre técnica y ciencia gastronómica (Modo Docente).',
    };
  }

  // Questions about culinary technique/science route automatically to Modo Docente (Gemini live)
  if (operationMode === 'docente') {
    return {
      handledLocally: false,
      operationMode: 'docente',
      text: '',
    };
  }

  // Nuanced personalized advice or multi-topic recommendations escalate to Gemini live guide
  if (
    /\b(me conviene|recomend|recomiend|suger|estrategia|plan de estudio|orden me|empezar si quiero|cual elijo)\b/.test(
      q
    )
  ) {
    return {
      handledLocally: false,
      operationMode: 'guia',
      text: '',
    };
  }

  const adaptive = computeAdaptiveUserLevel(snapshot, memory);
  const concise =
    memory.preferences.assistanceLevel === 'esencial' ||
    adaptive.level === 'intermedio' ||
    adaptive.level === 'recurrente';

  if (/\b(tema|temas|cristo|cyberpunk|apariencia|estetica|colores|ornamento|ornamentos)\b/.test(q)) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: concise
        ? `Tenés activo el tema "${snapshot.activeThemeName}". Podés alternar al instante entre Cristo y Cyberpunk desde Perfil → Ajustes y temas ("Apariencia y temas") sin alterar tus recetas, exámenes, monedas ni Cocina 3D.`
        : `Tu tema visual actual es "${snapshot.activeThemeName}".\n\n• Cristo: verde olivo, marfil cálido, detalles dorados y cocina 3D natural de madera y piedra.\n• Cyberpunk: grafito oscuro, neón cian/violeta/magenta, detalles holográficos y cocina 3D metálica con LED.\n• Cambialo en Perfil → Ajustes y temas ("Apariencia y temas") sin afectar tu progreso ni inventario.`,
      suggestedAction: {
        kind: 'open_profile_section',
        profileSection: 'ajustes',
        label: 'Ir a Apariencia y temas',
        requiresConfirmation: true,
      },
    };
  }

  if (/\b(recorrido|empezar|comenzar|bienvenida|recompensa|recompensas)\b/.test(q)) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: `El Recorrido Inicial guiado dura ~3 minutos y avanza automáticamente a medida que explorás Inicio, Libros, Gimnasio y Perfil.\n\nAl completarlo por primera vez ganás +25 XP, +20 Culicoins, la insignia de exploración "Primer Recorrido" y el Compendio Iluminado para tu Cocina 3D (nunca otorga Prestigio Académico).`,
      suggestedTutorialId: 'tut-recorrido-inicial',
    };
  }

  if (/\b(culicoin|culicoins|moneda|monedas|plata|dinero)\b/.test(q)) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: concise
        ? `Tenés ${snapshot.culicoins} Culicoins. Los ganás aprobando exámenes de recetas, finales de libro, certificaciones y desafíos diarios en Comunidad, y solo sirven para aspectos visuales y objetos estéticos de tu Cocina 3D.`
        : `Actualmente tenés ${snapshot.culicoins} Culicoins disponibles.\n\nCómo se ganan:\n• Aprobando evaluaciones de recetas y exámenes finales de libro.\n• Completando Certificaciones Oficiales en el Gimnasio.\n• Ganando recompensas diarias en los Desafíos Asincrónicos de Comunidad.\n\nPara qué sirven:\nSolo desbloquean estilos visuales, niveles de tamaño 3D, objetos estéticos de Cocina 3D y cosméticos de Perfil. Nunca compran XP, notas ni aprobaciones académicas.`,
      suggestedTutorialId: 'tut-culicoins',
      suggestedAction: {
        kind: 'open_kitchen_shop',
        label: 'Ir a Tienda Cocina 3D',
        requiresConfirmation: true,
      },
    };
  }

  if (/\b(prestigio|rango|xp|experiencia|nivel|diferencia)\b/.test(q)) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: concise
        ? `Tenés ${snapshot.xp} XP y ${snapshot.academicPrestige} pts de Prestigio (${snapshot.academicRankTitle}). La XP mide tu actividad diaria en lecciones y juegos; el Prestigio solo sube con exámenes y certificaciones aprobadas.`
        : `En Culina se distinguen dos métricas reales:\n• XP (${snapshot.xp} XP): refleja tu constancia en lecciones, juegos educativos, desafíos diarios y práctica general.\n• Prestigio Académico (${snapshot.academicPrestige} pts · Rango: ${snapshot.academicRankTitle}): sube únicamente al aprobar exámenes formales de recetas, exámenes integradores de libros, certificaciones oficiales y menciones de excelencia.`,
      suggestedTutorialId: 'tut-xp-prestigio',
      suggestedAction: {
        kind: 'open_profile_section',
        profileSection: 'stats',
        label: 'Ver XP y Prestigio en Perfil',
        requiresConfirmation: true,
      },
    };
  }

  if (/\b(insignia|insignias|medalla|hito|hitos|logro|logros)\b/.test(q)) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: `Llevás ${snapshot.unlockedBadgesCount} insignias desbloqueadas. Hay insignias evolutivas (suben de Bronce a Maestro según tu dominio real) e insignias coleccionables por hitos únicos (como aprobar finales de libro o certificaciones). Todo se actualiza automáticamente sin intervención manual.`,
      suggestedTutorialId: 'tut-insignias',
      suggestedAction: {
        kind: 'open_profile_section',
        profileSection: 'insignias',
        label: 'Ver Insignias en Perfil',
        requiresConfirmation: true,
      },
    };
  }

  if (/\b(cocina 3d|3d|estilo|estilos|mueble|nivel 2|nivel 3|objeto|objetos)\b/.test(q)) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: concise
        ? `Tu Cocina 3D está en "${snapshot.kitchenStyleName}" (Nivel ${snapshot.kitchenLevel}, ${snapshot.kitchenPlacedCount} objetos colocados). Podés cambiar entre los 7 estilos sin restricciones y probar objetos en vivo antes de comprar.`
        : `Tu Cocina 3D es "${snapshot.kitchenStyleName}" en Nivel ${snapshot.kitchenLevel}, con ${snapshot.kitchenPlacedCount} objetos colocados de ${snapshot.kitchenOwnedCount} desbloqueados.\n\n• Regla principal: todos los estilos (Hogareña, Profesional, Moderna, Rústica, Estudio, Educativa y Comercial) están abiertos para cualquier estudiante sin restricción por perfil.\n• Los 3 niveles amplían el espacio (Isla y Vitrina) conservando tus muebles.\n• Algunos objetos especiales se desbloquean automáticamente por logros académicos y no dan ventaja en exámenes.`,
      suggestedTutorialId: 'tut-cocina-3d',
      suggestedAction: {
        kind: 'open_kitchen_3d',
        label: 'Abrir Mi Cocina 3D',
        requiresConfirmation: true,
      },
    };
  }

  if (/\b(tienda|comprar|probar|catalogo|aspecto|aspectos)\b/.test(q)) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: `La Tienda Culina está integrada en dos lugares: dentro de Mi Cocina 3D → pestaña "Tienda" (ambientes, muebles, electrodomésticos, iluminación y coleccionables, con botón "Probar 3D" antes de gastar Culicoins) y en Perfil → "Personalización" (emblemas, marcos y fondos).`,
      suggestedTutorialId: 'tut-tienda',
      suggestedAction: {
        kind: 'open_kitchen_shop',
        label: 'Abrir Tienda de Cocina 3D',
        requiresConfirmation: true,
      },
    };
  }

  if (/\b(examen|examenes|evaluacion|evaluaciones|certificacion|certificaciones|nota|aprobar)\b/.test(q)) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: `Existen tres instancias formales en Culina:\n1. Evaluación por receta (${snapshot.dominatedRecipesCount}/${snapshot.totalRecipesCount} dominadas): 1 a 3 etapas según dificultad.\n2. Examen final de libro (${snapshot.passedBookExamsCount} aprobados): integrador al dominar todas las recetas de un tomo.\n3. Certificaciones oficiales (${snapshot.passedCertificationsCount} aprobadas): misiones en Gimnasio con máximo diario de intentos.\n\nDurante cualquier evaluación activa, el Profesor bloquea pistas para cuidar la validez del examen.`,
      suggestedTutorialId: 'tut-examenes',
      suggestedAction: {
        kind: 'navigate_tab',
        tabId: 'gimnasio',
        label: 'Ir a Gimnasio y Certificaciones',
        requiresConfirmation: true,
      },
    };
  }

  if (/\b(libro|libros|coleccion|colecciones|lista de compras)\b/.test(q)) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: `En la sección Libros encontrás todas las colecciones organizadas por cocina. Podés filtrar entre Todos, En curso, Dominados y Pendientes, usar la Lista de compras de tus recetas aprobadas y abrir cada libro para ver sus recetas y su examen final integrador.`,
      suggestedTutorialId: 'tut-libros',
      suggestedAction: {
        kind: 'navigate_tab',
        tabId: 'libros',
        label: 'Ir a Libros',
        requiresConfirmation: true,
      },
    };
  }

  if (/\b(receta|recetas|cocinar|bitacora|voz|escuchar|porciones|temporizador)\b/.test(q)) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: `Las recetas tienen vista previa mientras las estudiás y se habilitan como "Listas para cocinar" al aprobar su evaluación. Al abrir una receta dominada podés escalar porciones, escuchar la lectura por voz paso a paso, usar temporizadores y registrar cómo te salió en tu Bitácora real.`,
      suggestedTutorialId: 'tut-recetas',
    };
  }

  if (/\b(gimnasio|juego|juegos|minijuego|minijuegos|desafio diario|habilidad|habilidades)\b/.test(q)) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: `El Gimnasio Culinario (${snapshot.gymXp} XP) entrena 9 disciplinas técnicas y experimentos adaptativos con IA para preparar tus exámenes. En la pestaña Jugar tenés 6 minijuegos rápidos más un Desafío Diario para entrenar decisiones bajo presión sin alterar evaluaciones oficiales.`,
      suggestedTutorialId: 'tut-gimnasio-juegos',
      suggestedAction: {
        kind: 'navigate_tab',
        tabId: 'gimnasio',
        label: 'Ir al Gimnasio',
        requiresConfirmation: true,
      },
    };
  }

  if (/\b(perfil|respaldo|json|exportar|importar|nombre|meta diaria|configuracion|ajustes)\b/.test(q)) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: `En Perfil editás tu nombre (ícono del lápiz), revisás estadísticas y bitácora, equipás cosméticos y en la pestaña "Voz y respaldo" ajustás tu meta diaria, la voz del Profesor y podés exportar/importar todo tu progreso en un archivo .json portátil.`,
      suggestedTutorialId: 'tut-perfil-config',
      suggestedAction: {
        kind: 'open_profile_section',
        profileSection: 'ajustes',
        label: 'Ir a Voz y respaldo',
        requiresConfirmation: true,
      },
    };
  }

  if (/\b(comunidad|canal|canales|ranking|rankings|asincronico)\b/.test(q)) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: `En Comunidad tenés canales de estudio donde podés unirte, aportar recetas, preguntas o mini lecciones, y la pestaña "Rankings y Desafíos" con tablas académicas opcionales y retos asincrónicos verificables que otorgan XP y Culicoins diarios.`,
      suggestedAction: {
        kind: 'navigate_tab',
        tabId: 'comunidad',
        label: 'Ir a Comunidad',
        requiresConfirmation: true,
      },
    };
  }

  if (/\b(tutorial|tutoriales|guia|ayuda|como funciona|modo|modos|aprender|acompanamiento)\b/.test(q)) {
    return {
      handledLocally: true,
      operationMode: 'guia',
      text: `Como tu guía tengo tres modalidades de ayuda y dos enfoques automáticos (Modo Guía para usar Culina y Modo Docente para gastronomía):\n• Aprender: recorrido inicial interactivo + tutoriales paso a paso con avance automático.\n• Consultar: me preguntás sobre Culina o sobre ciencia y técnica culinaria.\n• Acompañamiento: detecto tu nivel y primera visita para ayudarte sin ser invasivo.`,
      suggestedTutorialId: 'tut-recorrido-inicial',
    };
  }

  return {
    handledLocally: false,
    operationMode,
    text: '',
  };
}
