import { test, expect } from '@playwright/test';

test('humo: la página de inicio responde, carga el título y muestra el formulario de login', async ({
  page,
}) => {
  const respuesta = await page.goto('/index.html');
  expect(respuesta?.ok()).toBe(true);

  await expect(page).toHaveTitle(/SportLog · Iniciar sesión/);
  await expect(page.getByRole('heading', { name: 'Bienvenido de nuevo' })).toBeVisible();
  await expect(page.getByLabel('Usuario o Correo')).toBeVisible();
  await expect(page.getByLabel('Contraseña')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Entrar al panel deportivo' })).toBeVisible();
});
