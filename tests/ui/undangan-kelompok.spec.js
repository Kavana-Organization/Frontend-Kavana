const { test, expect } = require('@playwright/test');

test('A mengundang B dan B menerima tanpa memilih track', async ({ page, context, browser }) => {
  const a = { id: 'A', nama: 'Ayu Pengundang', npm: '10001' };
  const b = { id: 'B', nama: 'Bima Partner', npm: '10002' };
  const projectEnrollment = { id: 'enr-A', track: 'proyek1', enrollment_type: 'regular' };
  let invite = null;
  let proposalSubmitted = false;
  const mockApi = async (browserContext, actor) => {
    await browserContext.addInitScript((user) => {
      sessionStorage.setItem('authToken', `test-${user.id}`);
      sessionStorage.setItem('userId', user.id);
      sessionStorage.setItem('userRole', 'mahasiswa');
      sessionStorage.setItem('userRoles', '["mahasiswa"]');
      sessionStorage.setItem('userName', user.nama);
    }, actor);
    await browserContext.route('**/api/**', async (route) => {
      const req = route.request();
      if (!['fetch', 'xhr'].includes(req.resourceType()) && req.method() !== 'OPTIONS') {
        return route.continue();
      }
      const { pathname } = new URL(req.url());
      const method = req.method();
      const headers = {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
        'access-control-allow-methods': 'GET, POST, OPTIONS',
      };
      if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
      const accepted = invite?.status === 'accepted';
      const enrollments = actor.id === a.id || accepted ? [projectEnrollment] : [];
      const masuk = actor.id === b.id && invite ? [invite] : [];
      const keluar = actor.id === a.id && invite ? [invite] : [];
      let data = {};
      let status = 200;
      if (pathname.endsWith('/auth/me')) {
        data = { data: { ...actor, role: 'mahasiswa', roles: ['mahasiswa'] } };
      } else if (pathname.endsWith('/mahasiswa/profile') || pathname.endsWith('/auth/profile')) {
        data = { ...actor, track: enrollments[0]?.track || null, enrollments };
      } else if (pathname.endsWith('/periode-aktif')) {
        data = { active: true, active_enrollments: enrollments, eligibilities: [] };
      } else if (pathname.endsWith('/kelompok/undangan')) {
        data = { masuk, keluar };
      } else if (pathname.endsWith('/kelompok/undang') && method === 'POST') {
        expect(req.postDataJSON()).toEqual({ npm: b.npm, enrollment_id: projectEnrollment.id });
        invite = {
          id: 'invite-1', kelompok_track: 'proyek1', periode_nama: 'Periode Uji',
          pengundang_nama: a.nama, pengundang_npm: a.npm, diundang_nama: b.nama,
          status: 'pending', kedaluwarsa_pada: '2027-01-01T07:00:00.000Z',
        };
        status = 201;
        data = { id: invite.id, diundang: b };
      } else if (pathname.endsWith('/undangan/invite-1/terima') && method === 'POST') {
        expect(actor.id).toBe(b.id);
        invite = { ...invite, status: 'accepted' };
        data = { kelompok_id: 'kel-1', enrollment_id: projectEnrollment.id };
      } else if (pathname.endsWith('/kelompok')) {
        data = {
          undangan_masuk: masuk, undangan_keluar: keluar,
          ...(accepted ? {
            kelompok: { id: 'kel-1', nama: 'Kelompok PROYEK1 - Ayu & Bima', track: 'proyek1' },
            anggota: [a, b], bisa_keluar: !proposalSubmitted,
            blokir_keluar: proposalSubmitted
              ? [{ kode: 'PROPOSAL_DIAJUKAN', alasan: 'Proposal kelompok masih diajukan.' }]
              : [],
          } : { data: null }),
        };
      } else if (pathname.endsWith('/kelompok/available')) {
        data = [];
      }
      await route.fulfill({ status, headers, json: data });
    });
  };

  await mockApi(context, a);
  await page.goto('/dashboard/mahasiswa/kelompok');
  await page.getByLabel('NPM partner').fill(b.npm);
  await page.getByRole('button', { name: 'Kirim undangan' }).click();
  await expect(page.getByText('Menunggu', { exact: true })).toBeVisible();
  await expect(page.getByText('Belum tergabung dalam kelompok', { exact: true })).toBeVisible();
  await page.goto('/dashboard/mahasiswa/track');
  await expect(page.getByText(`Undangan terkirim ke ${b.nama}`, { exact: true })).toBeVisible();

  const { baseURL, viewport, isMobile, hasTouch, deviceScaleFactor } = test.info().project.use;
  const secondContext = await browser.newContext({ baseURL, viewport, isMobile, hasTouch, deviceScaleFactor });
  try {
    await mockApi(secondContext, b);
    const receiver = await secondContext.newPage();
    await receiver.goto('/dashboard/mahasiswa/kelompok');
    await expect(receiver.getByText('Track Belum Dipilih', { exact: true })).toBeVisible();
    await receiver.getByRole('button', { name: 'Terima', exact: true }).click();
    const dialog = receiver.getByRole('dialog', { name: 'Terima undangan?' });
    await expect(dialog.getByText(/Periode Uji/)).toBeVisible();
    await dialog.getByRole('button', { name: 'Terima', exact: true }).click();
    await expect(receiver.getByRole('heading', { name: 'Kelompok PROYEK1 - Ayu & Bima' })).toBeVisible();

    await page.goto('/dashboard/mahasiswa/kelompok');
    await expect(page.getByText('Diterima', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Kelompok PROYEK1 - Ayu & Bima' })).toBeVisible();

    proposalSubmitted = true;
    await receiver.reload();
    await expect(receiver.getByText('Proposal kelompok masih diajukan.')).toBeVisible();
    await expect(receiver.getByRole('button', { name: 'Keluar dari kelompok' })).toHaveCount(0);
  } finally {
    await secondContext.close();
  }
});
