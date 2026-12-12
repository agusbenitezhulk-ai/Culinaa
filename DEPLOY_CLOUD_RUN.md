# Preparación de despliegue en Google Cloud Run y Secret Manager

Este documento describe los pasos necesarios para preparar **Culina** en **Google Cloud Run** utilizando **Secret Manager** para proteger `GEMINI_API_KEY`.

> **Nota:** Esta guía es exclusivamente de preparación. No ejecuta despliegues ni habilita acceso público de forma automática.

---

## 1. Requisitos previos

- Contar con una cuenta y un proyecto de Google Cloud con facturación configurada.
- Tener instalado y autenticado el CLI `gcloud` en tu entorno local o CI/CD.
- Verificar que `Dockerfile` y `.dockerignore` estén en la raíz del proyecto.
- Verificar localmente antes de empaquetar:
  - `npm run lint`
  - `npm run build`
  - Respuesta `200 OK` en `GET /healthz`.

---

## 2. Habilitar APIs necesarias en Google Cloud

```bash
gcloud config set project TU_PROJECT_ID

gcloud services enable \
  run.googleapis.com \
  cloudbuild.googleapis.com \
  artifactregistry.googleapis.com \
  secretmanager.googleapis.com
```

---

## 3. Guardar `GEMINI_API_KEY` en Secret Manager

Nunca incluyas `.env` ni claves dentro de la imagen Docker. Guardá la clave directamente en Secret Manager:

```bash
printf '%s' 'TU_GEMINI_API_KEY_REAL' | gcloud secrets create gemini-api-key \
  --replication-policy="automatic" \
  --data-file=-
```

Si el secreto ya existe y querés agregar una nueva versión:

```bash
printf '%s' 'TU_GEMINI_API_KEY_REAL' | gcloud secrets versions add gemini-api-key \
  --data-file=-
```

### Otorgar permisos de lectura a la cuenta de servicio de Cloud Run

Identificá el número de proyecto y asigná el rol mínimo necesario (`roles/secretmanager.secretAccessor`):

```bash
PROJECT_NUMBER=$(gcloud projects describe TU_PROJECT_ID --format='value(projectNumber)')

gcloud secrets add-iam-policy-binding gemini-api-key \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

*(Recomendación de seguridad adicional: para entornos productivos, conviene crear una cuenta de servicio dedicada para Culina en lugar de usar la cuenta Compute por defecto.)*

---

## 4. Construir la imagen y desplegar en Cloud Run (privado inicialmente)

### Opción recomendada: desplegar manteniendo acceso privado hasta validar

```bash
gcloud run deploy culina \
  --source . \
  --region southamerica-east1 \
  --platform managed \
  --port 8080 \
  --set-env-vars "NODE_ENV=production" \
  --set-secrets "GEMINI_API_KEY=gemini-api-key:latest" \
  --no-allow-unauthenticated
```

- Cloud Run inyectará automáticamente `PORT=8080`.
- El servidor `server.ts` detecta `NODE_ENV=production`, sirve los archivos estáticos de `dist/` y expone `GET /healthz` para monitoreo.
- `--no-allow-unauthenticated` evita exposición pública prematura mientras probás el servicio mediante proxy autenticado (`gcloud run services proxy culina --region southamerica-east1`).

---

## 5. Verificación posterior al despliegue (cuando decidas desplegar)

1. Abrir un túnel privado con `gcloud run services proxy culina --region southamerica-east1`.
2. Verificar `GET http://localhost:8080/healthz` -> debe responder HTTP `200` con `{ "status": "ok", "service": "culina" }`.
3. Verificar `GET /api/tts/status` y `GET /api/professor/status` -> ambos deben confirmar disponibilidad sin exponer claves.
4. Configurar sondas de estado (*startup/liveness probe*) apuntando a `/healthz` en la consola de Cloud Run si se requiere monitoreo continuo.
