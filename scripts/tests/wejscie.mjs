// Since 1.148 there are no code links: the device remembers the character and the menu offers „▶ <name>”.
export async function zapamietaj(context, name = 'Jam', code = 'ANGELIKA') {
  await context.addInitScript(([n, c]) => { for (const k of ['exp-postac', 'exp-postac-test']) localStorage.setItem(k, JSON.stringify({ name: n, code: c })); }, [name, code]);
}
export async function wejdz(page, name = 'Jam') {
  // Phones first see the install window.
  await page.waitForTimeout(1500);
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach((d) => d.close()));
  await page.getByRole('button', { name: `▶ ${name}` }).click({ timeout: 60000 });
}
