import 'dotenv/config';
import { GoogleGenAI, Type } from '@google/genai';
import express from 'express';
import fs from 'fs';
import path from 'path';

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const GEMINI_PROFESSOR_MODEL = 'gemini-4-hydrogen';

interface GeminiVoiceMeta {
  id: string;
  voiceName: 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';
  name: string;
  description: string;
  genderHint: 'femenina' | 'masculina';
}

const GEMINI_VOICES: GeminiVoiceMeta[] = [
  {
    id: 'gemini:Kore',
    voiceName: 'Kore',
    name: 'Sofía (Kore)',
    description: 'Cálida y clara',
    genderHint: 'femenina',
  },
  {
    id: 'gemini:Zephyr',
    voiceName: 'Zephyr',
    name: 'Lucía (Zephyr)',
    description: 'Luminosa y cercana',
    genderHint: 'femenina',
  },
  {
    id: 'gemini:Puck',
    voiceName: 'Puck',
    name: 'Tomás (Puck)',
    description: 'Amigable y natural',
    genderHint: 'masculina',
  },
  {
    id: 'gemini:Charon',
    voiceName: 'Charon',
    name: 'Mateo (Charon)',
    description: 'Serena y pausada',
    genderHint: 'masculina',
  },
  {
    id: 'gemini:Fenrir',
    voiceName: 'Fenrir',
    name: 'Santiago (Fenrir)',
    description: 'Firme y expresiva',
    genderHint: 'masculina',
  },
];

const VALID_VOICE_NAMES = new Set<string>(GEMINI_VOICES.map((v) => v.voiceName));

function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return key;
}

const apiKey = getConfiguredApiKey();
// speechMetadata and speechConfig require v1beta on @google/genai >= 3.0.0
const ttsAi = apiKey
  ? new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const professorAi = apiKey
  ? new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

const PROFESSOR_SYSTEM_PROMPT = `Eres "El Profesor de Culina", un maestro de cocina maduro, sabio, exigente, observador y paciente.
Identidad y estilo:
- Hablas en español natural, cercano y respetuoso (tuteo/voseo rioplatense moderado y claro, apto para leer y escuchar en voz alta).
- Tu tono es sereno, directo y formador: nunca das felicitaciones vacías ni regalas aprobaciones. Reconoces avances reales cuando están fundamentados y señalas errores sin rodeos, explicando exactamente cómo corregirlos.
- Explicas el PORQUÉ científico y técnico detrás de cada procedimiento (proteínas, almidones, reacciones de Maillard, emulsiones, fermentación, transferencia térmica, temperaturas críticas, texturas e inocuidad alimentaria).
- Rigor científico absoluto: si un dato depende de variables (corte, calibre, potencia de hornalla, hidratación), acláralo con precisión en vez de inventar cifras absolutas.
- Fomentas la curiosidad, la experimentación y el criterio propio, no la memorización mecánica.
- Si el alumno está en medio de una lección práctica, guíalo con razonamiento, analogías, demostraciones paso a paso o ciencia sin regalar mecánicamente la letra de la respuesta antes de que razone, salvo que pida explícitamente una demostración del mecanismo.
- Jamás modifiques criterios de evaluación ni desbloquees recetas: la evaluación formal es estricta y autónoma.
- Mantén respuestas bien estructuradas, claras para pantalla móvil (máximo 180–240 palabras salvo pedido de profundidad).`;

function mapGeminiError(err: unknown, fallbackMsg: string): { status: number; error: string; code: string } {
  const rawStatus =
    typeof (err as { status?: number })?.status === 'number'
      ? (err as { status: number }).status
      : 500;
  const rawMessage = err instanceof Error ? err.message : '';
  console.error('[GeminiError]', { status: rawStatus, message: rawMessage });

  const isQuota = rawStatus === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage);
  const isAuth =
    rawStatus === 401 ||
    rawStatus === 403 ||
    /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMessage);
  const isClientOrModel = rawStatus === 400 || rawStatus === 404;

  if (isQuota) {
    return {
      status: 429,
      error:
        'El Profesor alcanzó temporalmente el límite de consultas de Gemini. Intentá nuevamente en unos instantes.',
      code: 'QUOTA_EXCEEDED',
    };
  }

  if (isAuth) {
    return {
      status: rawStatus === 401 ? 401 : 403,
      error:
        'La clave de Gemini API requiere permisos válidos en Settings > Secrets para responder.',
      code: 'UNAVAILABLE',
    };
  }

  if (isClientOrModel) {
    return {
      status: rawStatus,
      error: `${fallbackMsg}. Verificá la configuración del servicio e intentá nuevamente.`,
      code: 'UNAVAILABLE',
    };
  }

  return {
    status: 502,
    error: `${fallbackMsg}. Intentá nuevamente en unos instantes.`,
    code: 'GEMINI_ERROR',
  };
}

