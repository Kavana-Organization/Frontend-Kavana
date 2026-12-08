'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useRef, useCallback, useEffect } from 'react';
import { Eye, EyeOff, LogIn, ShieldCheck, KeyRound, ArrowRight } from 'lucide-react';
import Script from 'next/script';
import { toast } from '@/lib/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field } from '@/components/ui/field';
import {
  AuthEditorialShell,
  authInputClass,
  authInputErrorClass,
  authPrimaryPillButtonClass,
} from '@/components/auth/auth-editorial-shell';
import { authAPI } from '@/lib/api';
import { trackAuthEvent, trackAuthPageView } from '@/lib/auth-tracker';
import { useAuthStore } from '@/store/auth-store';
import { validateEmail, validateNPM } from '@/lib/validators';
import { ROLE_DASHBOARD_ROUTE } from '@/lib/constants';
import { cn } from '@/lib/utils';

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || '';

function validateLoginIdentifier(rawValue) {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) {
    return 'Email atau NPM wajib diisi';
  }
  if (!validateEmail(trimmed) && !validateNPM(trimmed)) {
    return 'Masukkan email yang valid atau NPM (angka)';
  }
  return '';
}

function validateLoginPassword(rawValue) {
  if (!String(rawValue ?? '')) {
    return 'Password wajib diisi';
  }
  return '';
}

function validateLoginValues(values) {
  return {
    identifier: validateLoginIdentifier(values.identifier),
    password: validateLoginPassword(values.password),
  };
}

const loginHighlights = [
  {
    title: 'Logbook Bimbingan Tervalidasi QR',
    description:
      'Setiap sesi konsultasi mingguan tercatat berurutan hingga syarat minimal 8 sesi ACC terpenuhi.',
  },
  {
    title: 'Status Proposal, Laporan, & Sidang Satu Pintu',
    description:
      'Pantau persetujuan proposal, naskah laporan akhir, jadwal ruang sidang, hingga revisi pascasidang.',
  },
  {
    title: 'Ruang Kerja Sesuai Peran Akademik',
    description:
      'Antarmuka langsung menyesuaikan peran Mahasiswa, Dosen Pembimbing, Penguji, Koordinator, atau Kaprodi.',
  },
];

