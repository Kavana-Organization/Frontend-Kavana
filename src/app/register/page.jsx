'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useMemo, useRef, useEffect } from 'react';
import {
  Eye,
  EyeOff,
  ArrowLeft,
  ArrowRight,
  UserPlus,
  Check,
  X as XIcon,
  ShieldCheck,
  RotateCcw,
  LoaderCircle,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from '@/lib/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Field } from '@/components/ui/field';
import {
  AuthEditorialShell,
  authInputClass,
  authInputErrorClass,
  authPrimaryPillButtonClass,
} from '@/components/auth/auth-editorial-shell';
import { authAPI } from '@/lib/api';
import { trackAuthEvent, trackAuthPageView } from '@/lib/auth-tracker';
import {
  validateRegisterEmail,
  validateNPM,
  validateWhatsApp,
  validatePassword,
} from '@/lib/validators';
import { cn } from '@/lib/utils';

const registerSchema = z
  .object({
    nama: z
      .string()
      .trim()
      .min(1, 'Nama lengkap wajib diisi')
      .min(3, 'Nama minimal 3 karakter'),
    npm: z
      .string()
      .trim()
      .min(1, 'NPM wajib diisi')
      .refine(validateNPM, 'NPM harus berupa angka'),
    angkatan: z.string().min(1, 'Pilih angkatan'),
    jalur: z.enum(['regular', 'rpl']),
    email: z
      .string()
      .trim()
      .superRefine((value, context) => {
        const result = validateRegisterEmail(value);
        if (!result.valid) {
          context.addIssue({ code: 'custom', message: result.error });
        }
      }),
    whatsapp: z
      .string()
      .trim()
      .min(1, 'Nomor WhatsApp wajib diisi')
      .refine(validateWhatsApp, 'Format nomor tidak valid (contoh: 08123456789)'),
    password: z
      .string()
      .min(1, 'Password wajib diisi')
      .refine(
        (value) => validatePassword(value).isValid,
        'Password belum memenuhi persyaratan'
      ),
    confirmPassword: z.string().min(1, 'Konfirmasi password wajib diisi'),
    terms: z
      .boolean()
      .refine(Boolean, 'Anda harus menyetujui syarat dan ketentuan'),
  })
  .superRefine(({ password, confirmPassword }, context) => {
    if (password !== confirmPassword) {
      context.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'Password tidak cocok',
      });
    }
  });

function OTPInput({ value, onChange, disabled }) {
  const inputRefs = useRef([]);

  const handleChange = (i, e) => {
    const val = e.target.value;
    if (!/^\d*$/.test(val)) return;
    const newOtp = value.split('');
    newOtp[i] = val.slice(-1);
    const joined = newOtp.join('');
    onChange(joined);
    if (val && i < 5) inputRefs.current[i + 1]?.focus();
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'Backspace' && !value[i] && i > 0) {
      inputRefs.current[i - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, 6);
    onChange(pasted.padEnd(6, ''));
    inputRefs.current[Math.min(pasted.length, 5)]?.focus();
  };

  return (
    <div className="flex justify-center gap-2">
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={(el) => (inputRefs.current[i] = el)}
          type="text"
          name={`otp-${i}`}
          inputMode="numeric"
          maxLength={1}
          value={value[i] || ''}
          onChange={(e) => handleChange(i, e)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={i === 0 ? handlePaste : undefined}
          disabled={disabled}
          aria-label={`Digit OTP ${i + 1}`}
          autoComplete="one-time-code"
          className="h-12 w-11 rounded-lg border border-[var(--auth-rule)] bg-[var(--auth-sunken)] text-center font-mono text-xl font-semibold tabular-nums text-[var(--auth-ink)] transition-colors focus:border-[var(--auth-link)] focus:bg-[var(--auth-paper)] focus:outline-none focus:ring-1 focus:ring-[var(--auth-link)] disabled:opacity-50"
        />
      ))}
    </div>
  );
}

function getAngkatanOptions() {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const newestAngkatan = currentMonth >= 10 ? currentYear : currentYear - 1;
  const options = [];
  for (let year = newestAngkatan; year >= newestAngkatan - 3; year--) {
    options.push(year.toString());
  }
  return options;
}