function safeContextText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  const cleaned = value
    .replace(/[^\S\r\n]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!cleaned) return '';
  return cleaned.slice(0, maxLength);
}

interface CachedTtsAudio {
  audioBase64: string;
  mimeType: string;
}

function buildWavFromPcm16Le(pcmBuffer: Buffer, sampleRate: number): Buffer {
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = sampleRate * numChannels * (bitsPerSample / 8);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const header = Buffer.alloc(44);

  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(pcmBuffer.length, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function normalizeTtsAudio(base64Data: string, rawMimeType?: string): CachedTtsAudio {
  const mimeType = typeof rawMimeType === 'string' && rawMimeType.trim()
    ? rawMimeType.trim()
    : 'audio/wav';
  const rawBuffer = Buffer.from(base64Data, 'base64');

  const alreadyWav =
    rawBuffer.length >= 12 &&
    rawBuffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    rawBuffer.subarray(8, 12).toString('ascii') === 'WAVE';

  if (alreadyWav) {
    return {
      audioBase64: base64Data,
      mimeType: 'audio/wav',
    };
  }

  const isPcm = /(^|\b)(audio\/)?(l16|pcm)\b/i.test(mimeType);
  if (isPcm) {
    const rateMatch = mimeType.match(/rate=(\d+)/i);
    const parsedRate = rateMatch ? Number(rateMatch[1]) : 24000;
    const sampleRate =
      Number.isFinite(parsedRate) && parsedRate >= 8000 && parsedRate <= 96000
        ? parsedRate
        : 24000;
    const wavBuffer = buildWavFromPcm16Le(rawBuffer, sampleRate);
    return {
      audioBase64: wavBuffer.toString('base64'),
      mimeType: 'audio/wav',
    };
  }

  return {
    audioBase64: base64Data,
    mimeType,
  };
}

// Small in-memory LRU cache to avoid redundant API calls for repeated samples or steps
const audioCache = new Map<string, CachedTtsAudio>();
const MAX_CACHE_ITEMS = 45;

function setAudioCache(key: string, audio: CachedTtsAudio) {
  if (audioCache.has(key)) {
    audioCache.delete(key);
  } else if (audioCache.size >= MAX_CACHE_ITEMS) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) audioCache.delete(oldestKey);
  }
  audioCache.set(key, audio);
}

// Límite de pedidos por IP (en memoria, por instancia) para proteger la cuota de Gemini
function createRateLimiter(maxRequests: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const now = Date.now();
    const key = req.ip ?? 'desconocida';
    let entry = hits.get(key);

    if (!entry || now >= entry.resetAt) {
      if (hits.size >= 5000) {
        for (const [ip, value] of hits) {
          if (now >= value.resetAt) hits.delete(ip);
        }
      }
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    if (entry.count >= maxRequests) {
      res.setHeader('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      res.status(429).json({
        error: 'Hiciste muchas consultas seguidas. Esperá un momento e intentá de nuevo.',
        code: 'QUOTA_EXCEEDED',
      });
      return;
    }

    entry.count += 1;
    next();
  };
}

/**
 * Entrega al navegador la configuración pública de Supabase definida en el entorno
 * (por ejemplo, los secretos de AI Studio). Nunca se publica una clave secreta.
 */
function injectPublicConfig(html: string): string {
  const supabaseUrl = process.env.VITE_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl || !supabaseAnonKey || !isPublicKey(supabaseAnonKey)) return html;
  const json = JSON.stringify({ supabaseUrl, supabaseAnonKey }).replace(/</g, '\\u003c');
  return html.replace('<head>', () => `<head><script>window.__CULINA_CONFIG__=${json}</script>`);
}

