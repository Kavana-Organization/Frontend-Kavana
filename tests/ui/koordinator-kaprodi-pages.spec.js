const { test, expect } = require('@playwright/test');
const XLSX = require('xlsx');

const LONG_PROPOSAL_TITLE =
  'Pengembangan Sistem Informasi Manajemen Akademik dan Bimbingan Proyek Berbasis Cloud Native Terintegrasi Lintas Peran';
const ACADEMIC_DOSEN_NAME = 'Roni Andarsyah, M.Kom.';
const LONG_STUDENT_NAME = 'Muhammad Fathurrahman Al-Farizi, S.Tr.Kom.';

const mockKoordinatorStats = {
  total_proposal: 14,
  pending_proposal: 4,
  total_mahasiswa: 28,
  assigned_dosen: 9,
};

const mockKaprodiStats = {
  total_mahasiswa: 32,
  total_dosen: 10,
  lulus_semester_ini: 8,
  proyek: 20,
  internship: 8,
  belum_track: 4,
  by_angkatan: { 2022: 12, 2023: 14, 2024: 6 },
  by_status: {
    'Menunggu Track': 4,
    'Proposal Pending': 6,
    'Sedang Bimbingan': 10,
    'Siap Sidang': 4,
    Lulus: 8,
  },
};

const mockPeriodes = [
  {
    id: 1,
    nama: 'Proyek 2 Semester Genap 2026',
    tipe: 'proyek',
    semester: 3,
    jalur_scope: 'both',
    start_date: '2026-02-01',
    end_date: '2026-07-31',
    status: 'active',
    deskripsi: 'Periode bimbingan dan sidang proyek tingkat 2',
  },
  {
    id: 2,
    nama: 'Internship 1 Semester Ganjil 2025',
    tipe: 'internship',
    semester: 7,
    jalur_scope: 'regular',
    start_date: '2025-09-01',
    end_date: '2026-01-15',
    status: 'completed',
    deskripsi: 'Periode magang industri semester 7',
  },
];

const mockProposals = [
  {
    id: 101,
    mahasiswa_nama: LONG_STUDENT_NAME,
    kelompok_nama: 'Kelompok Proyek Cloud Native ULBI',
    judul_proyek: LONG_PROPOSAL_TITLE,
    track: 'proyek-2',
    kelompok_id: 'KLP101',
    ketua_mahasiswa_id: 101,
    periode_nama: 'Periode Ganjil',
    pembimbing_1_nama: ACADEMIC_DOSEN_NAME,
    anggota: [
      { id: 101, nama: LONG_STUDENT_NAME, npm: '001214088', email: 'mhs1@std.ulbi.ac.id' },
      { id: 103, nama: 'Anggota Proyek', npm: '001214089' },
    ],
    status_proposal: 'pending',
    enrollment_type: 'regular',
    jalur_pengambilan: 'regular',
    file_proposal: 'https://drive.google.com/file/d/proposal101/view',
  },
  {
    id: 102,
    mahasiswa_nama: 'Aulia Putri Maharani, S.Kom.',
    judul_proyek: 'Integrasi Layanan Monitoring Akademik Terdistribusi',
    track: 'internship-1',
    anggota: [{ id: 102, nama: 'Aulia Putri Maharani, S.Kom.' }],
    status_proposal: 'approved',
    enrollment_type: 'repeat',
    jalur_pengambilan: 'rpl',
  },
];

const mockMahasiswaList = [
  {
    id: 201,
    nama: LONG_STUDENT_NAME,
    npm: '1214088',
    jalur: 'regular',
    track: 'proyek2',
    status_proposal: 'approved',
    dosen_id: null,
    usulan_dosen_nama: ACADEMIC_DOSEN_NAME,
    sidang_eligible: true,
  },
  {
    id: 202,
    nama: 'Aulia Putri Maharani, S.Kom.',
    npm: '1214089',
    jalur: 'rpl',
    track: 'internship1',
    status_proposal: 'approved',
    dosen_id: 10,
    dosen_nama: ACADEMIC_DOSEN_NAME,
    repeat_required: true,
    repeat_track: 'proyek2',
    converted_tracks: ['proyek1'],
    sidang_eligible: true,
  },
  {
    id: 203,
    nama: 'Rizky Ramadhan, S.Tr.Kom.',
    npm: '1214090',
    jalur: 'regular',
    track: 'internship1',
    status_proposal: 'approved',
    dosen_id: 10,
    dosen_nama: ACADEMIC_DOSEN_NAME,
    sidang_eligible: true,
  },
];