const registerShowcaseItems = [
  {
    title: 'Tahap 01–02 · Registrasi & Pemilihan Track',
    description:
      'Verifikasi email melalui OTP 6 digit lalu pilih jalur Proyek 1–3 atau Internship 1–2 sesuai semester.',
  },
  {
    title: 'Tahap 03–04 · Pengajuan Proposal & Penetapan Pembimbing',
    description:
      'Unggah berkas proposal dan bukti administrasi untuk divalidasi oleh Koordinator Program Studi.',
  },
  {
    title: 'Tahap 05–08 · Logbook 8 Sesi QR, Sidang, & Revisi',
    description:
      'Catat konsultasi mingguan berparaf QR dosen hingga memenuhi syarat minimal 8 sesi maju sidang.',
  },
];

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const {
    register,
    handleSubmit: handleFormSubmit,
    setError,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      nama: '',
      npm: '',
      angkatan: '',
      jalur: 'regular',
      email: '',
      whatsapp: '',
      password: '',
      confirmPassword: '',
      terms: false,
    },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  });
  const formData = watch();

  const [step, setStep] = useState('form');
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(0);

  const angkatanOptions = useMemo(() => getAngkatanOptions(), []);
  const passwordCheck = useMemo(
    () => validatePassword(formData.password),
    [formData.password]
  );

  useEffect(() => {
    trackAuthPageView('register');
  }, []);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleSubmit = async (data) => {
    const identifier = data.email.trim() || data.npm.trim();
    void trackAuthEvent('register_attempt', {
      identifier,
      auth_stage: 'request_otp',
    });

    setLoading(true);
    try {
      const result = await authAPI.requestRegisterOTP({
        nama: data.nama.trim(),
        npm: data.npm.trim(),
        angkatan: parseInt(data.angkatan),
        jalur: data.jalur,
        email: data.email.trim(),
        no_wa: data.whatsapp.trim(),
        password: data.password,
      });

      if (result.ok) {
        void trackAuthEvent('register_otp_sent', {
          identifier,
          auth_stage: 'request_otp',
        });
        toast.success('Kode OTP telah dikirim ke email Anda!');
        setCountdown(result.data.expires_in || 300);
        setStep('otp');
      } else {
        void trackAuthEvent('register_failed', {
          identifier,
          auth_stage: 'request_otp',
          failure_reason: result.error || `HTTP ${result.status || 'unknown'}`,
        });
        const errorLower = (result.error || '').toLowerCase();
        if (
          errorLower.includes('email') &&
          (errorLower.includes('sudah') || errorLower.includes('already'))
        ) {
          setError('email', { type: 'server', message: 'Email sudah terdaftar' });
          toast.error('Email sudah terdaftar');
        } else if (
          errorLower.includes('npm') &&
          (errorLower.includes('sudah') || errorLower.includes('already'))
        ) {
          setError('npm', { type: 'server', message: 'NPM sudah terdaftar' });
          toast.error('NPM sudah terdaftar');
        } else {
          toast.error(result.error || 'Gagal mengirim OTP. Silakan coba lagi.');
        }
      }
    } catch (err) {
      console.error('Registration OTP error:', err);
      void trackAuthEvent('register_failed', {
        identifier,
        auth_stage: 'request_otp',
        failure_reason: 'network_error',
      });
      toast.error('Tidak dapat terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  const handleInvalidSubmit = (formErrors) => {
    if (formErrors.confirmPassword?.message === 'Password tidak cocok') {
      toast.error('Konfirmasi password tidak sesuai.');
      return;
    }
    toast.error('Mohon lengkapi data pendaftaran yang masih belum valid.');
  };

  const handleVerifyOTP = async (e) => {
    e?.preventDefault();
    if (otp.length < 6) {
      toast.error('Masukkan 6 digit kode OTP');
      return;
    }

    setLoading(true);
    const identifier = formData.email.trim() || formData.npm.trim();
    void trackAuthEvent('register_attempt', {
      identifier,
      auth_stage: 'verify_otp',
    });

    try {
      const result = await authAPI.verifyRegisterOTP(formData.email.trim(), otp);
      if (result.ok) {
        void trackAuthEvent('register_success', {
          identifier,
          auth_stage: 'verify_otp',
        });
        toast.success('Registrasi berhasil!');
        setStep('success');
      } else {
        void trackAuthEvent('register_failed', {
          identifier,
          auth_stage: 'verify_otp',
          failure_reason:
            result.error ||
            result.data?.message ||
            `HTTP ${result.status || 'unknown'}`,
        });
        toast.error(result.error || result.data?.message || 'Kode OTP tidak valid');
      }
    } catch {
      void trackAuthEvent('register_failed', {
        identifier,
        auth_stage: 'verify_otp',
        failure_reason: 'network_error',
      });
      toast.error('Tidak dapat terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setOtp('');
    setLoading(true);
    const identifier = formData.email.trim() || formData.npm.trim();
    try {
      const result = await authAPI.requestRegisterOTP({
        nama: formData.nama.trim(),
        npm: formData.npm.trim(),
        angkatan: parseInt(formData.angkatan),
        jalur: formData.jalur,
        email: formData.email.trim(),
        no_wa: formData.whatsapp.trim(),
        password: formData.password,
      });
      if (result.ok) {
        void trackAuthEvent('register_otp_resend', {
          identifier,
          auth_stage: 'resend_otp',
        });
        toast.success('Kode OTP baru telah dikirim!');
        setCountdown(result.data.expires_in || 300);
      } else {
        void trackAuthEvent('register_failed', {
          identifier,
          auth_stage: 'resend_otp',
          failure_reason: result.error || `HTTP ${result.status || 'unknown'}`,
        });
        toast.error(result.error || 'Gagal mengirim ulang OTP');
      }
    } catch {
      void trackAuthEvent('register_failed', {
        identifier,
        auth_stage: 'resend_otp',
        failure_reason: 'network_error',
      });
      toast.error('Tidak dapat terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (s) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  const PasswordReq = ({ met, text }) => (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-medium',
        met ? 'text-[var(--auth-good)]' : 'text-[var(--auth-muted)]'
      )}
    >
      {met ? <Check className="h-3 w-3" /> : <XIcon className="h-3 w-3" />}
      {text}
    </span>
  );

  const stepVariants = {
    initial: { opacity: 0, x: 16 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -16 },
  };

  return (
    <MotionConfig reducedMotion="user">
      <AuthEditorialShell
        backHref="/"
        backLabel="Kembali ke Beranda"
        showcaseTitleLead="Daftarkan akun mahasiswa"
        showcaseTitleHighlight="untuk memulai alur 8 tahap."
        showcaseDescription="Akun mahasiswa D4 Teknik Informatika ULBI menghubungkan pengajuan track, validasi proposal, pencatatan logbook bimbingan QR, hingga pendaftaran sidang dalam satu identitas."
        showcaseItems={registerShowcaseItems}
        formMaxWidthClass="max-w-[510px]"
        gridColsClass="lg:grid-cols-[1.04fr_510px]"
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
        >
          <Card className="rounded-xl border border-[var(--auth-rule)] bg-[var(--auth-paper)] shadow-none">
            <CardHeader className="space-y-1.5 px-5 pb-2 pt-6 sm:px-7">
              <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[var(--auth-lilac)] px-3 py-1 text-[11px] font-semibold text-[var(--auth-link)]">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[var(--auth-good)]"
                />
                <span>
                  {step === 'success'
                    ? 'Tahap 01 Selesai'
                    : step === 'otp'
                      ? 'Verifikasi OTP Email'
                      : 'Registrasi Mahasiswa D4TI'}
                </span>
              </div>

              <CardTitle className="pt-1 text-2xl font-semibold tracking-tight text-[var(--auth-ink)]">
                <h1 className="leading-tight">
                  {step === 'success'
                    ? 'Registrasi Berhasil'
                    : step === 'otp'
                      ? 'Verifikasi Email'
                      : 'Daftar Akun Baru'}
                </h1>
              </CardTitle>

              <CardDescription className="text-xs leading-relaxed text-[var(--auth-muted)]">
                {step === 'success'
                  ? 'Akun akademik Anda telah aktif dan siap digunakan.'
                  : step === 'otp'
                    ? `Masukkan kode 6 digit yang dikirim ke ${formData.email}`
                    : 'Lengkapi identitas akademik berikut untuk mulai menggunakan sistem bimbingan Kavana.'}
              </CardDescription>
            </CardHeader>

            <CardContent className="px-5 pb-6 pt-3 sm:px-7">
              <AnimatePresence mode="wait">
                {step === 'form' && (
                  <motion.form
                    key="form"
                    {...stepVariants}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleFormSubmit(handleSubmit, handleInvalidSubmit)}
                    noValidate
                    className="space-y-4"
                  >
                    <Field id="nama" label="Nama Lengkap" error={errors.nama?.message}>
                      <Input
                        id="nama"
                        placeholder="Masukkan nama lengkap sesuai SIAKAD"
                        {...register('nama')}
                        className={cn(authInputClass, errors.nama && authInputErrorClass)}
                        autoComplete="name"
                      />
                    </Field>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field id="npm" label="NPM" error={errors.npm?.message}>
                        <Input
                          id="npm"
                          placeholder="121400088"
                          inputMode="numeric"
                          {...register('npm')}
                          className={cn(
                            authInputClass,
                            'font-mono tabular-nums',
                            errors.npm && authInputErrorClass
                          )}
                        />
                      </Field>

                      <Field id="angkatan" label="Angkatan" error={errors.angkatan?.message}>
                        {(a11y) => (
                          <Select
                            value={formData.angkatan}
                            onValueChange={(value) =>
                              setValue('angkatan', value, {
                                shouldDirty: true,
                                shouldValidate: true,
                              })
                            }
                          >
                            <SelectTrigger
                              id={a11y.id}
                              aria-describedby={a11y['aria-describedby']}
                              aria-invalid={a11y['aria-invalid']}
                              className={cn(
                                authInputClass,
                                'w-full font-mono tabular-nums',
                                errors.angkatan && authInputErrorClass
                              )}
                            >
                              <SelectValue placeholder="Pilih angkatan" />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl border border-[var(--auth-rule)] bg-[var(--auth-paper)] text-[var(--auth-ink)]">
                              {angkatanOptions.map((year) => (
                                <SelectItem key={year} value={year}>
                                  {year}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </Field>
                    </div>

                    <Field
                      id="jalur"
                      label="Jalur Mahasiswa"
                      hint="Mahasiswa reguler mengikuti semester berjalan; mahasiswa RPL memilih track sesuai ketetapan prodi."
                    >
                      {(a11y) => (
                        <Select
                          value={formData.jalur}
                          onValueChange={(value) =>
                            setValue('jalur', value, {
                              shouldDirty: true,
                              shouldValidate: true,
                            })
                          }
                        >
                          <SelectTrigger
                            id={a11y.id}
                            aria-describedby={a11y['aria-describedby']}
                            aria-invalid={a11y['aria-invalid']}
                            className={cn(authInputClass, 'w-full')}
                          >
                            <SelectValue placeholder="Pilih jalur" />
                          </SelectTrigger>
                          <SelectContent className="rounded-xl border border-[var(--auth-rule)] bg-[var(--auth-paper)] text-[var(--auth-ink)]">
                            <SelectItem value="regular">Regular</SelectItem>
                            <SelectItem value="rpl">RPL</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    </Field>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field id="email" label="Email" error={errors.email?.message}>
                        <Input
                          id="email"
                          type="email"
                          placeholder="nama@std.ulbi.ac.id"
                          {...register('email')}
                          className={cn(authInputClass, errors.email && authInputErrorClass)}
                          autoComplete="email"
                        />
                      </Field>

                      <Field
                        id="whatsapp"
                        label="Nomor WhatsApp"
                        error={errors.whatsapp?.message}
                      >
                        <Input
                          id="whatsapp"
                          placeholder="081234567890"
                          inputMode="tel"
                          {...register('whatsapp')}
                          className={cn(
                            authInputClass,
                            'font-mono tabular-nums',
                            errors.whatsapp && authInputErrorClass
                          )}
                          autoComplete="tel"
                        />
                      </Field>
                    </div>

                    <Field
                      id="password"
                      label="Password"
                      error={errors.password?.message}
                    >
                      {(a11y) => (
                        <div>
                          <div className="relative">
                            <Input
                              {...a11y}
                              type={showPassword ? 'text' : 'password'}
                              placeholder="Minimal 8 karakter"
                              {...register('password')}
                              className={cn(
                                authInputClass,
                                'pr-11',
                                errors.password && authInputErrorClass
                              )}
                              autoComplete="new-password"
                            />
                            <button
                              type="button"
                              className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[var(--auth-muted)] transition-colors hover:text-[var(--auth-ink)] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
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
                          {formData.password && (
                            <div className="mt-2 flex flex-wrap gap-3">
                              <PasswordReq
                                met={passwordCheck.length}
                                text="8+ karakter"
                              />
                              <PasswordReq
                                met={passwordCheck.uppercase}
                                text="Huruf besar"
                              />
                              <PasswordReq
                                met={passwordCheck.number}
                                text="Angka"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </Field>

                    <Field
                      id="confirmPassword"
                      label="Konfirmasi Password"
                      error={errors.confirmPassword?.message}
                    >
                      {(a11y) => (
                        <div className="relative">
                          <Input
                            {...a11y}
                            type={showConfirmPassword ? 'text' : 'password'}
                            placeholder="Ulangi password"
                            {...register('confirmPassword')}
                            className={cn(
                              authInputClass,
                              'pr-11',
                              errors.confirmPassword && authInputErrorClass
                            )}
                            autoComplete="new-password"
                          />
                          <button
                            type="button"
                            className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[var(--auth-muted)] transition-colors hover:text-[var(--auth-ink)] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                            aria-label={
                              showConfirmPassword
                                ? 'Sembunyikan konfirmasi'
                                : 'Tampilkan konfirmasi'
                            }
                            onClick={() => setShowConfirmPassword((prev) => !prev)}
                          >
                            {showConfirmPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      )}
                    </Field>

                    <div className="space-y-1">
                      <div
                        className={cn(
                          'flex items-start gap-3 rounded-lg border bg-[var(--auth-sunken)] p-3.5',
                          errors.terms
                            ? 'border-[var(--auth-danger)]'
                            : 'border-[var(--auth-rule)]'
                        )}
                      >
                        <Checkbox
                          id="terms"
                          checked={formData.terms}
                          onCheckedChange={(checked) =>
                            setValue('terms', checked === true, {
                              shouldDirty: true,
                              shouldValidate: true,
                            })
                          }
                          className="mt-0.5 border-[var(--auth-rule)] data-[state=checked]:border-[var(--auth-accent)] data-[state=checked]:bg-[var(--auth-accent)] data-[state=checked]:text-[var(--auth-accent-ink)]"
                        />
                        <label
                          htmlFor="terms"
                          className="inline-block text-xs leading-relaxed text-[var(--auth-body)] [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:py-1"
                        >
                          Saya menyetujui{' '}
                          <Link
                            href="/syarat-layanan"
                            style={{ display: 'inline' }}
                            className="font-semibold text-[var(--auth-link)] underline underline-offset-4 hover:text-[var(--auth-ink)]"
                          >
                            syarat dan ketentuan
                          </Link>{' '}
                          serta{' '}
                          <Link
                            href="/kebijakan-privasi"
                            style={{ display: 'inline' }}
                            className="font-semibold text-[var(--auth-link)] underline underline-offset-4 hover:text-[var(--auth-ink)]"
                          >
                            kebijakan privasi
                          </Link>{' '}
                          platform Kavana.
                        </label>
                      </div>
                      {errors.terms?.message && (
                        <p
                          role="alert"
                          className="text-xs font-medium text-[var(--auth-danger)]"
                        >
                          {errors.terms?.message}
                        </p>
                      )}
                    </div>

                    <Button
                      type="submit"
                      className={authPrimaryPillButtonClass}
                      disabled={loading}
                    >
                      {loading ? (
                        <span className="flex items-center gap-2">
                          <LoaderCircle className="h-4 w-4 animate-spin" />
                          Mengirim OTP...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <UserPlus className="h-4 w-4" />
                          Daftar Akun
                          <ArrowRight className="h-4 w-4" />
                        </span>
                      )}
                    </Button>
                  </motion.form>
                )}

                {step === 'otp' && (
                  <motion.form
                    key="otp"
                    {...stepVariants}
                    transition={{ duration: 0.2 }}
                    onSubmit={handleVerifyOTP}
                  >
                    <div className="space-y-5">
                      {countdown > 0 && (
                        <p className="text-center font-mono text-xs font-semibold tabular-nums text-[var(--auth-link)]">
                          Masa berlaku kode: {formatTime(countdown)}
                        </p>
                      )}

                      <OTPInput value={otp} onChange={setOtp} disabled={loading} />

                      <div className="text-center">
                        <button
                          type="button"
                          onClick={handleResend}
                          disabled={loading || countdown > 240}
                          className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[var(--auth-muted)] transition-colors hover:bg-[var(--auth-sunken)] hover:text-[var(--auth-ink)] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Kirim ulang kode
                        </button>
                      </div>

                      <Button
                        type="submit"
                        disabled={loading || otp.length < 6}
                        className={authPrimaryPillButtonClass}
                      >
                        {loading ? (
                          <span className="flex items-center gap-2">
                            <LoaderCircle className="h-4 w-4 animate-spin" />
                            Memverifikasi...
                          </span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4" />
                            Verifikasi dan Daftar
                          </span>
                        )}
                      </Button>

                      <button
                        type="button"
                        onClick={() => {
                          setStep('form');
                          setOtp('');
                        }}
                        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-[var(--auth-rule)] bg-[var(--auth-sunken)] px-4 text-xs font-semibold text-[var(--auth-body)] transition-colors hover:bg-[var(--auth-lilac)] hover:text-[var(--auth-ink)]"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        Kembali ke form pendaftaran
                      </button>
                    </div>
                  </motion.form>
                )}

                {step === 'success' && (
                  <motion.div
                    key="success"
                    {...stepVariants}
                    transition={{ duration: 0.2 }}
                  >
                    <div className="space-y-5 text-center">
                      <div className="flex justify-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--auth-rule)] bg-[var(--auth-good-soft)]">
                          <CheckCircle2 className="h-8 w-8 text-[var(--auth-good)]" />
                        </div>
                      </div>
                      <p className="text-sm leading-relaxed text-[var(--auth-body)]">
                        Akun mahasiswa berhasil diverifikasi. Silakan masuk untuk mulai memilih track dan mengajukan proposal bimbingan.
                      </p>
                      <Button
                        onClick={() => router.push('/login')}
                        className={authPrimaryPillButtonClass}
                      >
                        Lanjut ke Login
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {step === 'form' && (
                <>
                  <div className="my-5 flex items-center gap-3">
                    <div className="h-px flex-1 bg-[var(--auth-rule)]" />
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--auth-muted)]">
                      sudah punya akun
                    </span>
                    <div className="h-px flex-1 bg-[var(--auth-rule)]" />
                  </div>

                  <p className="rounded-lg border border-[var(--auth-rule)] bg-[var(--auth-sunken)] p-3.5 text-center text-xs leading-relaxed text-[var(--auth-body)]">
                    Sudah terdaftar di Kavana?{' '}
                    <Link
                      href="/login"
                      style={{ display: 'inline' }}
                      className="font-semibold text-[var(--auth-link)] underline underline-offset-4 transition-colors hover:text-[var(--auth-ink)]"
                    >
                      Masuk ke akun Anda
                    </Link>
                    .
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </AuthEditorialShell>
    </MotionConfig>
  );
}
