const { test, expect } = require('@playwright/test');

const LONG_PROPOSAL_TITLE =
  'Pengembangan Sistem Informasi Manajemen Akademik dan Bimbingan Proyek Berbasis Cloud Native Terintegrasi Lintas Peran';
const ACADEMIC_DOSEN_NAME = 'Roni Andarsyah, M.Kom.';
const LONG_STUDENT_NAME = 'Muhammad Fathurrahman Al-Farizi, S.Tr.Kom.';
const LONG_DRIVE_URL =
  'https://drive.google.com/drive/folders/1aBcDeFgHiJkLmNoPqRsTuVwXyZ0123456789abcdefghijklmnopqrstuvwxyz?usp=sharing';

const mockStats = {
  total_mahasiswa: 2,
  bimbingan_pending: 2,
  laporan_pending: 1,
  luaran_pending: 0,
  antrean: [
    { id: 301, jenis: 'laporan', waktu: '2026-02-25', mahasiswa_nama: 'Aulia Putri Maharani' },
    { id: 202, jenis: 'bimbingan', waktu: '2026-03-01', mahasiswa_nama: 'Aulia Putri Maharani' },
    { id: 201, jenis: 'bimbingan', waktu: '2026-03-10', mahasiswa_nama: LONG_STUDENT_NAME },
  ],
};

const mockMahasiswa = [
  {
    id: 101,
    nama: LONG_STUDENT_NAME,
    npm: '1214088',
    track: 'proyek-2',
    status: 'active',
    bimbingan_count: 6,
  },
  {
    id: 102,
    nama: 'Aulia Putri Maharani, S.Kom.',
    npm: '1214089',
    track: 'internship-1',
    status: 'active',
    bimbingan_count: 8,
  },
];

const mockBimbingan = [
  {
    id: 201,
    mahasiswa_nama: LONG_STUDENT_NAME,
    npm: '1214088',
    track: 'proyek-2',
    kelompok_id: 'KLP201',
    kelompok_nama: 'Kelompok Bimbingan',
    jadwal_id: 'JDW201',
    minggu_ke: 5,
    tanggal: '2026-03-10',
    created_at: '2026-03-10T09:00:00.000Z',
    topik: 'Implementasi modul persetujuan dan drawer detail responsif pada viewport 320px',
    catatan: 'Sudah menyelesaikan perancangan tabel dan drawer detail.',
    status: 'pending',
  },
  {
    id: 202,
    mahasiswa_nama: 'Aulia Putri Maharani',
    npm: '1214089',
    track: 'internship-1',
    kelompok_id: null,
    minggu_ke: 4,
    tanggal: '2026-03-01',
    created_at: '2026-03-01T08:00:00.000Z',
    topik: 'Validasi alur pengumpulan logbook mingguan paling awal',
    catatan: 'Catatan sesi paling awal untuk uji urutan antrean.',
    status: 'waiting',
  },
  {
    id: 203,
    mahasiswa_nama: 'Rizky Ramadhan',
    npm: '1214090',
    track: 'internship-1',
    kelompok_id: null,
    minggu_ke: 3,
    tanggal: '2026-02-20',
    created_at: '2026-02-20T08:00:00.000Z',
    topik: 'Sesi bimbingan yang sudah disetujui dengan tanda tangan QR',
    catatan: 'Disetujui oleh pembimbing.',
    status: 'approved',
  },
];

// API menyimpan salinan sesi untuk tiap anggota, tetapi UI mereview satu kelompok.
mockBimbingan.push({ ...mockBimbingan[0], id: 204, mahasiswa_nama: 'Anggota Kedua', npm: '1214091' });

const mockLaporan = [
  {
    id: 301,
    mahasiswa_id: 101,
    mahasiswa_nama: LONG_STUDENT_NAME,
    mahasiswa_npm: '1214088',
    track: 'proyek-2',
    kelompok_nama: 'Kelompok Proyek Cloud Native ULBI',
    anggota_nama: `${LONG_STUDENT_NAME}, Rizky Ramadhan`,
    judul: LONG_PROPOSAL_TITLE,
    file_url: LONG_DRIVE_URL,
    file_luaran: LONG_DRIVE_URL,
    submitted_at: '2026-02-25T10:00:00.000Z',
    status: 'submitted',
  },
  {
    id: 302,
    mahasiswa_id: 102,
    mahasiswa_nama: 'Aulia Putri Maharani',
    mahasiswa_npm: '1214089',
    track: 'internship-1',
    judul: 'Laporan Akhir Magang Industri Integrasi Layanan API',
    file_url: LONG_DRIVE_URL,
    file_luaran: LONG_DRIVE_URL,
    submitted_at: '2026-02-15T10:00:00.000Z',
    status: 'approved',
  },
];

const mockRevisi = [
  {
    id: 401,
    revision_round: 1,
    status: 'pending',
    submitted_at: '2026-04-02T10:30:00.000Z',
    mahasiswa_nama: LONG_STUDENT_NAME,
    npm: '1214088',
    judul_proyek: LONG_PROPOSAL_TITLE,
    grouping_mode: 'individu',
    catatan_mahasiswa: 'Sudah melampirkan hasil uji beban pada Bab 4.',
    file_url: LONG_DRIVE_URL,
  },
];