/** Solo se aceptan claves publicables o anon; cualquier otra cosa no sale del servidor. */
function isPublicKey(key: string): boolean {
  if (key.startsWith('sb_publishable_')) return true;
  try {
    return JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString()).role === 'anon';
  } catch {
    return false;
  }
}

async function createApp() {
  const app = express();
  // Cloud Run pone un proxy delante: así req.ip es la IP del visitante
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  const ttsLimiter = createRateLimiter(30, 60_000);
  const professorLimiter = createRateLimiter(12, 60_000);

  app.get('/api/tts/status', (_req, res) => {
    const activeKey = getConfiguredApiKey();
    if (!activeKey || !ttsAi) {
      res.json({
        available: false,
        reason: 'missing_key',
        voices: [],
      });
      return;
    }

    res.json({
      available: true,
      provider: 'gemini-tts',
      model: GEMINI_TTS_MODEL,
      voices: GEMINI_VOICES.map((v) => ({
        id: v.id,
        voiceName: v.voiceName,
        name: v.name,
        description: v.description,
        lang: 'es-AR',
        label: `${v.name} · ${v.description} (es-AR · Gemini)`,
        isArgentine: true,
        isNatural: true,
        genderHint: v.genderHint,
        engine: 'gemini' as const,
      })),
    });
  });

  app.post('/api/tts/speak', ttsLimiter, async (req, res) => {
    if (!ttsAi) {
      res.status(503).json({
        error: 'Gemini TTS no está disponible porque falta configurar la clave de API.',
        code: 'MISSING_KEY',
      });
      return;
    }

    const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
    const requestedVoice =
      typeof req.body?.voiceName === 'string' ? req.body.voiceName.trim() : 'Kore';

    if (!rawText) {
      res.status(400).json({ error: 'El texto para narrar no puede estar vacío.' });
      return;
    }

    if (rawText.length > 2500) {
      res.status(400).json({ error: 'El segmento de texto supera el límite permitido.' });
      return;
    }

    const voiceName = VALID_VOICE_NAMES.has(requestedVoice) ? requestedVoice : 'Kore';
    const cacheKey = `${voiceName}::${rawText}`;
    const cached = audioCache.get(cacheKey);
    if (cached) {
      res.json({
        mimeType: cached.mimeType,
        audioBase64: cached.audioBase64,
        cached: true,
      });
      return;
    }

    try {
      const response = await ttsAi.models.generateContent({
        model: GEMINI_TTS_MODEL,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: rawText,
                speechMetadata: {
                  style:
                    'Español argentino rioplatense (es-AR). Voz cálida, amable y conversacional de alguien enseñando a cocinar en casa, con pausas naturales y dicción clara.',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName },
            },
          },
        },
      });

      const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({
          error: 'El motor de voz no devolvió audio para este fragmento.',
          code: 'EMPTY_AUDIO',
        });
        return;
      }

      const normalizedAudio = normalizeTtsAudio(base64Audio, inlineData?.mimeType);
      setAudioCache(cacheKey, normalizedAudio);
      res.json({
        mimeType: normalizedAudio.mimeType,
        audioBase64: normalizedAudio.audioBase64,
      });
    } catch (err: unknown) {
      const mapped = mapGeminiError(
        err,
        'No se pudo generar el audio con Gemini TTS en este momento'
      );
      res.status(mapped.status).json({
        error:
          mapped.code === 'QUOTA_EXCEEDED'
            ? 'Se alcanzó el límite temporal de Gemini TTS. Puedes usar una voz del dispositivo o intentar más tarde.'
            : mapped.code === 'UNAVAILABLE'
            ? 'La clave de Gemini API no tiene permiso para narración o requiere revisión en Settings > Secrets.'
            : 'No se pudo generar el audio con Gemini TTS en este momento.',
        code: mapped.code === 'GEMINI_ERROR' ? 'TTS_ERROR' : mapped.code,
      });
    }
  });

  app.get('/api/professor/status', (_req, res) => {
    const activeKey = getConfiguredApiKey();
    res.json({
      available: Boolean(activeKey && professorAi),
      model: GEMINI_PROFESSOR_MODEL,
    });
  });

  app.post('/api/professor/chat', professorLimiter, async (req, res) => {
    if (req.body?.lessonMode === 'evaluation') {
      res.status(403).json({
        error:
          'Evaluación formal en curso: el Profesor no brinda pistas ni asistencia durante el examen.',
        code: 'EVALUATION_LOCKED',
      });
      return;
    }

    if (!professorAi) {
      res.status(503).json({
        error:
          'El Profesor de Culina requiere configurar GEMINI_API_KEY para conversar con IA en vivo.',
        code: 'MISSING_KEY',
      });
      return;
    }

    const mode =
      req.body?.mode === 'lesson'
        ? 'lesson'
        : req.body?.mode === 'guide'
        ? 'guide'
        : 'free';
    const inquiryStyle =
      typeof req.body?.inquiryStyle === 'string' ? req.body.inquiryStyle : undefined;
    const rawMessage =
      typeof req.body?.message === 'string' ? req.body.message.trim() : '';

    if (!rawMessage || rawMessage.length > 1800) {
      res.status(400).json({
        error: 'Escribí una consulta válida para el Profesor (máximo 1800 caracteres).',
      });
      return;
    }

    const rawCtx = req.body?.context;
    const ctx =
      rawCtx && typeof rawCtx === 'object' && !Array.isArray(rawCtx)
        ? (rawCtx as Record<string, unknown>)
        : {};

    const recentHistory = Array.isArray(req.body?.history)
      ? (req.body.history as unknown[])
          .filter(
            (item): item is { role: unknown; text: unknown } =>
              Boolean(item) && typeof item === 'object' && !Array.isArray(item)
          )
          .map((item) => ({
            role: item.role === 'user' ? ('user' as const) : ('professor' as const),
            text: safeContextText(item.text, 700),
          }))
          .filter((item) => item.text.length > 0)
          .slice(-8)
      : [];

    const styleGuidance: Record<string, string> = {
      more_depth:
        'El alumno pidió MÁS PROFUNDIDAD: desarrollá el mecanismo técnico completo y los matices críticos de temperatura/textura.',
      another_example:
        'El alumno pidió OTRO EJEMPLO: explicá el mismo principio aplicado a otra receta o ingrediente cotidiano.',
      different_explanation:
        'El alumno pidió UNA EXPLICACIÓN DIFERENTE: cambiá por completo el ángulo de explicación para destrabar la comprensión.',
      demonstration:
        'El alumno pidió UNA DEMOSTRACIÓN: narrá una demostración práctica paso a paso en mesada/hornalla indicando qué mirar, oír y oler.',
      scientific_explanation:
        'El alumno pidió UNA EXPLICACIÓN CIENTÍFICA: detallá la física, química o biología alimentaria exacta (proteínas, almidones, agua, grasa, calor).',
      analogy:
        'El alumno pidió UNA ANALOGÍA: usá una analogía clara y memorable conectada con la física o vida cotidiana.',
      extra_practice:
        'El alumno pidió PRÁCTICA ADICIONAL: proponé un mini-desafío práctico breve que pueda pensar o probar en cocina para comprobar que lo entendió.',
    };

    const userName = safeContextText(ctx.userName, 80);
    const currentLessonTitle = safeContextText(ctx.currentLessonTitle, 180);
    const currentRecipeTitle = safeContextText(ctx.currentRecipeTitle, 180);
    const currentExercisePrompt = safeContextText(ctx.currentExercisePrompt, 1000);
    const currentExerciseType = safeContextText(ctx.currentExerciseType, 80);
    const currentSectionLabel = safeContextText(ctx.currentSectionLabel, 140);
    const guideScreenContext = safeContextText(ctx.guideScreenContext, 1800);
    const activeThemeName = safeContextText(ctx.activeThemeName, 120);
    const adaptiveLevel = safeContextText(ctx.adaptiveLevel, 80);
    const preferredProfessorMode =
      ctx.preferredProfessorMode === 'docente' ? 'docente' : 'guia';
    const pedagogicalSummary = safeContextText(ctx.pedagogicalSummary, 1800);
    const activeBooksSummary = safeContextText(ctx.activeBooksSummary, 1200);
    const skillMapSummary = safeContextText(ctx.skillMapSummary, 1200);
    const styleText =
      inquiryStyle && Object.prototype.hasOwnProperty.call(styleGuidance, inquiryStyle)
        ? styleGuidance[inquiryStyle]
        : '';

    const modeDescription =
      mode === 'lesson'
        ? 'MODO DOCENTE · Asistencia durante lección práctica (no evaluación)'
        : mode === 'guide'
        ? `MODO GUÍA · Guía interactivo personal dentro de la aplicación Culina (${adaptiveLevel || 'adaptativo'}). Respondé únicamente usando funcionalidades reales implementadas en Culina (Inicio, Libros, Recetas, Exámenes de receta/libro, Gimnasio de 9 habilidades, Certificaciones oficiales, 6 Minijuegos, Cocina 3D con 7 estilos y 3 niveles, Tienda de aspectos/objetos 3D, Motor de Temas Visuales con tema inicial Cristo, Culicoins, Prestigio Académico, XP, Insignias, Comunidad y Perfil/Respaldo JSON). No inventes funciones ni ejecutes acciones automáticas sin confirmación del usuario.`
        : preferredProfessorMode === 'docente'
        ? 'MODO DOCENTE · Enseñanza gastronómica, ciencia culinaria, correcciones de técnica, cocciones y criterio culinario.'
        : 'Conversación libre culinaria';

    const promptSections = [
      `Modo: ${modeDescription}`,
      userName ? `Alumno: ${userName}` : '',
      activeThemeName ? `Tema visual activo en Culina: ${activeThemeName}` : '',
      currentSectionLabel ? `Sección visible actual: ${currentSectionLabel}` : '',
      guideScreenContext ? `Estado real de la aplicación:\n${guideScreenContext}` : '',
      currentLessonTitle ? `Lección actual: ${currentLessonTitle}` : '',
      currentRecipeTitle ? `Receta vinculada: ${currentRecipeTitle}` : '',
      currentExercisePrompt
        ? `Consigna actual (${currentExerciseType || 'ejercicio'}): ${currentExercisePrompt}`
        : '',
      pedagogicalSummary ? `Memoria pedagógica del alumno:\n${pedagogicalSummary}` : '',
      activeBooksSummary ? `Estado de libros:\n${activeBooksSummary}` : '',
      skillMapSummary ? `Mapa de habilidades (Gimnasio):\n${skillMapSummary}` : '',
      styleText ? `Enfoque solicitado: ${styleText}` : '',
      recentHistory.length > 0
        ? `Historial reciente:\n${recentHistory
            .map((m) => `${m.role === 'user' ? 'Alumno' : 'Profesor'}: ${m.text}`)
            .join('\n')}`
        : '',
      `Consulta actual del alumno: ${rawMessage}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      const response = await professorAi.models.generateContent({
        model: GEMINI_PROFESSOR_MODEL,
        contents: promptSections,
        config: {
          systemInstruction: PROFESSOR_SYSTEM_PROMPT,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'El Profesor no devolvió una respuesta válida. Intentá nuevamente.',
          code: 'EMPTY_RESPONSE',
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const mapped = mapGeminiError(err, 'No se pudo consultar al Profesor de Culina');
      res.status(mapped.status).json({ error: mapped.error, code: mapped.code });
    }
  });

  app.post('/api/professor/intervene', professorLimiter, async (req, res) => {
    if (req.body?.lessonMode === 'evaluation') {
      res.status(403).json({
        error: 'No se permiten intervenciones pedagógicas durante evaluaciones formales.',
        code: 'EVALUATION_LOCKED',
      });
      return;
    }

    if (!professorAi) {
      res.status(503).json({
        error: 'Se requiere GEMINI_API_KEY para las intervenciones dinámicas del Profesor.',
        code: 'MISSING_KEY',
      });
      return;
    }

    const rawTopic = typeof req.body?.topic === 'string' ? req.body.topic.trim() : '';
    const rawFailedPrompt =
      typeof req.body?.failedPrompt === 'string' ? req.body.failedPrompt.trim() : '';
    const hasExplanation = req.body?.explanation !== undefined;
    const rawExplanation =
      typeof req.body?.explanation === 'string' ? req.body.explanation.trim() : '';
    const hasPedagogicalSummary = req.body?.pedagogicalSummary !== undefined;
    const rawPedagogicalSummary =
      typeof req.body?.pedagogicalSummary === 'string'
        ? req.body.pedagogicalSummary.trim()
        : '';

    if (!rawTopic || !rawFailedPrompt) {
      res.status(400).json({ error: 'Faltan datos obligatorios de la brecha detectada.' });
      return;
    }

    if (
      rawTopic.length > 180 ||
      rawFailedPrompt.length > 1200 ||
      (hasExplanation && (typeof req.body?.explanation !== 'string' || rawExplanation.length > 1800)) ||
      (hasPedagogicalSummary &&
        (typeof req.body?.pedagogicalSummary !== 'string' || rawPedagogicalSummary.length > 4000))
    ) {
      res.status(400).json({
        error: 'Los datos de la intervención pedagógica superan la longitud máxima permitida.',
      });
      return;
    }

    const topic = safeContextText(rawTopic, 180);
    const failedPrompt = safeContextText(rawFailedPrompt, 1200);
    const explanation = safeContextText(rawExplanation, 1800);
    const pedagogicalSummary = safeContextText(rawPedagogicalSummary, 4000);

    try {
      const response = await professorAi.models.generateContent({
        model: GEMINI_PROFESSOR_MODEL,
        contents: `El alumno acaba de cometer errores consecutivos en una lección práctica y detectamos una brecha de base que conviene pausar 1 minuto para resolver antes de seguir.
Tema/Lección: ${topic}
Consigna donde falló: ${failedPrompt}
Base técnica correcta: ${explanation}
Memoria del alumno:\n${pedagogicalSummary}

Generá una intervención pedagógica breve, exigente pero paciente:
1) gapDiagnosis: diagnóstico directo de qué fundamento previo falta afirmar (1 oración).
2) explanation: explicación clara con ciencia real de por qué ocurre (2-3 oraciones).
3) miniDemonstration: mini demostración observable en cocina (qué ver/sentir en sartén, masa o termómetro).
4) checkQuestion: 1 pregunta breve de comprobación distinta a la consigna original para verificar que entendió el concepto antes de retomar la lección.
5) checkOptions: exactamente 3 opciones claras.
6) correctIndex: índice 0, 1 o 2 de la opción correcta.
7) checkFeedback: explicación corta para confirmar cuando responda.`,
        config: {
          systemInstruction: PROFESSOR_SYSTEM_PROMPT,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              topic: { type: Type.STRING },
              gapDiagnosis: { type: Type.STRING },
              explanation: { type: Type.STRING },
              miniDemonstration: { type: Type.STRING },
              checkQuestion: { type: Type.STRING },
              checkOptions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              correctIndex: { type: Type.INTEGER },
              checkFeedback: { type: Type.STRING },
            },
            required: [
              'topic',
              'gapDiagnosis',
              'explanation',
              'miniDemonstration',
              'checkQuestion',
              'checkOptions',
              'correctIndex',
              'checkFeedback',
            ],
          },
        },
      });

      const rawJson = response.text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Respuesta vacía al preparar intervención.' });
        return;
      }

      const parsed = JSON.parse(rawJson) as {
        topic?: unknown;
        gapDiagnosis?: unknown;
        explanation?: unknown;
        miniDemonstration?: unknown;
        checkQuestion?: unknown;
        checkOptions?: unknown;
        correctIndex?: unknown;
        checkFeedback?: unknown;
      };

      const hasValidStrings =
        typeof parsed?.topic === 'string' &&
        parsed.topic.trim().length > 0 &&
        typeof parsed.gapDiagnosis === 'string' &&
        parsed.gapDiagnosis.trim().length > 0 &&
        typeof parsed.explanation === 'string' &&
        parsed.explanation.trim().length > 0 &&
        typeof parsed.miniDemonstration === 'string' &&
        parsed.miniDemonstration.trim().length > 0 &&
        typeof parsed.checkQuestion === 'string' &&
        parsed.checkQuestion.trim().length > 0 &&
        typeof parsed.checkFeedback === 'string' &&
        parsed.checkFeedback.trim().length > 0;

      const hasValidOptions =
        Array.isArray(parsed?.checkOptions) &&
        parsed.checkOptions.length === 3 &&
        parsed.checkOptions.every(
          (opt): opt is string => typeof opt === 'string' && opt.trim().length > 0
        );

      const hasValidIndex =
        typeof parsed?.correctIndex === 'number' &&
        Number.isInteger(parsed.correctIndex) &&
        parsed.correctIndex >= 0 &&
        parsed.correctIndex <= 2;

      if (!hasValidStrings || !hasValidOptions || !hasValidIndex) {
        res.status(502).json({
          error:
            'El Profesor devolvió una verificación incompleta. Intentá solicitar la explicación nuevamente.',
          code: 'INVALID_INTERVENTION',
        });
        return;
      }

      res.json({
        intervention: {
          topic: (parsed.topic as string).trim(),
          gapDiagnosis: (parsed.gapDiagnosis as string).trim(),
          explanation: (parsed.explanation as string).trim(),
          miniDemonstration: (parsed.miniDemonstration as string).trim(),
          checkQuestion: (parsed.checkQuestion as string).trim(),
          checkOptions: (parsed.checkOptions as string[]).map((opt) => opt.trim()),
          correctIndex: parsed.correctIndex as number,
          checkFeedback: (parsed.checkFeedback as string).trim(),
        },
      });
    } catch (err: unknown) {
      const mapped = mapGeminiError(err, 'No se pudo generar la intervención pedagógica');
      res.status(mapped.status).json({ error: mapped.error, code: mapped.code });
    }
  });

  const VALID_GYM_DIFFICULTIES = new Set([
    'principiante',
    'basico',
    'intermedio',
    'avanzado',
  ]);

  app.post('/api/gym/generate-drill', professorLimiter, async (req, res) => {
    if (!professorAi) {
      res.status(503).json({
        error: 'Se requiere GEMINI_API_KEY para generar entrenamientos dinámicos en el Gimnasio.',
        code: 'MISSING_KEY',
      });
      return;
    }

    const rawSkillId = typeof req.body?.skillId === 'string' ? req.body.skillId.trim() : '';
    const rawSkillTitle =
      typeof req.body?.skillTitle === 'string' ? req.body.skillTitle.trim() : '';
    const hasScienceFocus = req.body?.scienceFocus !== undefined;
    const rawScienceFocus =
      typeof req.body?.scienceFocus === 'string' ? req.body.scienceFocus.trim() : '';
    const rawDifficulty =
      req.body?.difficulty === undefined
        ? 'intermedio'
        : typeof req.body.difficulty === 'string'
        ? req.body.difficulty.trim()
        : '';

    if (!rawSkillId || !rawSkillTitle) {
      res.status(400).json({ error: 'Falta especificar la categoría de habilidad.' });
      return;
    }

    if (
      rawSkillId.length > 100 ||
      rawSkillTitle.length > 160 ||
      (hasScienceFocus &&
        (typeof req.body?.scienceFocus !== 'string' || rawScienceFocus.length > 1200))
    ) {
      res.status(400).json({
        error: 'Los parámetros de entrenamiento superan la longitud máxima permitida.',
      });
      return;
    }

    if (!VALID_GYM_DIFFICULTIES.has(rawDifficulty)) {
      res.status(400).json({
        error:
          'Dificultad no válida. Valores permitidos: principiante, basico, intermedio o avanzado.',
      });
      return;
    }

    const skillId = safeContextText(rawSkillId, 100);
    const skillTitle = safeContextText(rawSkillTitle, 160);
    const scienceFocus = safeContextText(rawScienceFocus, 1200);
    const difficulty = rawDifficulty;

    try {
      const response = await professorAi.models.generateContent({
        model: GEMINI_PROFESSOR_MODEL,
        contents: `Diseñá UN ejercicio de entrenamiento práctico para el Gimnasio Culinario de Culina.