const mockDosenList = [
  {
    id: 10,
    nama: ACADEMIC_DOSEN_NAME,
    email: 'roni.andarsyah@ulbi.ac.id',
    mahasiswa_count: 6,
  },
  {
    id: 11,
    nama: 'Dr. Siti Nurhayati, S.T., M.T.',
    email: 'siti.nurhayati@ulbi.ac.id',
    mahasiswa_count: 0,
  },
];

const mockKoordinatorList = [
  {
    id: 10,
    nama: ACADEMIC_DOSEN_NAME,
    email: 'roni.andarsyah@ulbi.ac.id',
    is_koordinator: true,
    assigned_semesters: [3, 5],
  },
  {
    id: 11,
    nama: 'Dr. Siti Nurhayati, S.T., M.T.',
    email: 'siti.nurhayati@ulbi.ac.id',
    is_koordinator: false,
    assigned_semesters: [],
  },
];

const mockSidangList = [
  {
    id: 501,
    mahasiswa_id: 202,
    mahasiswa_nama: LONG_STUDENT_NAME,
    npm: '1214088',
    judul_proyek: LONG_PROPOSAL_TITLE,
    track: 'proyek-2',
    tanggal: '2026-07-15',
    waktu: '09:30:00',
    ruangan: 'Ruang Sidang Gedung Rektorat Lt. 3',
    dosen_id: 10,
    dosen_nama: ACADEMIC_DOSEN_NAME,
    penguji_id: 11,
    penguji_nama: 'Dr. Siti Nurhayati, S.T., M.T.',
    status: 'scheduled',
  },
];

const mockRevisiMonitoring = [
  {
    sidang_id: 501,
    mahasiswa_id: 202,
    display_nama: LONG_STUDENT_NAME,
    judul_proyek: LONG_PROPOSAL_TITLE,
    dosen_nama: ACADEMIC_DOSEN_NAME,
    revisi_status: 'pending',
    revisi_round: 1,
    last_submitted_at: '2026-07-18T10:00:00.000Z',
    last_reviewed_at: null,
  },
];

async function setupMockRole(page, role = 'koordinator', { emptyMode = false } = {}) {
  const isKaprodi = role === 'kaprodi';
  const userName = isKaprodi ? 'Dr. Kaprodi TI, M.T.' : ACADEMIC_DOSEN_NAME;

  await page.route('**/*', async (route) => {
    const url = route.request().url();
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
          email: isKaprodi ? 'kaprodi@ulbi.ac.id' : 'roni@ulbi.ac.id',
          role,
          roles: [role],
          is_koordinator: isKaprodi,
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
        body: JSON.stringify({
          id: 10,
          nama: userName,
          role: 'kaprodi',
          roles: [role],
          is_koordinator: true,
        }),
      });
    }

    if (url.includes('/koordinator/stats')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockKoordinatorStats),
      });
    }

    if (url.includes('/koordinator/proposal/pending')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(emptyMode ? [] : mockProposals),
      });
    }

    if (url.includes('/koordinator/my-semester')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ assigned: true, semesters: [3, 5, 7] }),
      });
    }

    if (url.includes('/koordinator/jadwal')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(emptyMode ? [] : mockPeriodes),
      });
    }

    if (url.includes('/koordinator/revisi-sidang')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(emptyMode ? [] : mockRevisiMonitoring),
      });
    }

    if (url.includes('/koordinator/penguji')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockDosenList),
      });
    }

    if (url.includes('/koordinator/sidang/kandidat')) {
      return route.fulfill({ json: emptyMode ? [] : [{
        kelompok_id: 'KLP001',
        kelompok_nama: 'Kelompok Proyek Cloud Native',
        jadwal_id: 'JDW001',
        dosen_id: 10,
        anggota: [{ id: 'MHS1', nama: 'Anggota Pertama' }, { id: 'MHS2', nama: 'Anggota Kedua' }],
        sidang_eligible: true,
      }] });
    }

    if (url.includes('/koordinator/sidang')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(emptyMode ? [] : mockSidangList),
      });
    }

    if (url.includes('/koordinator/mahasiswa') || url.includes('/kaprodi/mahasiswa')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(emptyMode ? [] : mockMahasiswaList),
      });
    }

    if (url.includes('/koordinator/dosen') || url.includes('/kaprodi/dosen')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(emptyMode ? [] : mockDosenList),
      });
    }

    if (url.includes('/kaprodi/stats')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(emptyMode ? { total_mahasiswa: 0, total_dosen: 0, lulus_semester_ini: 0, by_angkatan: {} } : mockKaprodiStats),
      });
    }

    if (url.includes('/kaprodi/koordinator')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(emptyMode ? [] : mockKoordinatorList),
      });
    }

    return route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify([]),
    });
  });

  await page.addInitScript(({ activeRole, name, isKaprodi }) => {
    sessionStorage.setItem('authToken', `mock-${activeRole}-token`);
    sessionStorage.setItem('userRole', activeRole);
    sessionStorage.setItem('userId', '10');
    sessionStorage.setItem('userName', name);
    sessionStorage.setItem('userEmail', isKaprodi ? 'kaprodi@ulbi.ac.id' : 'roni@ulbi.ac.id');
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
            email: isKaprodi ? 'kaprodi@ulbi.ac.id' : 'roni@ulbi.ac.id',
            role: activeRole,
            roles: [activeRole],
            is_koordinator: isKaprodi,
          },
        },
        version: 0,
      })
    );
  }, { activeRole: role, name: userName, isKaprodi });
}