const mockSidang = [
  {
    id: 501,
    slot_id: 'S1',
    mahasiswa_nama: LONG_STUDENT_NAME,
    npm: '1214088',
    judul_proyek: LONG_PROPOSAL_TITLE,
    tanggal: '2026-07-15',
    waktu: '09:30:00',
    ruangan: 'Ruang Sidang Gedung Rektorat Lt. 3',
    dosen_nama: ACADEMIC_DOSEN_NAME,
    penguji_id: 10,
    penguji_nama: ACADEMIC_DOSEN_NAME,
    status: 'scheduled',
    file_laporan: LONG_DRIVE_URL,
    file_luaran: LONG_DRIVE_URL,
  },
  {
    id: 502,
    mahasiswa_nama: 'Aulia Putri Maharani',
    npm: '1214089',
    judul_proyek: 'Sistem Monitoring Kinerja Layanan Akademik Berbasis Event',
    tanggal: '2026-07-10',
    waktu: '13:00:00',
    ruangan: 'Lab TI-02',
    dosen_nama: ACADEMIC_DOSEN_NAME,
    penguji_id: 10,
    penguji_nama: ACADEMIC_DOSEN_NAME,
    status: 'completed',
    hasil_sidang: 'lulus_revisi',
    catatan_sidang: 'Lengkapi lampiran dokumentasi API.',
  },
];

const mockQrSignature = {
  signature: {
    status: 'valid',
    token: 'abcdef1234567890',
    qr_data_url: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    dosen_nama: ACADEMIC_DOSEN_NAME,
    dosen_kode: 'ULBI-D4TI-001',
    dosen_nidn: '0412038901',
    dosen_nik_masked: '3273********0001',
    verify_url: 'https://kavana.my.id/verify/bimbingan/abcdef1234567890',
  },
};

async function setupMockRole(page, role = 'dosen') {
  const userName = ACADEMIC_DOSEN_NAME;

  await page.route('**/*', async (route) => {
    const req = route.request();
    const url = req.url();
    if (!url.includes('/api/') && !url.includes('cloudfunctions')) {
      return route.continue();
    }

    if (url.includes('/auth/me')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 10,
          dosen_id: 10,
          nama: userName,
          email: 'roni@ulbi.ac.id',
          role,
          roles: [role],
        }),
      });
    }

    if (url.includes('/notifications')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({}),
      });
    }

    if (url.includes('/kaprodi/profile')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 10, nama: userName, is_koordinator: true, roles: [role] }),
      });
    }

    if (url.includes('/dosen/profile')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 10,
          dosen_id: 10,
          nama: userName,
          email: 'roni@ulbi.ac.id',
          nidn: '0412038901',
          kode_dosen: 'ULBI-D4TI-001',
          nik_masked: '3273********0001',
          signature_ready: true,
        }),
      });
    }

    if (url.includes('/dosen/stats')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockStats),
      });
    }

    if (url.includes('/dosen/mahasiswa')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockMahasiswa),
      });
    }

    if (url.includes('/dosen/bimbingan/') && url.includes('/signature')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockQrSignature),
      });
    }

    if (url.includes('/dosen/bimbingan/') && url.includes('/status')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'ok' }),
      });
    }

    if (url.includes('/dosen/bimbingan')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockBimbingan),
      });
    }

    if (url.includes('/dosen/laporan/') && url.includes('/status')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'ok' }),
      });
    }

    if (url.includes('/dosen/laporan')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockLaporan),
      });
    }

    if (url.includes('/dosen/revisi-sidang')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockRevisi),
      });
    }

    if (url.includes('/penguji/sidang') || url.includes('/koordinator/sidang')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockSidang),
      });
    }


    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  await page.addInitScript(({ activeRole, name }) => {
    sessionStorage.setItem('authToken', `mock-${activeRole}-token`);
    sessionStorage.setItem('userRole', activeRole);
    sessionStorage.setItem('userId', '10');
    sessionStorage.setItem('userName', name);
    sessionStorage.setItem('userEmail', 'roni@ulbi.ac.id');
    sessionStorage.setItem('userRoles', JSON.stringify([activeRole]));
    localStorage.setItem(
      'auth-storage',
      JSON.stringify({
        state: {
          token: `mock-${activeRole}-token`,
          role: activeRole,
          roles: [activeRole],
          user: {
            id: 10,
            dosen_id: 10,
            nama: name,
            email: 'roni@ulbi.ac.id',
            role: activeRole,
            roles: [activeRole],
          },
        },
        version: 0,
      })
    );
  }, { activeRole: role, name: userName });
}

