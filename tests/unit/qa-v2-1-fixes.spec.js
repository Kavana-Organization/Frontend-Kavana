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
});
