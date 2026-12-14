/** Los seis escenarios en un navegador, contra un Supabase local real. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const { APP_URL, API_URL, ANON_KEY, MAIL_URL } = process.env;
const run = Date.now();
const emailA = `a-${run}@culina.test`;
const emailB = `b-${run}@culina.test`;
let password = 'secreto-123';

const browser = await chromium.launch();
const errors = [];
let current;

async function device() {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(20_000);
  page.on('pageerror', (e) => errors.push(e.message));
  current = page;
  await page.goto(APP_URL);
  return { context, page };
}

const button = (page, name) => page.getByRole('button', { name, exact: true }).first();
const account = (page) => page.getByRole('region', { name: 'Cuenta' });

async function enter(page) {
  const welcome = button(page, 'Comenzar');
  await welcome.or(page.getByLabel('Correo electrónico')).first().waitFor();
  if (await welcome.isVisible()) await welcome.click();
}

async function setupProfileIfAsked(page) {
  const setup = button(page, 'Guardar perfil y entrar');
  await setup.or(button(page, 'Perfil')).first().waitFor();
  if (await setup.isVisible()) await setup.click();
}

async function openProfile(page) {
  await setupProfileIfAsked(page);
  await button(page, 'Perfil').click();
  await account(page).waitFor();
}

async function rename(page, name) {
  await openProfile(page);
  await button(page, 'Editar nombre').click();
  await page.locator('form input[type="text"]').first().fill(name);
  await button(page, 'Guardar').click();
}

const chefName = (page, owner) =>
  page.evaluate((id) => {
    const key = `${id ? `u:${id}:` : ''}culina_user_progress_v1`;
    return JSON.parse(localStorage.getItem(key) || 'null')?.userName ?? null;
  }, owner);

async function signIn(page, email) {
  await enter(page);
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await button(page, 'Iniciar sesión').click();
}

async function signUp(page, email, chef) {
  await button(page, 'Crear una cuenta').click();
  await page.getByLabel('Nombre de chef').fill(chef);
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña').fill(password);
  await button(page, 'Crear cuenta').click();
}

const saved = (page) => account(page).getByText('Todo guardado en tu cuenta.').waitFor();

async function api(path, { token, method = 'GET', body } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      apikey: ANON_KEY,
      Authorization: `Bearer ${token || ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json().catch(() => null) };
}

async function session(email) {
  const { body } = await api('/auth/v1/token?grant_type=password', {
    method: 'POST',
    body: { email, password },
  });
  assert.ok(body.access_token, `no se pudo autenticar ${email}`);
  return { token: body.access_token, id: body.user.id };
}

const cloudName = async (s) =>
  (await api(`/rest/v1/user_data?key=eq.progress&select=data`, { token: s.token })).body[0]?.data.userName;

async function scenario(name, fn) {
  try {
    await fn();
    console.log(`OK  ${name}`);
  } catch (error) {
    console.log(`::error::${name}: ${error.message.split('\n').slice(0, 6).join(' | ')}`);
    console.log(error.stack);
    const text = await current?.locator('body').innerText().catch(() => '');
    console.log('PANTALLA:', text?.slice(0, 1500));
    console.log('ERRORES DE PÁGINA:', errors);
    await browser.close();
    process.exit(1);
  }
}

const main = await device();
let a;

await scenario('1. Invitado: guardar, cerrar y volver a abrir', async () => {
  await enter(main.page);
  await button(main.page, 'Continuar como invitado').click();
  await rename(main.page, 'Invitada Ana');
  await main.page.close();
  main.page = await main.context.newPage();
  main.page.setDefaultTimeout(20_000);
  current = main.page;
  await main.page.goto(APP_URL);
  await openProfile(main.page);
  await account(main.page).getByText('Estás usando Culina como invitado').waitFor();
  assert.equal(await chefName(main.page), 'Invitada Ana');
});

await scenario('2. Registro desde invitado: migra el progreso', async () => {
  await button(main.page, 'Guardar mi progreso en una cuenta').click();
  await signUp(main.page, emailA, 'Cuenta A');
  await button(main.page, 'Sí, combinar ambos progresos').click();
  await openProfile(main.page);
  await saved(main.page);
  a = await session(emailA);
  assert.equal(await cloudName(a), 'Invitada Ana');
  assert.equal(await chefName(main.page, a.id), 'Invitada Ana');
  assert.equal(await chefName(main.page), null);
  const profile = await api('/rest/v1/profiles?select=display_name', { token: a.token });
  assert.equal(profile.body[0].display_name, 'Cuenta A');
});

await scenario('2b. Invitado se combina con una cuenta que ya tiene progreso en la nube', async () => {
  const emailC = `c-${run}@culina.test`;

  // Crear una cuenta independiente y guardar progreso remoto antes de iniciar
  // sesión desde el dispositivo que conserva el progreso invitado.
  const existing = await device();
  await enter(existing.page);
  await signUp(existing.page, emailC, 'Cuenta existente');
  await openProfile(existing.page);
  await rename(existing.page, 'Cuenta existente');
  await saved(existing.page);
  const c = await session(emailC);
  assert.equal(await cloudName(c), 'Cuenta existente');

  // En otro dispositivo, generar progreso como invitado.
  const guestDevice = await device();
  await enter(guestDevice.page);
  await button(guestDevice.page, 'Continuar como invitado').click();
  await rename(guestDevice.page, 'Invitada Bea');

  // Autenticar la cuenta que ya tiene progreso remoto y aceptar la combinación.
  await button(guestDevice.page, 'Guardar mi progreso en una cuenta').click();
  await signIn(guestDevice.page, emailC);
  await button(guestDevice.page, 'Sí, combinar ambos progresos').waitFor();
  await button(guestDevice.page, 'Sí, combinar ambos progresos').click();
  await openProfile(guestDevice.page);
  await saved(guestDevice.page);

  // El progreso de invitado prevalece en el campo editado en ambos lados,
  // mientras la identidad/perfil de la cuenta existente sigue intacta.
  assert.equal(await chefName(guestDevice.page, c.id), 'Invitada Bea');
  assert.equal(await cloudName(c), 'Invitada Bea');
  const profile = await api(`/rest/v1/profiles?id=eq.${c.id}&select=display_name`, { token: c.token });
  assert.equal(profile.body[0].display_name, 'Cuenta existente');

  await existing.context.close();
  await guestDevice.context.close();
  current = main.page;
});

await scenario('3. Cerrar sesión y volver a entrar (y abrir en otro dispositivo)', async () => {
  await button(main.page, 'Cerrar sesión').click();
  await main.page.getByLabel('Correo electrónico').waitFor();
  assert.equal(await chefName(main.page, a.id), null, 'quedó la copia local de A');
  await signIn(main.page, emailA);
  await openProfile(main.page);
  assert.equal(await chefName(main.page, a.id), 'Invitada Ana');

  const other = await device();
  await signIn(other.page, emailA);
  await openProfile(other.page);
  assert.equal(await chefName(other.page, a.id), 'Invitada Ana');
  await other.context.close();
  current = main.page;
});

await scenario('4. Dos cuentas: datos aislados en pantalla y en la base (RLS)', async () => {
  await button(main.page, 'Cerrar sesión').click();
  await signUp(main.page, emailB, 'Cuenta B');
  await openProfile(main.page);
  await saved(main.page);
  const b = await session(emailB);
  assert.equal(await chefName(main.page, b.id), 'Cuenta B');
  assert.ok(!(await main.page.locator('body').innerText()).includes('Invitada Ana'));

  const read = await api(`/rest/v1/user_data?user_id=eq.${a.id}`, { token: b.token });
  assert.deepEqual(read.body, []);
  const profiles = await api(`/rest/v1/profiles?id=eq.${a.id}`, { token: b.token });
  assert.deepEqual(profiles.body, []);
  const insert = await api('/rest/v1/user_data', {
    method: 'POST',
    token: b.token,
    body: { user_id: a.id, key: 'theme', data: {}, schema_version: 1 },
  });
  assert.equal(insert.status, 403);
  const update = await api(`/rest/v1/user_data?user_id=eq.${a.id}&key=eq.progress`, {
    method: 'PATCH',
    token: b.token,
    body: { data: { userName: 'intruso' } },
  });
  assert.deepEqual(update.body, []);
  const anonymous = await api('/rest/v1/user_data');
  assert.ok([401, 403].includes(anonymous.status));
  assert.equal(await cloudName(a), 'Invitada Ana');
  await button(main.page, 'Cerrar sesión').click();
});

await scenario('5. Sin conexión: conserva y sincroniza después', async () => {
  await signIn(main.page, emailA);
  await openProfile(main.page);
  await saved(main.page);

  // Sin internet con la app abierta.
  await main.context.setOffline(true);
  await rename(main.page, 'Sin Señal');
  assert.equal(await chefName(main.page, a.id), 'Sin Señal');
  assert.equal(await cloudName(a), 'Invitada Ana');
  await main.context.setOffline(false);
  await saved(main.page);
  assert.equal(await cloudName(a), 'Sin Señal');

  // Supabase inaccesible: la app reabre con la copia local y conserva cambios.
  await main.context.route(`${API_URL}/**`, (route) => route.abort());
  await main.page.reload();
  await rename(main.page, 'Reabierta');
  await main.page.reload();
  await openProfile(main.page);
  assert.equal(await chefName(main.page, a.id), 'Reabierta');
  await main.context.unroute(`${API_URL}/**`);
  await main.page.reload();
  await openProfile(main.page);
  await saved(main.page);
  assert.equal(await cloudName(a), 'Reabierta');
});

await scenario('5b. Dos dispositivos: el atrasado no pisa al otro', async () => {
  const other = await device();
  await signIn(other.page, emailA);
  await rename(other.page, 'Desde Otro');
  await saved(other.page);
  current = main.page;
  await rename(main.page, 'Atrasado');
  await button(main.page, 'Actualizar').waitFor();
  assert.equal(await cloudName(a), 'Desde Otro');
  await button(main.page, 'Actualizar').click();
  await openProfile(main.page);
  await saved(main.page);
  // Ambos cambiaron el mismo campo: gana el cambio pendiente de este equipo.
  assert.equal(await cloudName(a), 'Atrasado');
  await other.context.close();
});

await scenario('6. Recuperación de contraseña', async () => {
  await button(main.page, 'Cerrar sesión').click();
  await button(main.page, 'Olvidé mi contraseña').click();
  await main.page.getByLabel('Correo electrónico').fill(emailA);
  await button(main.page, 'Enviar instrucciones').click();
  await main.page.getByText('recibirás instrucciones').waitFor();

  let link;
  for (let i = 0; i < 30 && !link; i++) {
    const list = await (await fetch(`${MAIL_URL}/api/v1/messages`)).json();
    const mail = list.messages?.find((m) => m.To.some((to) => to.Address === emailA));
    if (mail) {
      const full = await (await fetch(`${MAIL_URL}/api/v1/message/${mail.ID}`)).json();
      link = full.Text.match(/https?:\/\/\S*verify\?\S*?(?=[\s)]|$)/)?.[0];
    } else await new Promise((r) => setTimeout(r, 1000));
  }
  assert.ok(link, 'no llegó el correo de recuperación');

  const fresh = await device();
  await fresh.page.goto(link);
  password = 'nueva-clave-456';
  await fresh.page.getByLabel('Nueva contraseña').fill(password);
  await button(fresh.page, 'Guardar contraseña').click();
  await openProfile(fresh.page);
  assert.equal(await chefName(fresh.page, a.id), 'Atrasado');
  await session(emailA);
});

assert.deepEqual(errors, [], 'hubo errores de JavaScript en la página');
await browser.close();
