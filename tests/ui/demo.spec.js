const { test, expect } = require('@playwright/test');

test('Demo switches between five roles in one visitor workspace', async ({ page }) => {
  test.skip(process.env.NEXT_PUBLIC_DEMO_MODE !== 'true', 'Requires the local Demo frontend and API.');
  test.setTimeout(90_000);
  const roles = [
    ['Mahasiswa', 'mahasiswa'],
    ['Dosen Pembimbing', 'dosen'],
    ['Koordinator', 'koordinator'],
    ['Dosen Penguji', 'penguji'],
    ['Kaprodi', 'kaprodi'],
  ];
  await page.goto('/');
  for (const [label, role] of roles) {
    await expect(page.getByRole('heading', { name: 'Jelajahi Kavana' })).toBeVisible();
    await expect(page.getByText('Mode Demo — Seluruh data merupakan simulasi.')).toBeVisible();
    const overflow = await page.locator('body').evaluate((body) => body.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    await page.getByText(label, { exact: true }).click();
    await expect(page.getByRole('radio', { name: new RegExp(`^${label}`) })).toBeChecked();
    await Promise.all([
      page.waitForURL(new RegExp(`/dashboard/${role}$`)),
      page.getByRole('button', { name: 'Masuk ke dashboard' }).click(),
    ]);
    await expect(page.getByText('Mode Demo — Seluruh data merupakan simulasi.')).toBeVisible();
    await page.getByRole('link', { name: 'Ganti peran' }).click();
  }
  await page.getByRole('button', { name: 'Akhiri sesi' }).click();
  await expect(page.getByRole('button', { name: 'Akhiri sesi' })).toHaveCount(0);
});
