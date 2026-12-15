import { test, expect } from '@playwright/test';

const pageUrl = '/dashboard/support/tickets';
const apiUrl = '/api/support/tickets';
const ticketId = 'TKT-2026-0001';

async function setup(page, role, initialTicket) {
  let ticket = initialTicket;
  await page.addInitScript((activeRole) => {
    sessionStorage.setItem('authToken', `mock-${activeRole}`);
    sessionStorage.setItem('userRole', activeRole);
    sessionStorage.setItem('userRoles', JSON.stringify([activeRole]));
    sessionStorage.setItem('userId', '1');
    sessionStorage.setItem('userName', 'Pengguna Uji');
  }, role);

  await page.route('**/api/**', async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const { pathname } = url;
    if (pathname.endsWith('/profile')) {
      return route.fulfill({ json: { id: '1', nama: 'Pengguna Uji', role, roles: [role] } });
    }
    if (pathname === apiUrl && req.method() === 'GET') {
      return route.fulfill({ json: { tickets: ticket ? [ticket] : [], hasMore: false } });
    }
    if (pathname === apiUrl && req.method() === 'POST') {
      const data = req.postDataJSON();
      expect(data).toEqual({ judul: 'Kendala proposal', isi: 'Tombol pengajuan hilang.' });
      ticket = { ...buildTicket(), ...data };
      return route.fulfill({ status: 201, json: { id: ticketId } });
    }
    if (pathname === `${apiUrl}/${ticketId}`) {
      return route.fulfill({ json: ticket });
    }
    if (pathname === `${apiUrl}/${ticketId}/actions`) {
      const { action, isi, tujuan_peran } = req.postDataJSON();
      const status = { ambil: 'ditangani', teruskan: 'diteruskan', selesai: 'selesai' }[action] || ticket.status;
      ticket = {
        ...ticket,
        status,
        bisa_menangani: true,
        tujuan_peran: tujuan_peran || ticket.tujuan_peran,
        activities: [...ticket.activities, {
          id_aktivitas_tiket_bantuan: action,
          jenis: action,
          peran_pelaku: role,
          isi,
          dibuat_pada: ticket.dibuat_pada,
        }],
      };
      return route.fulfill({ json: { id: ticketId, status } });
    }
    return route.fulfill({ json: pathname.endsWith('/stats') ? {} : [] });
  });
}

function buildTicket() {
  return {
    id_tiket_bantuan: ticketId,
    judul: 'Kendala proposal',
    isi: 'Tombol pengajuan hilang.',
    status: 'baru',
    activities: [],
    dibuat_pada: '2026-12-16T00:00:00.000Z',
  };
}

test('mahasiswa submits a ticket from Pusat Bantuan and sees the detail', async ({ page }) => {
  await setup(page, 'mahasiswa');
  await page.goto('/dashboard/support');
  await page.getByRole('link', { name: 'Laporan Bantuan Saya' }).click();
  await page.getByRole('button', { name: 'Buat laporan' }).click();
  await page.getByLabel('Judul').fill('Kendala proposal');
  await page.getByLabel('Isi laporan').fill('Tombol pengajuan hilang.');
  await page.getByRole('button', { name: 'Kirim laporan' }).click();

  await expect(page).toHaveURL(new RegExp(`tiket=${ticketId}`));
  const detail = page.getByRole('region', { name: 'Detail laporan' });
  await expect(detail.getByText('Tombol pengajuan hilang.')).toBeVisible();
  await expect(detail.getByRole('button', { name: 'Ambil laporan' })).toHaveCount(0);
});

for (const [role, label] of [['admin', 'Staf prodi'], ['developer', 'Tim teknis']]) {
  test(`${role} claims, replies, forwards and closes from Antrean Bantuan`, async ({ page }) => {
    await setup(page, role, buildTicket());
    await page.goto(pageUrl);
    await page.getByRole('link', { name: /Kendala proposal/ }).click();
    const detail = page.getByRole('region', { name: 'Detail laporan' });
    await detail.getByRole('button', { name: 'Ambil laporan' }).click();
    await expect(detail.getByText(`Laporan diambil · ${label}`)).toBeVisible();

    await detail.getByRole('button', { name: 'Balas mahasiswa' }).click();
    await detail.getByLabel('Balasan untuk mahasiswa').fill('Sedang diperiksa.');
    await detail.getByRole('button', { name: 'Kirim', exact: true }).click();
    await expect(detail.getByText('Sedang diperiksa.')).toBeVisible();

    await detail.getByRole('button', { name: 'Teruskan', exact: true }).click();
    await detail.getByLabel('Teruskan kepada').selectOption('kaprodi');
    await detail.getByLabel('Catatan internal').fill('Periksa periode.');
    await detail.getByRole('button', { name: 'Kirim', exact: true }).click();
    await expect(detail.getByText('Diteruskan ke Kepala Prodi')).toBeVisible();

    await detail.getByRole('button', { name: 'Tandai selesai' }).click();
    await detail.getByRole('button', { name: 'Konfirmasi selesai' }).click();
    await expect(detail.getByText(`Laporan ditandai selesai · ${label}`)).toBeVisible();
    await expect(detail.getByRole('button', { name: 'Balas mahasiswa' })).toHaveCount(0);
  });
}