async function waitForPageReady(page) {
  await expect(page.locator('h1[data-testid="dashboard-title"]')).toBeVisible();
  await expect(page.locator('[data-slot="loading-state"]')).toHaveCount(0);
}

async function checkNoHorizontalOverflow(page) {
  const isOverflowing = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth > root.clientWidth + 1;
  });
  expect(isOverflowing).toBe(false);
}

test.describe('Task 14 — Koordinator & Kaprodi Pages Redesign', () => {

  test('Luaran Proyek resets an edit when switching to a completed track period', async ({ page }) => {
    await setupMockRole(page, 'koordinator');
    await page.route(/\/api\/koordinator\/luaran(?:\/progres)?\?jadwal_id=/, async (route) => {
      const url = new URL(route.request().url());
      const id = Number(url.searchParams.get('jadwal_id'));
      const jadwal = mockPeriodes.find((item) => item.id === id);
      const isProgress = url.pathname.endsWith('/progres');
      const daftar = isProgress ? [] : [{
        id: `luaran-${id}`,
        nama: id === 1 ? 'Poster Proyek 2' : 'Laporan Internship 1',
        jenis: 'link',
        wajib: true,
      }];
      await route.fulfill({ json: { jadwal, daftar } });
    });
    await page.goto('/dashboard/koordinator/luaran-proyek');

    const periode = page.getByLabel('Periode', { exact: true });
    await expect(periode).toHaveValue('1');
    await page.getByRole('button', { name: 'Ubah Poster Proyek 2' }).click();
    await expect(page.getByLabel('Nama luaran')).toHaveValue('Poster Proyek 2');

    await periode.selectOption('2');
    await expect(page.getByText('Laporan Internship 1', { exact: true })).toBeVisible();
    await expect(page.getByText('Periode selesai.', { exact: false })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Salin dari periode lalu' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Ubah Laporan Internship 1' })).toHaveCount(0);

    await periode.selectOption('1');
    await expect(page.getByLabel('Nama luaran')).toHaveValue('');
  });

  test('Progres luaran uses one row per project group and one per internship student', async ({ page }) => {
    await setupMockRole(page, 'koordinator');
    const daftar = [
      { enrollment_id: 'ENR1', kelompok_id: 'KLP1', mahasiswa_nama: 'Aulia', npm: '101', wajib_disetujui: 2, total_wajib: 3 },
      { enrollment_id: 'ENR2', kelompok_id: 'KLP1', mahasiswa_nama: 'Bagas', npm: '102', wajib_disetujui: 2, total_wajib: 3 },
    ];
    await page.route(/\/api\/koordinator\/luaran\/progres\?jadwal_id=/, (route) => {
      const proyek = new URL(route.request().url()).searchParams.get('jadwal_id') === '1';
      return route.fulfill({ json: {
        jadwal: { track: proyek ? 'proyek2' : 'internship1' },
        daftar,
        kelompok: proyek ? [{
          kelompok_id: 'KLP1', kelompok_nama: 'Kelompok Satu',
          anggota: daftar.map(({ mahasiswa_nama: nama, npm }) => ({ nama, npm })),
          wajib_disetujui: 1, total_wajib: 3, lengkap: false,
        }] : [],
      } });
    });

    await page.goto('/dashboard/koordinator/luaran-proyek');
    await expect(page.getByText('Progres pemenuhan per kelompok')).toBeVisible();
    const group = page.getByRole('row').filter({ hasText: 'Kelompok Satu' });
    await expect(group).toHaveCount(1);
    await expect(group).toContainText('Aulia (101) · Bagas (102)');
    await expect(group).toContainText('1 / 3');
    await expect(page.getByRole('row').filter({ hasText: /Aulia|Bagas/ })).toHaveCount(1);

    await page.getByLabel('Periode', { exact: true }).selectOption('2');
    await expect(page.getByText('Progres pemenuhan per mahasiswa')).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: /Aulia|Bagas/ })).toHaveCount(2);
    await expect(group).toHaveCount(0);
  });

  test.setTimeout(60000);
  test.use({ navigationTimeout: 60000 });

  test('proposal: exports filtered Excel with complete proposal and member records', async ({ page }) => {
    await setupMockRole(page, 'koordinator');
    await page.goto('/dashboard/koordinator/validasi-proposal');
    await page.getByRole('button', { name: 'Pending', exact: true }).click();

    const downloaded = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export Excel' }).click();
    const download = await downloaded;
    expect(download.suggestedFilename()).toMatch(/^validasi-proposal-\d{4}-\d{2}-\d{2}\.xlsx$/);

    const book = XLSX.readFile(await download.path());
    expect(book.SheetNames).toEqual(['Ringkasan', 'Proposal', 'Anggota']);
    const sheet = book.Sheets.Proposal;
    const proposals = XLSX.utils.sheet_to_json(sheet);
    expect(proposals).toHaveLength(1);
    expect(proposals[0]).toMatchObject({
      'Judul proposal': LONG_PROPOSAL_TITLE,
      'Jumlah anggota': 2,
      Periode: 'Periode Ganjil',
      'Pembimbing 1': ACADEMIC_DOSEN_NAME,
    });
    expect(sheet['!autofilter'].ref).toBe('A1:Z2');
    expect(sheet.O2.l.Target).toBe(mockProposals[0].file_proposal);
    expect(XLSX.utils.sheet_to_json(book.Sheets.Anggota)).toMatchObject([
      { 'No. proposal': 1, NPM: '001214088', Email: 'mhs1@std.ulbi.ac.id', Peran: 'Ketua' },
      { 'No. proposal': 1, NPM: '001214089', Peran: 'Anggota' },
    ]);
  });

  test('proposal: approve only the selected pending proposal', async ({ page }) => {
    await setupMockRole(page, 'koordinator');
    const requests = [];
    await page.route(/\/api\/koordinator\/proposal\/validate$/, async (route) => {
      requests.push(route.request().postDataJSON());
      await route.fulfill({ status: 200, json: { message: 'ok' } });
    });

    await page.goto('/dashboard/koordinator/validasi-proposal');
    const proposals = page.getByRole('checkbox', { name: /Pilih proposal/ });
    await expect(proposals).toHaveCount(1);
    await proposals.check();
    await page.getByRole('button', { name: 'Setujui terpilih' }).click();
    const dialog = page.getByRole('dialog', { name: 'Setujui 1 proposal?' });
    await dialog.getByRole('button', { name: 'Setujui', exact: true }).click();
    await expect(dialog).toBeHidden();
    expect(requests).toEqual([{
      mahasiswa_id: mockProposals[0].id,
      status: 'approved',
      catatan: '',
      enrollment_id: mockProposals[0].enrollment_id || null,
    }]);
  });

  test('Koordinator dashboard: metric strip without deltas and Contoh data caption on static chart', async ({ page }) => {
    await setupMockRole(page, 'koordinator');
    await page.goto('/dashboard/koordinator');
    await waitForPageReady(page);

    const strip = page.locator('[data-testid="koordinator-metric-strip"]');
    await expect(strip).toBeVisible();
    await expect(strip).toContainText('14');
    await expect(strip).toContainText('Total Proposal');
    await expect(page.locator('body')).toContainText('Contoh data');
    await expect(page.locator('body')).not.toContainText(/Theme: Catppuccin Mocha/i);
  });

  test('Jadwal Sidang: 4 fieldset/legend groups, data-testid, Field bindings, and >= 12px constraint text', async ({ page }) => {
    await setupMockRole(page, 'koordinator');
    await page.goto('/dashboard/koordinator/jadwal-sidang');
    await waitForPageReady(page);

    await page.getByRole('button', { name: /Jadwalkan/i }).first().click();

    const form = page.locator('form[data-testid="jadwal-sidang-form"]');
    await expect(form).toBeVisible();

    const legends = form.locator('fieldset > legend');
    await expect(legends).toHaveCount(4);
    await expect(legends.nth(0)).toHaveText('Sidang');
    await expect(legends.nth(1)).toHaveText('Ruang dan Waktu');
    await expect(legends.nth(2)).toHaveText('Penguji');
    await expect(legends.nth(3)).toHaveText('Catatan');

    // Field bindings + unchanged field names
    const tanggalLabel = form.locator('label:has-text("Tanggal")');
    const tanggalInput = form.locator('input[name="tanggal"]');
    expect(await tanggalLabel.getAttribute('for')).toBe(await tanggalInput.getAttribute('id'));

    const waktuLabel = form.locator('label:has-text("Waktu")');
    const waktuInput = form.locator('input[name="waktu"]');
    expect(await waktuLabel.getAttribute('for')).toBe(await waktuInput.getAttribute('id'));

    const ruanganLabel = form.locator('label:has-text("Ruangan")');
    const ruanganInput = form.locator('input[name="ruangan"]');
    expect(await ruanganLabel.getAttribute('for')).toBe(await ruanganInput.getAttribute('id'));

    // Constraint helper text visible and >= 12px
    const helperText = form.locator('fieldset', { hasText: 'Catatan' }).locator('p').first();
    await expect(helperText).toContainText(/bimbingan minimal 8 sesi/i);
    const fontSize = await helperText.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    expect(fontSize).toBeGreaterThanOrEqual(12);
  });

  test('Jadwal Sidang sends one request by kelompok ID for a two-member project', async ({ page }) => {
    await setupMockRole(page, 'koordinator');
    const requests = [];
    await page.route(/\/api\/koordinator\/sidang\/schedule$/, async (route) => {
      requests.push(route.request().postDataJSON());
      await route.fulfill({ status: 201, json: { message: 'Sidang kelompok berhasil dijadwalkan' } });
    });
    await page.goto('/dashboard/koordinator/jadwal-sidang');
    await page.getByRole('button', { name: /Jadwalkan/i }).first().click();
    const form = page.getByTestId('jadwal-sidang-form');
    await form.getByRole('combobox', { name: 'Mahasiswa / Kelompok' }).click();
    await page.getByRole('option', { name: /Kelompok Proyek Cloud Native.*Anggota Pertama.*Anggota Kedua/ }).click();
    await form.getByLabel('Tanggal').fill('2026-12-21');
    await form.getByLabel('Waktu').fill('11:00');
    await form.getByLabel('Ruangan').fill('Lab 1');
    await form.getByRole('combobox', { name: 'Penguji Utama' }).click();
    await page.getByRole('option', { name: /Siti Nurhayati/ }).click();
    await form.getByRole('button', { name: 'Jadwalkan', exact: true }).click();
    await expect(form).toBeHidden();

    expect(requests).toEqual([{
      kelompok_id: 'KLP001', jadwal_id: 'JDW001', penguji_id: '11',
      tanggal: '2026-12-21', waktu: '11:00:00', ruangan: 'Lab 1',
    }]);
  });

  test('Assign Pembimbing preselects the proposed lecturer for a group and submits an explicit override', async ({ page }) => {
    await setupMockRole(page, 'koordinator');
    await page.route(/\/api\/koordinator\/mahasiswa$/, (route) => route.fulfill({ json: [{
      id: 'MHS1', nama: 'Anggota Mandiri', npm: '12345',
      kelompok_id: 'KLP1', kelompok_nama: 'Kelompok Mandiri', track: 'proyek3',
      anggota: [{ id: 'MHS1', nama: 'Anggota Mandiri', npm: '12345' }],
      status_proposal: 'approved', dosen_id: null,
      usulan_dosen_id: '10', usulan_dosen_nama: ACADEMIC_DOSEN_NAME,
    }] }));
    const requests = [];
    await page.route(/\/api\/koordinator\/assign-dosen$/, async (route) => {
      requests.push(route.request().postDataJSON());
      await route.fulfill({ json: { message: 'Berhasil' } });
    });

    await page.goto('/dashboard/koordinator/approve-pembimbing');
    const row = page.getByRole('row').filter({ hasText: 'Kelompok Mandiri' });
    await expect(row).toContainText('Anggota Mandiri');
    await row.getByRole('button', { name: 'Assign' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Kelompok Mandiri');
    const select = dialog.getByRole('combobox', { name: 'Dosen Pembimbing', exact: true });
    await expect(select).toHaveText(ACADEMIC_DOSEN_NAME);
    expect(requests).toHaveLength(0);

    await select.click();
    await page.getByRole('option', { name: /Siti Nurhayati/ }).click();
    await dialog.getByRole('button', { name: 'Tugaskan' }).click();
    await expect(dialog).toBeHidden();
    expect(requests).toEqual([{
      mahasiswa_id: 'MHS1', dosen_id: '11', dosen_id_2: null, enrollment_id: null,
    }]);
  });

  test('Assign Pembimbing leaves the dropdown empty when a proposed lecturer is inactive', async ({ page }) => {
    await setupMockRole(page, 'koordinator');
    await page.route(/\/api\/koordinator\/mahasiswa$/, (route) => route.fulfill({ json: [{
      id: 'MHS1', nama: 'Mahasiswa Uji', npm: '12345', track: 'internship1',
      status_proposal: 'approved', dosen_id: null,
      usulan_dosen_id: 10, usulan_dosen_nama: ACADEMIC_DOSEN_NAME,
    }] }));
    await page.route(/\/api\/koordinator\/dosen$/, (route) => route.fulfill({
      json: mockDosenList.map((dosen) => ({ ...dosen, is_active: dosen.id === 10 ? 0 : 1 })),
    }));

    await page.goto('/dashboard/koordinator/approve-pembimbing');
    await page.getByRole('button', { name: 'Assign' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('combobox', { name: 'Dosen Pembimbing', exact: true })).toHaveText(/Pilih Dosen/);
    await expect(dialog.getByRole('combobox', { name: 'Dosen Pembimbing Kedua', exact: true }))
      .toHaveText('Pilih pembimbing kedua');
  });

  test('Koordinator pages: Table stackOnMobile with data-label, StatusBadge, Field bindings, and visible search labels', async ({ page }) => {
    await setupMockRole(page, 'koordinator');

    const tablePages = [
      { path: '/dashboard/koordinator/kelola-periode', expectedLabel: 'Nama Periode' },
      { path: '/dashboard/koordinator/validasi-proposal', expectedLabel: 'Judul Proposal' },
      { path: '/dashboard/koordinator/approve-pembimbing', expectedLabel: 'Mahasiswa / Kelompok' },
      { path: '/dashboard/koordinator/daftar-mahasiswa', expectedLabel: 'Mahasiswa', searchLabel: 'Cari mahasiswa' },
      { path: '/dashboard/koordinator/revisi-monitoring', expectedLabel: 'Judul Proyek' },
    ];

    for (const item of tablePages) {
      await page.goto(item.path);
      await waitForPageReady(page);

      const table = page.locator('table');
      await expect(table).toBeVisible();
      await expect(table).toHaveClass(/table-stack/);
      await expect(
        table.locator(`tbody tr:first-child td[data-label="${item.expectedLabel}"]`)
      ).toBeVisible();
      await expect(table.locator('[data-slot="status-badge"]').first()).toBeVisible();

      if (item.searchLabel) {
        const searchLabel = page.locator(`label:has-text("${item.searchLabel}")`);
        const searchInput = page.locator('input[name="search"]');
        await expect(searchLabel).toBeVisible();
        expect(await searchLabel.getAttribute('for')).toBe(await searchInput.getAttribute('id'));
      }
    }

    // Verify kelola-periode dialog Field bindings
    await page.goto('/dashboard/koordinator/kelola-periode');
    await waitForPageReady(page);
    await page.getByRole('button', { name: /Buat Periode/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const namaLabel = dialog.locator('label:has-text("Nama Periode")');
    const namaInput = dialog.locator('input[name="nama"]');
    expect(await namaLabel.getAttribute('for')).toBe(await namaInput.getAttribute('id'));
  });

  test('Kaprodi pages: oversight wording, kelola-koordinator role="group", and monitoring aria-valuenow progressbars', async ({ page }) => {
    await setupMockRole(page, 'kaprodi');

    // Kaprodi dashboard oversight wording
    await page.goto('/dashboard/kaprodi');
    await waitForPageReady(page);
    await expect(page.locator('h1[data-testid="dashboard-title"]')).toContainText(/Monitoring|Rekap/i);

    // daftar-dosen visible search label & Table stackOnMobile
    await page.goto('/dashboard/kaprodi/daftar-dosen');
    await waitForPageReady(page);
    await expect(page.locator('h1[data-testid="dashboard-title"]')).toContainText(/Rekap & Daftar Dosen/i);
    const dosenSearchLabel = page.locator('label:has-text("Cari dosen")');
    const dosenSearchInput = page.locator('input[name="search"]');
    await expect(dosenSearchLabel).toBeVisible();
    expect(await dosenSearchLabel.getAttribute('for')).toBe(await dosenSearchInput.getAttribute('id'));
    await expect(page.locator('table')).toHaveClass(/table-stack/);

    // kelola-koordinator: labelled role="group" semester toggles + visible search label
    await page.goto('/dashboard/kaprodi/kelola-koordinator');
    await waitForPageReady(page);
    await expect(page.locator('h1[data-testid="dashboard-title"]')).toContainText(/Validasi Akhir|Kelola/i);
    const koorSearchLabel = page.locator('label:has-text("Cari dosen")');
    const koorSearchInput = page.locator('input[name="search"]');
    await expect(koorSearchLabel).toBeVisible();
    expect(await koorSearchLabel.getAttribute('for')).toBe(await koorSearchInput.getAttribute('id'));

    const semesterGroup = page.getByRole('group', { name: new RegExp(`Pilih semester koordinator untuk ${ACADEMIC_DOSEN_NAME}`, 'i') });
    await expect(semesterGroup).toBeVisible();
    const sem3Btn = semesterGroup.getByRole('button', { name: /Proyek 2 \(Semester 3\)/i });
    await expect(sem3Btn).toHaveAttribute('aria-pressed', 'true');
    await sem3Btn.click();
    await expect(sem3Btn).toHaveAttribute('aria-pressed', 'false');

    // monitoring: progress bars expose role="progressbar", aria-valuenow, aria-valuemin=0, aria-valuemax=100
    await page.goto('/dashboard/kaprodi/monitoring');
    await waitForPageReady(page);
    await expect(page.locator('h1[data-testid="dashboard-title"]')).toContainText(/Monitoring Progres Mahasiswa Prodi/i);

    const progressBars = page.getByRole('progressbar');
    await expect(progressBars).toHaveCount(6);
    const firstBar = progressBars.first();
    await expect(firstBar).toHaveAttribute('aria-valuemin', '0');
    await expect(firstBar).toHaveAttribute('aria-valuemax', '100');
    await expect(firstBar).toHaveAttribute('aria-valuenow', '13'); // 4/32 = 12.5 -> 13%

    // Empty state oversight wording check
    await setupMockRole(page, 'kaprodi', { emptyMode: true });
    await page.goto('/dashboard/kaprodi/monitoring');
    await waitForPageReady(page);
    await expect(page.locator('[data-slot="empty-state"]')).toContainText(/dipantau/i);
  });

  test('320 px zero horizontal overflow across Koordinator and Kaprodi routes', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });

    const koordinatorRoutes = [
      '/dashboard/koordinator',
      '/dashboard/koordinator/kelola-periode',
      '/dashboard/koordinator/validasi-proposal',
      '/dashboard/koordinator/approve-pembimbing',
      '/dashboard/koordinator/daftar-mahasiswa',
      '/dashboard/koordinator/rekap-mahasiswa',
      '/dashboard/koordinator/jadwal-sidang',
      '/dashboard/koordinator/revisi-monitoring',
    ];

    await setupMockRole(page, 'koordinator');
    for (const route of koordinatorRoutes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await waitForPageReady(page);
      await checkNoHorizontalOverflow(page);
    }

    const kaprodiRoutes = [
      '/dashboard/kaprodi',
      '/dashboard/kaprodi/daftar-dosen',
      '/dashboard/kaprodi/kelola-koordinator',
      '/dashboard/kaprodi/monitoring',
      '/dashboard/kaprodi/daftar-mahasiswa',
    ];

    await setupMockRole(page, 'kaprodi');
    for (const route of kaprodiRoutes) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await waitForPageReady(page);
      await checkNoHorizontalOverflow(page);
    }
  });
});
