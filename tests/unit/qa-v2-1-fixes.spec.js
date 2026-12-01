const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '../..');

test.describe('QA v2.1 Remediations — Structural & Unit Contracts', () => {
  test('INC-018: /dashboard/developer/layout.jsx enforces AuthGuard allowedRoles for developer only', () => {
    const layoutPath = path.join(ROOT, 'src/app/dashboard/developer/layout.jsx');
    expect(fs.existsSync(layoutPath)).toBe(true);
    const source = fs.readFileSync(layoutPath, 'utf8');
    expect(source).toContain('AuthGuard');
    expect(source).toContain("'developer'");
    expect(source).toMatch(/allowedRoles=\{(?:DEVELOPER_ROLES|\['developer'\])\}/);
  });

  test('INC-017 & INC-022: kelola-periode exposes repeat_access_scope and drops Angkatan placeholder', () => {
    const pagePath = path.join(ROOT, 'src/app/dashboard/koordinator/kelola-periode/page.jsx');
    const source = fs.readFileSync(pagePath, 'utf8');
    expect(source).toContain('repeat_access_scope');
    expect(source).toContain('cross_jalur_allowed');
    expect(source).not.toContain('Proyek 1 Angkatan 24');
  });

  test('INC-021: getRegisterAngkatanOptions returns 8 academic cohorts for senior students and register page wires it', async () => {
    const { REGISTER_ANGKATAN_SPAN, getRegisterAngkatanOptions } = await import('../../src/lib/angkatan.js');
    expect(REGISTER_ANGKATAN_SPAN).toBe(8);
    expect(getRegisterAngkatanOptions(new Date('2026-12-01'))).toEqual([
      '2026',
      '2025',
      '2024',
      '2023',
      '2022',
      '2021',
      '2020',
      '2019',
    ]);
    expect(getRegisterAngkatanOptions(new Date('2026-05-15'))).toEqual([
      '2025',
      '2024',
      '2023',
      '2022',
      '2021',
      '2020',
      '2019',
      '2018',
    ]);

    const registerPagePath = path.join(ROOT, 'src/app/register/page.jsx');
    const registerSource = fs.readFileSync(registerPagePath, 'utf8');
    expect(registerSource).toContain('getRegisterAngkatanOptions');
    expect(registerSource).not.toContain('newestAngkatan - 3');
  });

  test('INC-012: login/page.jsx drops zod, @hookform/resolvers, react-hook-form, and framer-motion while preserving form contracts', () => {
    const loginPagePath = path.join(ROOT, 'src/app/login/page.jsx');
    const loginSource = fs.readFileSync(loginPagePath, 'utf8');

    expect(loginSource).not.toMatch(/from\s+['"]zod['"]/);
    expect(loginSource).not.toContain('@hookform/resolvers');
    expect(loginSource).not.toContain('react-hook-form');
    expect(loginSource).not.toContain('framer-motion');

    for (const testId of [
      'login-email',
      'login-password',
      'login-submit',
      'developer-device-section',
      'turnstile-fallback',
    ]) {
      expect(loginSource).toContain(`data-testid="${testId}"`);
    }
    expect(loginSource).toContain('name="identifier"');
    expect(loginSource).toContain('name="password"');
    expect(loginSource).toContain('Email atau NPM wajib diisi');
    expect(loginSource).toContain('Masukkan email yang valid atau NPM (angka)');
    expect(loginSource).toContain('Password wajib diisi');
  });

  test('INC-012: kaprodi/page.jsx lazy-loads kaprodi-angkatan-chart via next/dynamic and next.config.mjs enables optimizePackageImports', () => {
    const kaprodiPagePath = path.join(ROOT, 'src/app/dashboard/kaprodi/page.jsx');
    const kaprodiSource = fs.readFileSync(kaprodiPagePath, 'utf8');

    expect(kaprodiSource).not.toMatch(/from\s+['"]recharts['"]/);
    expect(kaprodiSource).toContain("from 'next/dynamic'");
    expect(kaprodiSource).toContain('./kaprodi-angkatan-chart');
    expect(kaprodiSource).toContain('ssr: false');
    expect(kaprodiSource).toContain('data-testid="kaprodi-cohort-companion-table"');

    const chartPath = path.join(ROOT, 'src/app/dashboard/kaprodi/kaprodi-angkatan-chart.jsx');
    expect(fs.existsSync(chartPath)).toBe(true);
    const chartSource = fs.readFileSync(chartPath, 'utf8');
    expect(chartSource).toContain('export default function KaprodiAngkatanChart');
    expect(chartSource).toContain('ResponsiveContainer');
    expect(chartSource).toContain('BarChart');

    const nextConfigPath = path.join(ROOT, 'next.config.mjs');
    const nextConfigSource = fs.readFileSync(nextConfigPath, 'utf8');
    expect(nextConfigSource).toContain('optimizePackageImports');
    expect(nextConfigSource).toContain('lucide-react');
    expect(nextConfigSource).toContain('recharts');
    expect(nextConfigSource).toContain('framer-motion');
  });
});