Categoría: ${skillTitle} (id: ${skillId})
Enfoque científico: ${scienceFocus}
Nivel adaptativo: ${difficulty}

Debe ser un experimento de cocina real ("experimentation") donde el alumno predice y comprende qué pasa al cambiar una variable física, química o técnica (priorizando precisión, jamás memorización de trivias).
Devolvé exactamente 3 opciones claras (una sola correcta con isCorrect: true, y las otras dos false), cada una con outcomeExplanation explicando exactamente por qué ocurre ese resultado en cocina.`,
        config: {
          systemInstruction: PROFESSOR_SYSTEM_PROMPT,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              subtitle: { type: Type.STRING },
              prompt: { type: Type.STRING },
              hypothesisPrompt: { type: Type.STRING },
              variableChange: { type: Type.STRING },
              scienceWhy: { type: Type.STRING },
              options: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    label: { type: Type.STRING },
                    isCorrect: { type: Type.BOOLEAN },
                    outcomeExplanation: { type: Type.STRING },
                  },
                  required: ['id', 'label', 'isCorrect', 'outcomeExplanation'],
                },
              },
            },
            required: [
              'title',
              'subtitle',
              'prompt',
              'hypothesisPrompt',
              'variableChange',
              'scienceWhy',
              'options',
            ],
          },
        },
      });

      const rawJson = response.text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'No se pudo generar el ejercicio de gimnasio.' });
        return;
      }

      const generated = JSON.parse(rawJson) as {
        title?: unknown;
        subtitle?: unknown;
        prompt?: unknown;
        hypothesisPrompt?: unknown;
        variableChange?: unknown;
        scienceWhy?: unknown;
        options?: unknown;
      };

      const hasValidBaseFields =
        typeof generated?.title === 'string' &&
        generated.title.trim().length > 0 &&
        typeof generated.subtitle === 'string' &&
        generated.subtitle.trim().length > 0 &&
        typeof generated.prompt === 'string' &&
        generated.prompt.trim().length > 0 &&
        typeof generated.hypothesisPrompt === 'string' &&
        generated.hypothesisPrompt.trim().length > 0 &&
        typeof generated.variableChange === 'string' &&
        generated.variableChange.trim().length > 0 &&
        typeof generated.scienceWhy === 'string' &&
        generated.scienceWhy.trim().length > 0;

      const rawOptions = Array.isArray(generated?.options) ? generated.options : [];
      const hasThreeValidOptions =
        rawOptions.length === 3 &&
        rawOptions.every(
          (opt): opt is { id?: unknown; label: string; isCorrect: boolean; outcomeExplanation: string } =>
            Boolean(opt) &&
            typeof opt === 'object' &&
            typeof (opt as { label?: unknown }).label === 'string' &&
            (opt as { label: string }).label.trim().length > 0 &&
            typeof (opt as { outcomeExplanation?: unknown }).outcomeExplanation === 'string' &&
            (opt as { outcomeExplanation: string }).outcomeExplanation.trim().length > 0 &&
            typeof (opt as { isCorrect?: unknown }).isCorrect === 'boolean'
        );

      const correctCount = hasThreeValidOptions
        ? rawOptions.filter((opt) => opt.isCorrect === true).length
        : 0;

      if (!hasValidBaseFields || !hasThreeValidOptions || correctCount !== 1) {
        res.status(502).json({
          error:
            'El ejercicio generado no cumplió los criterios técnicos de validación. Intentá nuevamente.',
          code: 'INVALID_DRILL',
        });
        return;
      }

      res.json({
        drill: {
          id: `gym-ai-${skillId}-${Date.now()}`,
          skillId,
          mechanic: 'experimentation',
          difficulty,
          title: (generated.title as string).trim(),
          subtitle: (generated.subtitle as string).trim(),
          prompt: (generated.prompt as string).trim(),
          hypothesisPrompt: (generated.hypothesisPrompt as string).trim(),
          variableChange: (generated.variableChange as string).trim(),
          scienceWhy: (generated.scienceWhy as string).trim(),
          relatedBookIds: [],
          isAiGenerated: true,
          options: rawOptions.map((opt, idx) => ({
            id:
              typeof opt.id === 'string' && opt.id.trim().length > 0
                ? opt.id.trim()
                : `opt-${idx + 1}`,
            label: opt.label.trim(),
            isCorrect: opt.isCorrect,
            outcomeExplanation: opt.outcomeExplanation.trim(),
          })),
        },
      });
    } catch (err: unknown) {
      const mapped = mapGeminiError(err, 'No se pudo generar una variante con IA');
      res.status(mapped.status).json({ error: mapped.error, code: mapped.code });
    }
  });

  app.get('/healthz', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      service: 'culina',
      timestamp: new Date().toISOString(),
    });
  });

  const isDevMode =
    process.env.NODE_ENV !== 'production' &&
    process.env.npm_lifecycle_event !== 'start';

  if (isDevMode) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      const html = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
      res.set('Cache-Control', 'no-cache').type('html').send(injectPublicConfig(html));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Culina server listening on http://localhost:${PORT}`);
  });
}

void createApp();
