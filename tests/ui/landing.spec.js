const { test, expect } = require('@playwright/test');
const { expectNoCriticalPageError, expectNoHorizontalOverflow } = require('../helpers/ui');

const loginEntryLocator = (page) =>
  page
    .getByRole('link', { name: /masuk|login/i })
    .or(page.getByRole('button', { name: /masuk|login/i }))
    .first();

test.describe('Landing page', () => {
  test('landing page can be opened and shows Kavana entry points', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('body')).toContainText(/kavana/i);
    await expectNoCriticalPageError(page);

    await expect(loginEntryLocator(page)).toBeVisible();
  });

  test('can navigate to login page from public page', async ({ page }) => {
    await page.goto('/');

    await loginEntryLocator(page).click();

    await expect(page).toHaveURL(/login/);
    await expect(page.getByLabel(/email atau npm/i)).toBeVisible();
  });

  test('renders hero with headline, two CTAs, and real product screenshot', async ({ page }) => {
    await page.goto('/');

    // Hero headline
    const headline = page.getByRole('heading', {
      name: /proposal, bimbingan, sidang, dan revisi d4 teknik informatika dalam satu alur/i,
    });
    await expect(headline).toBeVisible();

    // Two CTAs
    const registerCta = page.getByRole('link', { name: /daftar akun/i }).first();
    await expect(registerCta).toBeVisible();
    await expect(registerCta).toHaveAttribute('href', '/register');

    const loginCta = page.getByRole('link', { name: /masuk sistem/i }).first();
    await expect(loginCta).toBeVisible();
    await expect(loginCta).toHaveAttribute('href', '/login');

    // Real product screenshot
    const heroImage = page.locator('img[src*="mahasiswa.png"]').first();
    await expect(heroImage).toBeVisible();
  });

  test('renders horizontal academic pipeline with 8 stages and acting roles', async ({ page }) => {
    await page.goto('/');

    const pipelineSection = page.locator('#alur');
    await expect(pipelineSection).toBeVisible();

    const expectedStages = [
      { stage: /registrasi/i, role: /mahasiswa/i },
      { stage: /track/i, role: /mahasiswa/i },
      { stage: /proposal/i, role: /mahasiswa/i },
      { stage: /validasi/i, role: /pengelola prodi/i },
      { stage: /bimbingan 8 sesi/i, role: /mahasiswa & dosen/i },
      { stage: /laporan/i, role: /mahasiswa & dosen/i },
      { stage: /sidang/i, role: /penguji & koordinator/i },
      { stage: /revisi/i, role: /mahasiswa & dosen/i },
    ];

    for (const item of expectedStages) {
      await expect(pipelineSection.getByRole('heading', { name: item.stage })).toBeVisible();
      await expect(pipelineSection.getByText(item.role).first()).toBeVisible();
    }
  });

  test('renders role tabs with screenshots and 4 concrete capabilities each', async ({ page }) => {
    await page.goto('/');

    const peranSection = page.locator('#peran');
    await expect(peranSection).toBeVisible();

    // Tab 1: Mahasiswa (active by default)
    await expect(peranSection.getByRole('tab', { name: /mahasiswa/i })).toBeVisible();
    const mahasiswaTabPanel = peranSection.getByRole('tabpanel');
    await expect(mahasiswaTabPanel.locator('img[src*="mahasiswa.png"]')).toBeVisible();
    const mahasiswaCaps = mahasiswaTabPanel.locator('li');
    await expect(mahasiswaCaps).toHaveCount(4);

    // Tab 2: Dosen
    const dosenTab = peranSection.getByRole('tab', { name: /^dosen/i });
    await dosenTab.click();
    await expect(dosenTab).toHaveAttribute('data-state', 'active');
    await expect(mahasiswaTabPanel.locator('img[src*="dosen.png"]')).toBeVisible();
    const dosenCaps = mahasiswaTabPanel.locator('li');
    await expect(dosenCaps).toHaveCount(4);

    // Tab 3: Pengelola Prodi
    const pengelolaTab = peranSection.getByRole('tab', { name: /pengelola prodi/i });
    await pengelolaTab.click();
    await expect(pengelolaTab).toHaveAttribute('data-state', 'active');
    await expect(mahasiswaTabPanel.locator('img[src*="koordinator.png"]')).toBeVisible();
    const pengelolaCaps = mahasiswaTabPanel.locator('li');
    await expect(pengelolaCaps).toHaveCount(4);
  });

  test('renders FAQ teaser with link to /faq-sistem', async ({ page }) => {
    await page.goto('/');

    const faqSection = page.locator('#faq');
    await expect(faqSection).toBeVisible();

    const faqLink = faqSection.getByRole('link', { name: /faq sistem/i });
    await expect(faqLink).toBeVisible();
    await expect(faqLink).toHaveAttribute('href', '/faq-sistem');
  });

  test('renders footer with CAMPUS_CONTACT and public resource links', async ({ page }) => {
    await page.goto('/');

    const footer = page.locator('footer#kontak');
    await expect(footer).toBeVisible();

    // Campus contact details
    await expect(footer).toContainText(/Jl\. Sariasih/i);
    await expect(footer).toContainText(/support@kavana\.my\.id/i);
    await expect(footer).toContainText(/\+62 851 7993 5117/i);

    // Resource links
    const expectedLinks = [
      { text: /panduan pengguna/i, href: '/panduan-pengguna' },
      { text: /faq sistem/i, href: '/faq-sistem' },
      { text: /kebijakan privasi/i, href: '/kebijakan-privasi' },
      { text: /syarat layanan/i, href: '/syarat-layanan' },
      { text: /luaran proyek 1/i, href: '/luaran-proyek-1' },
      { text: /luaran proyek 2/i, href: '/luaran-proyek-2' },
      { text: /luaran proyek 3/i, href: '/luaran-proyek-3' },
    ];

    for (const item of expectedLinks) {
      const link = footer.getByRole('link', { name: item.text });
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('href', item.href);
    }
  });

  test('ResourcePageShell provides back link to / and 72ch document layout', async ({ page }) => {
    await page.goto('/panduan-pengguna');

    const backLink = page.getByRole('link', { name: /kembali ke beranda/i });
    await expect(backLink).toBeVisible();
    await expect(backLink).toHaveAttribute('href', '/');

    const mainContainer = page.locator('main.max-w-\\[72ch\\]');
    await expect(mainContainer).toBeVisible();
  });

  test('Teal Treasury interactive widgets: 3D hero dashboard tabs, eligibility simulator slider, cohort stepper, and giant wordmark', async ({
    page,
  }) => {
    await page.goto('/');

    // 1. Hero 3D bezel dashboard interactive views
    const heroDash = page.getByTestId('ttl-hero-dashboard');
    await expect(heroDash).toBeVisible();
    await expect(heroDash).toContainText(/Ringkasan Progres Bimbingan/i);

    await heroDash.locator('button:visible', { hasText: /Simulasi Logbook/i }).first().click();
    await expect(heroDash).toContainText(/Simulasi Pengajuan & Persetujuan Logbook/i);

    await heroDash.locator('button:visible', { hasText: /Riwayat Aktivitas/i }).first().click();
    await expect(heroDash).toContainText(/Riwayat Aktivitas Akademik/i);

    // 2. Simulator Kelayakan Sidang inside #alur
    const simulator = page.getByTestId('ttl-eligibility-simulator');
    await expect(simulator).toBeVisible();
    await expect(simulator).toContainText(/8 Sesi Tercatat/i);

    // 3. Cohort comparison stepper inside #luaran
    const stepper = page.getByTestId('ttl-cohort-stepper');
    await expect(stepper).toBeVisible();
    await expect(stepper.locator('output')).toHaveText('6');
    await stepper.getByRole('button', { name: /Tambah jumlah kelompok/i }).click();
    await expect(stepper.locator('output')).toHaveText('7');

    // 4. Giant rising footer wordmark KAVANA
    await expect(page.getByTestId('ttl-footer-wordmark')).toContainText('KAVANA');
  });

  test('horizontal pinned timeline prevents card overlap on desktop and navbar/edge clipping on mobile', async ({
    page,
  }) => {
    await page.goto('/');

    const navLogin = page.locator('.ttl-nav-login').first();
    await expect(navLogin).toBeVisible();
    const loginBox = await navLogin.boundingBox();
    expect(loginBox).not.toBeNull();
    // Single-line pill height check (never wraps to 2 lines)
    expect(loginBox.height).toBeLessThanOrEqual(44);

    const pipelineSection = page.locator('#alur');
    // Jump instantly to #alur top so smooth-scroll animation does not shift scrub x mid-measurement
    await pipelineSection.evaluate((el) => {
      window.scrollTo({ top: el.offsetTop, behavior: 'instant' });
    });

    // Verify top row items never overlap horizontally (measured at the same scroll frame)
    const topStages = [/registrasi/i, /proposal/i, /bimbingan 8 sesi/i, /sidang/i];
    let prevTopRight = -Infinity;
    for (const stagePattern of topStages) {
      const heading = pipelineSection.getByRole('heading', { name: stagePattern });
      const box = await heading.boundingBox();
      expect(box).not.toBeNull();
      expect(box.x).toBeGreaterThanOrEqual(prevTopRight);
      prevTopRight = box.x + box.width;
    }

    // Verify bottom row items never overlap horizontally
    const bottomStages = [/track/i, /validasi/i, /laporan/i, /revisi/i];
    let prevBottomRight = -Infinity;
    for (const stagePattern of bottomStages) {
      const heading = pipelineSection.getByRole('heading', { name: stagePattern });
      const box = await heading.boundingBox();
      expect(box).not.toBeNull();
      expect(box.x).toBeGreaterThanOrEqual(prevBottomRight);
      prevBottomRight = box.x + box.width;
    }

    // Verify sticky timeline container sits strictly below sticky navbar (never clipped by header)
    const navBox = await page.locator('header.ttl-nav').boundingBox();
    const tahap01Badge = pipelineSection.getByText(/Tahap 01/i).first();
    const badgeBox = await tahap01Badge.boundingBox();
    expect(navBox).not.toBeNull();
    expect(badgeBox).not.toBeNull();
    expect(badgeBox.y).toBeGreaterThanOrEqual(navBox.y + navBox.height - 1);
  });
});