// API sidang memakai satu versi per slot, termasuk saat anggota lain mengirim berkas.
function sesiSidang(overrides = {}) {
  return {
    id: 'S1', versi: 1, mulai: true, terkunci: false, bobot: 60, periode: 'Proyek 3',
    tanggal: '2026-07-15', waktu: '09:30:00', ruangan: 'Lab', kelompok: true,
    anggota: [{ id: 'A', nama: 'Nisa', npm: '101' }, { id: 'B', nama: 'Raka', npm: '102' }],
    formulir: [{ id: 'P', nama: 'Arif', saya: true }, { id: 'D', nama: 'Dewi', selesai: true }],
    luaran: [{ id: 'L', nama: 'Laporan', jenis: 'file' }, { id: 'V', nama: 'Aplikasi', jenis: 'link' }],
    revisi: [], akhir: [], ...overrides,
  };
}

function sesiMahasiswa(overrides) {
  const s = sesiSidang(overrides);
  s.anggota = s.anggota.filter(m => m.id === 'A');
  s.formulir = s.formulir.map(f => ({ ...f, saya: false, selesai: true }));
  s.luaran = [];
  return s;
}

function revisiAplikasi(riwayat = []) {
  return {
    id: 'V', nama: 'Aplikasi', jenis: 'link', riwayat,
    peminta: [{ id: 'P', nama: 'Arif', catatan: 'Perbarui demo' }, { id: 'D', nama: 'Dewi', catatan: 'Lengkapi menu' }],
  };
}

async function checkNoHorizontalOverflow(page) {
  const isOverflowing = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth > root.clientWidth + 1;
  });
  expect(isOverflowing).toBe(false);
}

