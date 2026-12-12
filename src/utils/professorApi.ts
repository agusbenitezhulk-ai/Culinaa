import { AnyGymDrill, GymDifficulty } from '../types/gym';
import {
  CulinarySkillId,
  ProfessorChatRequestContext,
  ProfessorInquiryStyle,
  ProfessorIntervention,
} from '../types/professor';

export async function fetchProfessorStatus(): Promise<{ available: boolean; model?: string }> {
  try {
    const res = await fetch('/api/professor/status');
    if (!res.ok) return { available: false };
    return (await res.json()) as { available: boolean; model?: string };
  } catch {
    return { available: false };
  }
}

export async function askProfessorChat(params: {
  mode: 'free' | 'lesson' | 'guide';
  lessonMode?: 'lesson' | 'evaluation';
  inquiryStyle?: ProfessorInquiryStyle;
  message: string;
  context: ProfessorChatRequestContext;
  history?: { role: 'user' | 'professor'; text: string }[];
}): Promise<string> {
  const res = await fetch('/api/professor/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await res.json()) as { reply?: string; error?: string };
  if (!res.ok || !data.reply) {
    throw new Error(data.error || 'No se pudo obtener respuesta del Profesor de Culina.');
  }
  return data.reply;
}

export async function requestProfessorIntervention(params: {
  lessonMode: 'lesson' | 'evaluation';
  topic: string;
  failedPrompt: string;
  explanation: string;
  pedagogicalSummary: string;
}): Promise<ProfessorIntervention> {
  const res = await fetch('/api/professor/intervene', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await res.json()) as {
    intervention?: ProfessorIntervention;
    error?: string;
  };
  if (!res.ok || !data.intervention) {
    throw new Error(
      data.error || 'No se pudo preparar la intervención pedagógica del Profesor.'
    );
  }
  return data.intervention;
}

export async function generateAiGymDrill(params: {
  skillId: CulinarySkillId;
  skillTitle: string;
  scienceFocus: string;
  difficulty: GymDifficulty;
}): Promise<AnyGymDrill> {
  const res = await fetch('/api/gym/generate-drill', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });

  const data = (await res.json()) as { drill?: AnyGymDrill; error?: string };
  if (!res.ok || !data.drill) {
    throw new Error(
      data.error || 'No se pudo generar un nuevo entrenamiento en el Gimnasio.'
    );
  }
  return data.drill;
}