export default function LoginPage() {
  const router = useRouter();
  const { login: storeLogin, setUser } = useAuthStore();
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [values, setValues] = useState({ identifier: '', password: '' });
  const [touched, setTouched] = useState({ identifier: false, password: false });
  const [fieldErrors, setFieldErrors] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  // Pesan sesi berakhir (mis. logout otomatis karena tidak ada aktivitas).
  // Dibaca dari alamat, bukan useSearchParams, agar tidak perlu Suspense.
  const [pesanSesi, setPesanSesi] = useState('');

  useEffect(() => {
    try {
      const alasan = new URLSearchParams(window.location.search).get('reason');
      if (alasan === 'idle') {
        setPesanSesi('Sesi berakhir karena tidak ada aktivitas. Silakan masuk kembali.');
      } else if (alasan === 'expired') {
        setPesanSesi('Sesi Anda sudah berakhir. Silakan masuk kembali.');
      }
    } catch {
      // alamat tidak terbaca: tidak ada pesan
    }
  }, []);

  const handleFieldChange = (field) => (event) => {
    const nextValue = event.target.value;
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
    setFieldErrors((prev) => ({
      ...prev,
      [field]: touched[field]
        ? field === 'identifier'
          ? validateLoginIdentifier(nextValue)
          : validateLoginPassword(nextValue)
        : '',
    }));
  };

  const handleFieldBlur = (field) => (event) => {
    const currentValue = event?.target?.value ?? values[field];
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
    const nextError =
      field === 'identifier'
        ? validateLoginIdentifier(currentValue)
        : validateLoginPassword(currentValue);
    if (nextError) {
      setFieldErrors((prev) => ({ ...prev, [field]: nextError }));
    }
  };

  // Turnstile state
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileScriptLoaded, setTurnstileScriptLoaded] = useState(false);
  const turnstileContainerRef = useRef(null);
  const turnstileWidgetId = useRef(null);

  useEffect(() => {
    trackAuthPageView('login');
  }, []);

  // Render the Turnstile widget once the script is loaded
  const renderTurnstile = useCallback(() => {
    if (
      !window.turnstile ||
      !turnstileContainerRef.current ||
      !TURNSTILE_SITE_KEY ||
      turnstileWidgetId.current !== null
    ) {
      return;
    }

    turnstileWidgetId.current = window.turnstile.render(turnstileContainerRef.current, {
      sitekey: TURNSTILE_SITE_KEY,
      theme: 'auto',
      appearance: 'always',
      size: 'normal',
      callback: (token) => {
        setTurnstileToken(token);
        setErrors((prev) => {
          const next = { ...prev };
          delete next.turnstile;
          return next;
        });
      },
      'expired-callback': () => {
        setTurnstileToken('');
      },
      'error-callback': () => {
        setTurnstileToken('');
        setErrors((prev) => ({
          ...prev,
          turnstile: 'Verifikasi gagal. Silakan coba lagi.',
        }));
      },
    });
  }, []);

  useEffect(() => {
    if (turnstileScriptLoaded) {
      renderTurnstile();
    }
  }, [turnstileScriptLoaded, renderTurnstile]);

  // Clean up widget on unmount
  useEffect(() => {
    return () => {
      if (turnstileWidgetId.current !== null && window.turnstile) {
        try {
          window.turnstile.remove(turnstileWidgetId.current);
        } catch (_) {
          /* ignore */
        }
        turnstileWidgetId.current = null;
      }
    };
  }, []);

  const resetTurnstile = useCallback(() => {
    if (turnstileWidgetId.current !== null && window.turnstile) {
      window.turnstile.reset(turnstileWidgetId.current);
      setTurnstileToken('');
    }
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setTouched({ identifier: true, password: true });
    const validationErrors = validateLoginValues(values);
    setFieldErrors(validationErrors);
    if (validationErrors.identifier || validationErrors.password) {
      const firstInvalidId = validationErrors.identifier ? 'identifier' : 'password';
      document.getElementById(firstInvalidId)?.focus();
      return;
    }

    if (TURNSTILE_SITE_KEY && !turnstileToken) {
      setErrors((prev) => ({
        ...prev,
        turnstile: 'Selesaikan verifikasi keamanan terlebih dahulu',
      }));
      return;
    }

    const identifier = values.identifier.trim();
    const { password } = values;
    void trackAuthEvent('login_attempt', {
      identifier,
      auth_stage: 'submit',
    });

    setLoading(true);
    try {
      const result = await authAPI.login(
        identifier,
        password,
        turnstileToken || undefined
      );

      if (result.ok) {
        void trackAuthEvent('login_success', {
          identifier,
          auth_stage: 'submit',
        });

        storeLogin(
          result.data.token,
          result.data.role,
          result.data.user_id,
          result.data.roles || []
        );
        setUser({
          nama: result.data.nama,
          email: result.data.email,
          roles: result.data.roles,
        });

        toast.success('Login berhasil! Mengalihkan...');

        const role = result.data.role || 'mahasiswa';
        if (result.data.must_change_password) {
          toast.info('Ganti password awal Anda dulu sebelum memakai menu lain.');
          setTimeout(() => {
            router.push('/dashboard/profile?ganti-password=1');
          }, 500);
          return;
        }

        const dashboardUrl =
          ROLE_DASHBOARD_ROUTE[role] || ROLE_DASHBOARD_ROUTE.mahasiswa;

        setTimeout(() => {
          router.push(dashboardUrl);
        }, 500);
      } else {
        void trackAuthEvent('login_failed', {
          identifier,
          auth_stage: 'submit',
          failure_reason: result.error || `HTTP ${result.status || 'unknown'}`,
        });

        resetTurnstile();

        if (result.status === 403) {
          const isDeveloperDeviceError = /developer|device|token/i.test(
            result.error || ''
          );
          if (isDeveloperDeviceError) {
            setFieldErrors((prev) => ({
              ...prev,
              identifier:
                result.error || 'Device belum diizinkan untuk akun developer',
            }));
            toast.error(
              result.error || 'Device belum diizinkan untuk akun developer'
            );
          } else {
            setErrors((prev) => ({
              ...prev,
              turnstile:
                result.error ||
                'Verifikasi keamanan gagal. Silakan coba lagi.',
            }));
            toast.error(result.error || 'Verifikasi keamanan gagal');
          }
        } else if (result.status === 401) {
          setFieldErrors((prev) => ({
            ...prev,
            password: 'Email/NPM atau password salah',
          }));
          toast.error('Email/NPM atau password salah');
        } else if (result.status === 404) {
          setFieldErrors((prev) => ({
            ...prev,
            identifier: 'Akun tidak ditemukan',
          }));
          toast.error('Akun tidak ditemukan');
        } else {
          toast.error(result.error || 'Login gagal. Silakan coba lagi.');
        }
      }
    } catch (err) {
      console.error('Login error:', err);
      void trackAuthEvent('login_failed', {
        identifier,
        auth_stage: 'submit',
        failure_reason: 'network_error',
      });
      resetTurnstile();
      toast.error(
        'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthEditorialShell
      backHref="/"
      backLabel="Kembali ke Beranda"
      showcaseTitleLead="Masuk ke ruang kerja bimbingan"
      showcaseTitleHighlight="D4 Teknik Informatika ULBI."
      showcaseDescription="Kelola pengajuan proposal, catatan konsultasi mingguan, laporan akhir, penjadwalan sidang, hingga revisi pascasidang dalam satu portal akademik terpadu."
      showcaseItems={loginHighlights}
      formMaxWidthClass="max-w-[430px]"
      gridColsClass="lg:grid-cols-[1.08fr_430px]"
    >
      {TURNSTILE_SITE_KEY && (
        <Script
          src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
          strategy="afterInteractive"
          onLoad={() => {
            setTurnstileScriptLoaded(true);
            renderTurnstile();
          }}
          onReady={() => {
            setTurnstileScriptLoaded(true);
            renderTurnstile();
          }}
          onError={() => {
            setErrors((prev) => ({
              ...prev,
              turnstile:
                'Captcha Cloudflare gagal dimuat. Periksa koneksi atau ad blocker.',
            }));
          }}
        />
      )}

      <div>
        <Card className="rounded-xl border border-[var(--auth-rule)] bg-[var(--auth-paper)] shadow-none">
          <CardHeader className="space-y-1.5 px-5 pb-2 pt-6 sm:px-7">
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--auth-lilac)] px-3 py-1 text-[11px] font-semibold text-[var(--auth-link)]">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[var(--auth-good)]"
              />
              <span>Akses Sivitas Akademika</span>
            </div>
            <CardTitle className="pt-1 text-2xl font-semibold tracking-tight text-[var(--auth-ink)]">
              <h1 className="leading-tight">Masuk ke Kavana</h1>
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed text-[var(--auth-muted)]">
              Gunakan email institusi atau NPM untuk masuk ke portal sesuai peran Anda.
            </CardDescription>
          </CardHeader>

          {pesanSesi && (
            <div
              role="status"
              data-testid="login-session-notice"
              className="mx-5 mb-1 rounded-lg border border-[var(--line)] bg-[var(--surface-sunken)] px-3 py-2 text-xs text-[var(--text-body)] sm:mx-7"
            >
              {pesanSesi}
            </div>
          )}

          <CardContent className="px-5 pb-6 pt-3 sm:px-7">
            <form
              onSubmit={handleSubmit}
              className="space-y-4"
              noValidate
            >
              <Field
                id="identifier"
                label="Email atau NPM"
                error={fieldErrors.identifier || errors.identifier}
              >
                <Input
                  id="identifier"
                  name="identifier"
                  data-testid="login-email"
                  type="text"
                  placeholder="contoh@ulbi.ac.id atau 121400088"
                  value={values.identifier}
                  onChange={handleFieldChange('identifier')}
                  onBlur={handleFieldBlur('identifier')}
                  className={cn(
                    authInputClass,
                    (fieldErrors.identifier || errors.identifier) &&
                      authInputErrorClass
                  )}
                  autoComplete="username"
                />
              </Field>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="password"
                    className="text-sm font-medium text-[var(--auth-ink)]"
                  >
                    Password
                  </label>
                  <Link
                    href="/forgot-password"
                    className="inline-flex items-center text-xs font-semibold text-[var(--auth-link)] transition-colors hover:underline [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                  >
                    Lupa password?
                  </Link>
                </div>
                <Field
                  id="password"
                  error={fieldErrors.password || errors.password}
                >
                  {(a11y) => (
                    <div className="relative">
                      <Input
                        {...a11y}
                        name="password"
                        data-testid="login-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Masukkan password"
                        value={values.password}
                        onChange={handleFieldChange('password')}
                        onBlur={handleFieldBlur('password')}
                        className={cn(
                          authInputClass,
                          'pr-11',
                          (fieldErrors.password || errors.password) &&
                            authInputErrorClass
                        )}
                        autoComplete="current-password"
                      />
                      <button
                        type="button"
                        className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-[var(--auth-muted)] transition-colors hover:text-[var(--auth-ink)] [@media(pointer:coarse)]:right-0.5 [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
                        aria-label={
                          showPassword
                            ? 'Sembunyikan password'
                            : 'Tampilkan password'
                        }
                        onClick={() => setShowPassword((prev) => !prev)}
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  )}
                </Field>
              </div>

              {/* Developer Device Section (always visible on desktop and mobile) */}
              <div
                data-testid="developer-device-section"
                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--auth-rule)] bg-[var(--auth-sunken)] px-3.5 py-2.5 text-xs text-[var(--auth-body)]"
              >
                <span className="inline-flex items-center gap-2 font-medium text-[var(--auth-ink)]">
                  <KeyRound className="h-4 w-4 shrink-0 text-[var(--auth-link)]" />
                  Device developer
                </span>
                <span className="text-right font-medium text-[var(--auth-muted)]">
                  Device lock aktif
                </span>
              </div>

              {/* Cloudflare Turnstile Widget */}
              <div className="space-y-1.5">
                <span className="flex items-center gap-2 text-sm font-medium text-[var(--auth-ink)]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--auth-link)]" />
                  Verifikasi Keamanan
                </span>

                <div
                  className={cn(
                    'rounded-lg border bg-[var(--auth-sunken)] px-3 py-2.5',
                    errors.turnstile
                      ? 'border-[var(--auth-danger)]'
                      : 'border-[var(--auth-rule)]'
                  )}
                >
                  {TURNSTILE_SITE_KEY ? (
                    <>
                      <div
                        ref={turnstileContainerRef}
                        id="turnstile-widget"
                        className="flex min-h-[74px] items-center justify-center"
                      />
                      {!turnstileScriptLoaded && (
                        <p className="text-center text-xs text-[var(--auth-muted)]">
                          Memuat verifikasi Cloudflare...
                        </p>
                      )}
                      <p className="mt-1.5 text-center text-[10px] uppercase tracking-wider text-[var(--auth-muted)]">
                        Dilindungi oleh Cloudflare Turnstile
                      </p>
                    </>
                  ) : (
                    <div
                      data-testid="turnstile-fallback"
                      aria-live="polite"
                      className="flex items-center justify-center gap-2 py-2 text-center text-xs text-[var(--auth-muted)]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[var(--auth-muted)]" />
                      <span>
                        Verifikasi keamanan belum tersedia. Muat ulang halaman atau hubungi admin.
                      </span>
                    </div>
                  )}
                </div>
                {errors.turnstile && (
                  <p
                    role="alert"
                    className="text-center text-xs font-medium text-[var(--auth-danger)]"
                  >
                    {errors.turnstile}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                data-testid="login-submit"
                className={authPrimaryPillButtonClass}
                disabled={loading || (TURNSTILE_SITE_KEY && !turnstileToken)}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-current/30 border-t-current" />
                    Masuk...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <LogIn className="h-4 w-4" />
                    Masuk Sistem
                    <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[var(--auth-rule)]" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--auth-muted)]">
                mahasiswa baru
              </span>
              <div className="h-px flex-1 bg-[var(--auth-rule)]" />
            </div>

            <p className="rounded-lg border border-[var(--auth-rule)] bg-[var(--auth-sunken)] p-3.5 text-center text-xs leading-relaxed text-[var(--auth-body)]">
              Belum memiliki akun mahasiswa?{' '}
              <Link
                href="/register"
                style={{ display: 'inline' }}
                className="font-semibold text-[var(--auth-link)] underline underline-offset-4 transition-colors hover:text-[var(--auth-ink)]"
              >
                Daftar sekarang
              </Link>{' '}
              untuk memulai pengajuan track dan proposal.
            </p>
          </CardContent>
        </Card>
      </div>
    </AuthEditorialShell>
  );
}