test.describe('Task 13 — Dosen & Penguji Pages Redesign', () => {
  test.setTimeout(60000);
  test.use({ navigationTimeout: 60000 });

  test('Dosen dashboard: queue-first ordering leads before supervised-student summary with no chart/deltas', async ({ page }) => {
    await setupMockRole(page, 'dosen');
    await page.goto('/dashboard/dosen');

    const queueCard = page.getByRole('region', { name: 'Perlu tindakan Anda' });
    const studentsCard = page.getByText('Mahasiswa bimbingan', { exact: true }).filter({ visible: true }).last();
    await expect(queueCard).toBeVisible();
    await expect(studentsCard).toBeVisible();

    const queueBox = await queueCard.boundingBox();
    const studentsBox = await studentsCard.boundingBox();
    expect(queueBox.y).toBeLessThan(studentsBox.y);

    const queueItems = queueCard.getByRole('listitem');
    await expect(queueItems).toHaveCount(3);

    // Oldest pending item: 2026-02-25 (laporan 301) -> 2026-03-01 (bimbingan 202) -> 2026-03-10 (bimbingan 201)
    await expect(queueItems.nth(0)).toContainText(/Laporan Sidang/i);
    await expect(queueItems.nth(0).locator('a')).toHaveAttribute('href', '/dashboard/dosen/laporan-approve');

    await expect(queueItems.nth(1)).toContainText(/Aulia Putri Maharani/i);
    await expect(queueItems.nth(1).locator('a')).toHaveAttribute('href', '/dashboard/dosen/bimbingan-approve');

    await expect(queueItems.nth(2)).toContainText(/Muhammad Fathurrahman/i);
    await expect(queueItems.nth(2).locator('a')).toHaveAttribute('href', '/dashboard/dosen/bimbingan-approve');

    // No decorative Recharts chart or fabricated delta arrows
    await expect(page.locator('svg.recharts-surface')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText(/Theme: Catppuccin Mocha/i);
  });

  test('bimbingan: reject all pending sessions and report partial failure', async ({ page }) => {
    await setupMockRole(page, 'dosen');
    const requests = [];
    await page.route(/\/api\/dosen\/bimbingan\/\d+\/status$/, async (route) => {
      const id = new URL(route.request().url()).pathname.split('/').at(-2);
      requests.push([id, route.request().postDataJSON()]);
      await route.fulfill({ status: id === '201' ? 409 : 200, json: { message: 'Status berubah' } });
    });

    await page.goto('/dashboard/dosen/bimbingan-approve');
    await expect(page.getByRole('checkbox', { name: /Pilih bimbingan/ })).toHaveCount(2);
    await page.getByRole('button', { name: /Pilih semua hasil filter/ }).click();
    await page.getByRole('button', { name: 'Tolak terpilih' }).click();
    const dialog = page.getByRole('dialog', { name: 'Tolak 2 sesi bimbingan?' });
    await expect(dialog.getByRole('button', { name: 'Tolak', exact: true })).toBeDisabled();
    await dialog.getByRole('textbox', { name: 'Alasan penolakan' }).fill('Lengkapi catatan sesi');
    await dialog.getByRole('button', { name: 'Tolak', exact: true }).click();
    await expect(dialog).toBeHidden();
    expect(requests).toEqual([
      ['201', { status: 'rejected', catatan: 'Lengkapi catatan sesi' }],
      ['202', { status: 'rejected', catatan: 'Lengkapi catatan sesi' }],
    ]);
    await expect(page.getByRole('checkbox', { name: /Pilih bimbingan Kelompok Bimbingan/ })).toBeChecked();
    await expect(page.getByRole('checkbox', { name: /Pilih bimbingan Aulia/ })).not.toBeChecked();
  });

  test('pembimbing meminta revisi dengan arahan wajib', async ({ page }) => {
    await setupMockRole(page, 'dosen');
    let submitted;
    await page.route(/\/api\/dosen\/bimbingan(?:\/201\/status)?$/, async (route) => {
      if (route.request().method() === 'PATCH') {
        submitted = route.request().postDataJSON();
        return route.fulfill({ json: { message: 'ok' } });
      }
      await route.fulfill({ json: [{
        ...mockBimbingan[0], status: submitted?.status || 'pending', catatan_pembimbing: submitted?.catatan,
      }] });
    });
    await page.goto('/dashboard/dosen/bimbingan-approve');
    await page.getByRole('button', { name: 'Minta Revisi', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Minta revisi bimbingan?' });
    const confirm = dialog.getByRole('button', { name: 'Minta Revisi', exact: true });
    await expect(confirm).toBeDisabled();
    await dialog.getByRole('textbox', { name: 'Arahan revisi' }).fill('Perbaiki Bab 1');
    await confirm.click();
    await expect(page.locator('tbody').getByText('Perlu Revisi', { exact: true })).toBeVisible();
    expect(submitted).toEqual({ status: 'needs_revision', catatan: 'Perbaiki Bab 1' });
  });

  test('bimbingan-approve: dense Table stackOnMobile, Sheet drawer, aria-label icon buttons, Field rejection, and QR block', async ({ page }, testInfo) => {
    await setupMockRole(page, 'dosen');
    await page.goto('/dashboard/dosen/bimbingan-approve');

    const table = page.locator('table');
    await expect(table).toBeVisible();
    await expect(table).toHaveClass(/table-stack/);
    await expect(table.locator('tbody tr').first().locator('td[data-label="Mahasiswa"]')).toBeVisible();
    await expect(table.locator('[data-slot="status-badge"]').first()).toBeVisible();

    // Icon-only controls have aria-label
    const detailBtn = page.getByRole('button', { name: /Lihat detail bimbingan Kelompok Bimbingan/i });
    const approveBtn = page.getByRole('button', { name: /Setujui bimbingan Kelompok Bimbingan/i });
    const rejectBtn = page.getByRole('button', { name: /Tolak bimbingan Kelompok Bimbingan/i });
    await expect(detailBtn).toBeVisible();
    await expect(approveBtn).toBeVisible();
    await expect(rejectBtn).toBeVisible();

    if (testInfo.project.name === 'e2e-mobile') {
      for (const btn of [detailBtn, approveBtn, rejectBtn]) {
        const box = await btn.boundingBox();
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
    }

    // Open right-side Sheet detail drawer
    await detailBtn.click();
    const sheet = page.locator('[data-slot="sheet-content"]');
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText(LONG_STUDENT_NAME);
    await expect(sheet).toContainText('Anggota Kedua');
    await expect(sheet).toContainText(/Sudah menyelesaikan perancangan tabel/i);

    // Open rejection dialog and verify Field label->textarea association
    await sheet.getByRole('button', { name: 'Tolak', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: /Tolak bimbingan/i });
    await expect(dialog).toBeVisible();
    const catatanLabel = dialog.locator('label:has-text("Alasan penolakan")');
    const catatanTextarea = dialog.locator('textarea[name="catatan"]');
    expect(await catatanLabel.getAttribute('for')).toBe(await catatanTextarea.getAttribute('id'));
    await dialog.getByRole('button', { name: /Batal/i }).click();
    await expect(dialog).toBeHidden();
    await sheet.getByRole('button', { name: /Close/i }).click();
    await expect(sheet).toBeHidden();

    // Verify QR block on approved session
    const qrBtn = page.getByRole('button', { name: /Lihat QR tanda tangan Rizky Ramadhan/i });
    await expect(qrBtn).toBeVisible();
    await qrBtn.click();
    const qrDialog = page.getByRole('dialog', { name: /Tanda Tangan QR Bimbingan/i });
    await expect(qrDialog).toBeVisible();
    await expect(qrDialog.getByAltText('QR tanda tangan bimbingan')).toBeVisible();
    await expect(qrDialog).toContainText('ULBI-D4TI-001');
    await expect(qrDialog).toContainText('0412038901');
    await expect(qrDialog).toContainText('3273********0001');
  });

  for (const scenario of [
    ...['dosen', 'penguji'].map((role) => ({
      role,
      page: 'luaran-approve',
      label: 'pengumpulan luaran',
      endpoint: /\/api\/dosen\/luaran\/submission\/\d+\/review$/,
      expected: [
        ['501', { status: 'approved', review_note: null }],
        ['502', { status: 'approved', review_note: null }],
      ],
      allowSelectAll: true,
      allowReject: true,
    })),
    {
      page: 'laporan-approve',
      label: 'laporan sidang',
      endpoint: /\/api\/dosen\/laporan\/\d+\/status$/,
      expected: [['301', { status: 'rejected', note: 'Perbarui tautan laporan' }]],
      allowSelectAll: false,
      allowReject: true,
    },
    {
      page: 'revisi-approve',
      label: 'revisi sidang',
      endpoint: /\/api\/dosen\/revisi-sidang\/\d+\/status$/,
      expected: [['401', { status: 'approved' }]],
      allowSelectAll: false,
      allowReject: false,
    },
  ]) {
    const role = scenario.role || 'dosen';
    test(`bulk review ${role}: ${scenario.page}`, async ({ page }) => {
      await setupMockRole(page, role);
      await page.route(/\/api\/dosen\/luaran$/, (route) => route.fulfill({
        json: {
          daftar: [
            { id: 501, status: 'submitted', luaran_nama: 'Poster', track: 'proyek3', jadwal_id: 'J3', kelompok_id: 'K1', kelompok_nama: 'Tim Proyek', mahasiswa_nama: 'Aulia' },
            { id: 502, status: 'submitted', luaran_nama: 'Video', track: 'proyek3', jadwal_id: 'J3', kelompok_id: 'K1', kelompok_nama: 'Tim Proyek', mahasiswa_nama: 'Bagas' },
            { id: 503, status: 'approved', luaran_nama: 'Artikel', track: 'proyek3', jadwal_id: 'J3', kelompok_id: 'K1', kelompok_nama: 'Tim Proyek', mahasiswa_nama: 'Nadi' },
          ],
          ringkasan: { total: 3, menunggu: 2 },
        },
      }));

      const requests = [];
      await page.route(scenario.endpoint, async (route) => {
        const id = new URL(route.request().url()).pathname.split('/').at(-2);
        requests.push([id, route.request().postDataJSON()]);
        await route.fulfill({ json: { message: 'ok' } });
      });

      const path = `/dashboard/${role}/${scenario.page}`;
      if (role === 'penguji') {
        await page.goto('/dashboard/penguji');
        const mobileMenu = page.getByRole('button', { name: 'Buka menu sidebar' });
        if (await mobileMenu.isVisible()) await mobileMenu.click();
        const sidebar = page.locator('nav[aria-label="Menu utama"]:visible');
        const group = sidebar.getByTestId('sidebar-group-dosen-pembimbing');
        await expect(group).toBeVisible();
        if (await group.getAttribute('aria-expanded') === 'false') await group.click();
        const link = sidebar.getByTestId('sidebar-link-luaran-approve');
        await expect(link).toHaveAttribute('href', path);
        await link.click();
        await expect(page).toHaveURL(new RegExp(`${path}$`));
      } else {
        await page.goto(path);
      }
      const checkboxes = page.getByRole('checkbox', { name: /^Pilih/ });
      if (scenario.page === 'luaran-approve') {
        await expect(checkboxes).toHaveCount(0);
        await page.locator('summary').filter({ hasText: 'Tim Proyek' }).click();
        await expect(page.getByRole('heading', { name: 'Artikel', exact: true })).toBeVisible();
        await checkboxes.first().check();
        await expect(page.getByText('1 dipilih', { exact: true })).toBeVisible();
      }
      await expect(checkboxes).toHaveCount(scenario.expected.length);
      const selectAll = page.getByRole('button', { name: /Pilih semua hasil filter/ });
      if (scenario.allowSelectAll) {
        await selectAll.click();
      } else {
        await expect(selectAll).toHaveCount(0);
        await checkboxes.check();
      }

      const reject = page.getByRole('button', { name: 'Tolak terpilih' });
      if (!scenario.allowReject) await expect(reject).toHaveCount(0);

      const rejecting = scenario.page === 'laporan-approve';
      const action = rejecting ? 'Tolak' : 'Setujui';
      await page.getByRole('button', { name: `${action} terpilih`, exact: true }).click();
      const dialog = page.getByRole('dialog', { name: `${action} ${scenario.expected.length} ${scenario.label}?` });
      const confirm = dialog.getByRole('button', { name: action, exact: true });
      if (rejecting) {
        await expect(confirm).toBeDisabled();
        await dialog.getByRole('textbox', { name: 'Alasan penolakan' }).fill('Perbarui tautan laporan');
      }
      await confirm.click();
      await expect(dialog).toBeHidden();
      expect(requests).toEqual(scenario.expected);
    });
  }

  test('laporan-approve: dense Table stackOnMobile, Sheet drawer, aria-label icon buttons, and Field rejection', async ({ page }) => {
    await setupMockRole(page, 'dosen');
    await page.goto('/dashboard/dosen/laporan-approve');

    const table = page.locator('table');
    await expect(table).toBeVisible();
    await expect(table).toHaveClass(/table-stack/);
    await expect(table.locator('[data-slot="status-badge"]').first()).toBeVisible();

    const detailBtn = page.getByRole('button', { name: /Lihat detail laporan Kelompok Proyek/i });
    const approveBtn = page.getByRole('button', { name: /Setujui laporan Kelompok Proyek/i });
    const rejectBtn = page.getByRole('button', { name: /Minta revisi laporan Kelompok Proyek/i });
    await expect(detailBtn).toBeVisible();
    await expect(approveBtn).toBeVisible();
    await expect(rejectBtn).toBeVisible();

    await detailBtn.click();
    const sheet = page.locator('[data-slot="sheet-content"]');
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText(LONG_PROPOSAL_TITLE);

    await sheet.getByRole('button', { name: /Minta Revisi/i }).click();
    const dialog = page.getByRole('dialog', { name: /Catatan Revisi/i });
    await expect(dialog).toBeVisible();
    const label = dialog.locator('label:has-text("Catatan Revisi")');
    const textarea = dialog.locator('textarea[name="catatan"]');
    expect(await label.getAttribute('for')).toBe(await textarea.getAttribute('id'));
  });

  test('revisi-approve: Field binds both review Select and rejection Textarea', async ({ page }) => {
    await setupMockRole(page, 'dosen');
    await page.goto('/dashboard/dosen/revisi-approve');

    await page.getByRole('button', { name: /^Review$/i }).click();
    const dialog = page.getByRole('dialog', { name: /Review Revisi/i });
    await expect(dialog).toBeVisible();

    const statusLabel = dialog.locator('label:has-text("Status")');
    const statusTrigger = dialog.getByRole('combobox');
    expect(await statusLabel.getAttribute('for')).toBe(await statusTrigger.getAttribute('id'));

    const noteLabel = dialog.locator('label:has-text("Catatan untuk Mahasiswa")');
    const noteTextarea = dialog.locator('textarea[name="catatan_dosen"]');
    expect(await noteLabel.getAttribute('for')).toBe(await noteTextarea.getAttribute('id'));
  });

  test('Koordinator mengatur bobot dan melihat angka terkunci jika penilaian sudah dimulai', async ({ page }) => {
    await setupMockRole(page, 'koordinator');
    await page.route('**/api/koordinator/jadwal', route => route.fulfill({
      json: [{ id: 'J', semester: 5, nama: 'Proyek 3', status: 'active' }],
    }));
    const periode = { bobot: 60, terkunci: false };
    const message = 'Bobot terkunci setelah penilaian pertama atau periode selesai.';
    const perubahan = [];
    await page.route('**/api/sidang/penilaian/bobot/J', route => {
      const req = route.request();
      if (req.method() === 'GET') return route.fulfill({ json: periode });
      perubahan.push({ method: req.method(), ...req.postDataJSON() });
      if (periode.terkunci) return route.fulfill({ status: 409, json: { message } });
      periode.bobot = req.postDataJSON().bobot;
      return route.fulfill({ json: periode });
    });
    await page.goto('/dashboard/koordinator/luaran-proyek');
    const bobot = page.getByRole('spinbutton', { name: /Penguji utama/ });
    const simpan = page.getByRole('button', { name: 'Simpan bobot' });
    await expect(bobot).toHaveValue('60');
    await bobot.fill('70');
    await expect(page.getByText('Pembimbing 30%', { exact: true })).toBeVisible();
    const refreshed = page.waitForResponse(r => r.url().endsWith('/bobot/J') && r.request().method() === 'GET');
    await simpan.click();
    await refreshed;
    await expect(bobot).toHaveValue('70');

    // Dosen memasukkan nilai pertama saat koordinator masih menyunting bobot.
    await bobot.fill('65');
    periode.terkunci = true;
    await simpan.click();
    await expect.poll(() => perubahan).toEqual([{ method: 'PATCH', bobot: 70 }, { method: 'PATCH', bobot: 65 }]);
    await expect(page.getByText(message, { exact: true })).toBeVisible();
    await expect(bobot).toBeDisabled();
    await expect(bobot).toHaveValue('70');
    await expect(simpan).toHaveCount(0);
  });

  test('Penguji sidang menyimpan nilai per mahasiswa sebelum finalisasi manual', async ({ page }) => {
    await setupMockRole(page, 'penguji');
    const sesi = sesiSidang();
    const payloads = [];
    await page.route('**/api/sidang/penilaian/**', route => {
      const req = route.request();
      if (req.method() === 'GET') return route.fulfill({ json: [sesi] });
      const action = req.url().split('/').pop();
      const body = req.postDataJSON();
      payloads.push({ action, ...body });
      if (action === 'nilai') Object.assign(sesi.formulir[0], body, { selesai: true });
      if (action === 'final') sesi.hasil = body.hasil;
      sesi.versi++;
      return route.fulfill({ json: { ok: true } });
    });
    await page.goto('/dashboard/penguji/sidang');

    const layout = page.locator('[data-testid="penguji-sidang-layout"]');
    const leftPane = page.locator('[data-testid="sidang-left-pane"]');
    const rightPane = page.locator('[data-testid="sidang-right-pane"]');
    await expect(layout).toBeVisible();
    await expect(leftPane).toBeVisible();
    await expect(rightPane).toBeVisible();

    // Side-by-side on lg desktop
    const leftBox = await leftPane.boundingBox();
    const rightBox = await rightPane.boundingBox();
    if (page.viewportSize().width >= 1024) expect(leftBox.x).toBeLessThan(rightBox.x);
    else expect(leftBox.y).toBeLessThan(rightBox.y);

    // Documents and schedule on left
    await expect(leftPane).toContainText('Naskah Laporan Sidang');
    await expect(leftPane).toContainText('Ruang Sidang Gedung Rektorat Lt. 3');

    const finalisasi = rightPane.getByRole('button', { name: 'Finalisasi hasil sidang' });
    await expect(finalisasi).toBeDisabled();
    await rightPane.getByRole('spinbutton', { name: /Nisa/ }).fill('85');
    await rightPane.getByRole('spinbutton', { name: /Raka/ }).fill('79.5');
    await rightPane.getByRole('checkbox', { name: 'Aplikasi' }).check();
    await rightPane.getByLabel('Catatan Aplikasi').fill('Perbarui demo');
    await rightPane.getByRole('button', { name: 'Simpan nilai dan catatan' }).click();
    await expect(finalisasi).toBeEnabled();
    await expect.poll(() => payloads[0]).toEqual({
      action: 'nilai', versi: 1, nilai: [{ id: 'A', angka: 85 }, { id: 'B', angka: 79.5 }],
      permintaan: [{ id: 'V', catatan: 'Perbarui demo' }],
    });
    await expect(rightPane.locator('option[value="lulus"]')).toHaveJSProperty('disabled', true);
    await rightPane.getByLabel('Keputusan penguji utama').selectOption('lulus_revisi');
    await rightPane.getByLabel('Catatan sidang').fill('Tinjau tautan');
    await finalisasi.click();
    await expect.poll(() => payloads[1]).toEqual({
      action: 'final', versi: 2, hasil: 'lulus_revisi', catatan: 'Tinjau tautan',
    });
  });

  test('Pembimbing sidang Internship memberi nilai tanpa tombol finalisasi', async ({ page }) => {
    await setupMockRole(page, 'dosen');
    const s = sesiSidang({
      periode: 'Internship 1', kelompok: false, anggota: [{ id: 'A', nama: 'Nisa', npm: '101' }],
      formulir: [{ id: 'P', nama: 'Arif' }, { id: 'D', nama: 'Dewi' }, { id: 'X', nama: 'Dedi', saya: true }],
    });
    await page.route('**/api/sidang/penilaian/dosen', route => route.fulfill({ json: [s] }));
    let formulir;
    await page.route('**/api/sidang/penilaian/S1/nilai', route => {
      formulir = route.request().postDataJSON();
      Object.assign(s.formulir[2], formulir, { selesai: true });
      s.versi++;
      return route.fulfill({ json: { ok: true } });
    });
    await page.goto('/dashboard/dosen/penilaian');
    await expect(page.getByText(/Penguji 3.*Dedi.*20%/)).toBeVisible();
    await expect(page.getByRole('button', { name: /Finalisasi/ })).toHaveCount(0);
    await page.getByRole('spinbutton', { name: /Nisa/ }).fill('90');
    await page.getByRole('checkbox', { name: 'Laporan' }).check();
    await expect(page.getByLabel('Catatan Laporan')).toHaveAttribute('required', '');
    await page.getByLabel('Catatan Laporan').fill('Lengkapi hasil uji');
    await page.getByRole('button', { name: 'Simpan nilai dan catatan' }).click();
    await expect.poll(() => formulir).toEqual({
      versi: 1, nilai: [{ id: 'A', angka: 90 }], permintaan: [{ id: 'L', catatan: 'Lengkapi hasil uji' }],
    });
    await expect(page.getByText(/Penguji 3.*Dedi.*Sudah menilai/)).toBeVisible();
    await checkNoHorizontalOverflow(page);
  });

  test('Revisi terpilih menampilkan kedua arahan dan hanya mengirim luaran yang diminta', async ({ page }) => {
    await setupMockRole(page, 'mahasiswa');
    const s = sesiMahasiswa({ hasil: 'lulus_revisi', revisi: [revisiAplikasi()], versi: 4 });
    await page.route('**/api/mahasiswa/revisi-sidang', route => route.fulfill({ json: {
      sidang: { slot_id: 'S1', hasil_sidang: 'lulus_revisi' }, is_kelompok: true, revisi: [],
    } }));
    await page.route('**/api/sidang/penilaian/mahasiswa', route => route.fulfill({ json: [s] }));
    let kiriman;
    await page.route('**/api/sidang/penilaian/S1/kirim', route => {
      kiriman = route.request().postDataBuffer().toString();
      return route.fulfill({ json: { ok: true } });
    });
    await page.goto('/dashboard/mahasiswa/revisi-sidang');
    await expect(page.getByText(/Perbarui demo/)).toBeVisible();
    await expect(page.getByText(/Lengkapi menu/)).toBeVisible();
    await expect(page.locator('input[type=file]')).toHaveCount(0);
    await page.getByLabel('Tautan revisi').fill('https://example.org/demo');
    await page.getByRole('button', { name: 'Kirim revisi' }).click();
    await expect.poll(() => kiriman).toContain('https://example.org/demo');
    expect(kiriman).toMatch(/name="luaran"\s+V/);
    expect(kiriman).toMatch(/name="versi"\s+4/);
    await checkNoHorizontalOverflow(page);
  });

  test('Penguji menyetujui versi terkini melalui Approve Revisi Sidang', async ({ page }) => {
    await setupMockRole(page, 'penguji');
    const versi = { waktu: '2026-12-15T07:00:00Z', isi: 'https://example.org/demo', review: [] };
    const s = sesiSidang({ hasil: 'lulus_revisi', revisi: [revisiAplikasi([versi])], versi: 5 });
    await page.route('**/api/sidang/penilaian/dosen', route => route.fulfill({ json: [s] }));
    let payload;
    await page.route('**/api/sidang/penilaian/S1/review', route => {
      payload = route.request().postDataJSON();
      return route.fulfill({ json: { ok: true } });
    });
    await page.goto('/dashboard/penguji/revisi-approve');
    await expect(page.getByRole('link', { name: 'Buka tautan' })).toHaveAttribute('href', versi.isi);
    await page.getByLabel('Catatan pemeriksaan').fill('Sesuai');
    await page.getByRole('button', { name: 'Setujui', exact: true }).click();
    await expect.poll(() => payload).toEqual({ versi: 5, luaran: 'V', setuju: true, catatan: 'Sesuai' });
  });

  test('Nilai gabungan hanya tampil setelah seluruh revisi disetujui', async ({ page }) => {
    await setupMockRole(page, 'mahasiswa');
    const s = sesiMahasiswa({ hasil: 'lulus_revisi', revisi: [revisiAplikasi()], akhir: [] });
    await page.route('**/api/sidang/penilaian/mahasiswa', route => route.fulfill({ json: [s] }));
    await page.goto('/dashboard/mahasiswa/hasil');
    await expect(page.getByText('Nilai diterbitkan setelah semua revisi disetujui.')).toBeVisible();
    await expect(page.getByText(/Nilai akhir Nisa/)).toHaveCount(0);
    s.hasil = 'lulus';
    s.akhir = [{ id: 'A', angka: 87 }];
    await page.reload();
    await expect(page.getByText('Nilai akhir Nisa · 87')).toBeVisible();
    await checkNoHorizontalOverflow(page);
  });

  test('Re-exported routes resolve page titles through TITLE_MAP and breadcrumb per role namespace', async ({ page }) => {
    const cases = [
      { role: 'koordinator', path: '/dashboard/koordinator/bimbingan-approve', expectedRole: 'Koordinator', expectedTitle: 'Approve Bimbingan' },
      { role: 'kaprodi', path: '/dashboard/kaprodi/laporan-approve', expectedRole: 'Kepala Prodi', expectedTitle: 'Laporan Sidang Lama' },
      { role: 'penguji', path: '/dashboard/penguji/mahasiswa-bimbingan', expectedRole: 'Dosen Penguji', expectedTitle: 'Mahasiswa Bimbingan' },
      { role: 'penguji', path: '/dashboard/penguji/revisi-approve', expectedRole: 'Dosen Penguji', expectedTitle: 'Approve Revisi Sidang' },
    ];

    for (const item of cases) {
      await setupMockRole(page, item.role);
      await page.goto(item.path);
      const topBreadcrumb = page.locator('header nav[aria-label="Breadcrumb"]');
      await expect(topBreadcrumb).toContainText(item.expectedRole);
      await expect(topBreadcrumb).toContainText(item.expectedTitle);
      await expect(page.getByRole('heading', { name: item.expectedTitle })).toBeVisible();
    }
  });

  test('320 px zero horizontal overflow across dosen, penguji, and re-exported routes', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });

    const dosenRoutes = [
      '/dashboard/dosen',
      '/dashboard/dosen/mahasiswa-bimbingan',
      '/dashboard/dosen/bimbingan-approve',
      '/dashboard/dosen/laporan-approve',
      '/dashboard/dosen/revisi-approve',
      '/dashboard/dosen/profile',
    ];

    await setupMockRole(page, 'dosen');
    for (const route of dosenRoutes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('h1[data-testid="dashboard-title"]')).toBeVisible();
      await expect(page.locator('[data-slot="loading-state"]')).toHaveCount(0);
      await checkNoHorizontalOverflow(page);
    }

    const pengujiRoutes = [
      '/dashboard/penguji',
      '/dashboard/penguji/sidang',
      '/dashboard/penguji/bimbingan-approve',
    ];

    await setupMockRole(page, 'penguji');
    for (const route of pengujiRoutes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('h1[data-testid="dashboard-title"]')).toBeVisible();
      await expect(page.locator('[data-slot="loading-state"]')).toHaveCount(0);
      await checkNoHorizontalOverflow(page);
    }
  });
});
