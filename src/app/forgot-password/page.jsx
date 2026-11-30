'use client';

import { useRouter } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import {
  Mail,
  ArrowLeft,
  ArrowRight,
  KeyRound,
  ShieldCheck,
  Eye,
  EyeOff,
  RotateCcw,
  CheckCircle2,
  LoaderCircle,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from '@/lib/alert';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import {
  AuthEditorialShell,
  authInputClass,
  authPrimaryPillButtonClass,
} from '@/components/auth/auth-editorial-shell';
import { authAPI } from '@/lib/api';
import { cn } from '@/lib/utils';

function StepIndicator({ current, steps }) {
  return (
    <div className="mb-6 flex items-center justify-center gap-2">
      {steps.map((label, i) => (
        <div key={label} className="flex items-center gap-2">
          <div
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-colors',
              i < current
                ? 'border border-[var(--auth-good)] bg-[var(--auth-good-soft)] text-[var(--auth-good)]'
                : i === current
                  ? 'border border-[var(--auth-link)] bg-[var(--auth-lilac)] text-[var(--auth-link)]'
                  : 'border border-[var(--auth-rule)] bg-[var(--auth-sunken)] text-[var(--auth-muted)]'
            )}
          >
            {i < current ? '✓' : i + 1}
          </div>
          {i < steps.length - 1 && (
            <div
              className={cn(
                'h-0.5 w-8 rounded-full transition-colors',
                i < current ? 'bg-[var(--auth-good)]' : 'bg-[var(--auth-rule)]'
              )}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function OTPInput({ value, onChange, disabled }) {
  const inputRefs = useRef([]);

  const handleChange = (i, e) => {
    const val = e.target.value;
    if (!/^\d*$/.test(val)) return;

    const newOtp = value.split('');
    newOtp[i] = val.slice(-1);
    const joined = newOtp.join('');
    onChange(joined);

    if (val && i < 5) {
      inputRefs.current[i + 1]?.focus();
    }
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
    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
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

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState(0); // 0: email, 1: OTP, 2: new password, 3: success
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [resetToken, setResetToken] = useState('');

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => setCountdown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleRequestOTP = async (e) => {
    e?.preventDefault();
    if (!email.trim()) {
      toast.error('Email wajib diisi');
      return;
    }

    setLoading(true);
    try {
      const res = await authAPI.requestOTP(email.trim());
      if (res.ok) {
        toast.success('Kode OTP telah dikirim ke email Anda!');
        setCountdown(res.data.expires_in || 300);
        setStep(1);
      } else {
        toast.error(res.error || res.data?.message || 'Gagal mengirim OTP');
      }
    } catch {
      toast.error('Tidak dapat terhubung ke server');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e?.preventDefault();
    if (otp.length < 6) {
      toast.error('Masukkan 6 digit kode OTP');
      return;
    }

    setLoading(true);
    try {
      const res = await authAPI.verifyOTP(email.trim(), otp);
      if (res.ok) {
        toast.success('Kode OTP berhasil diverifikasi!');
        setResetToken(res.data.reset_token);
        setStep(2);
      } else {
        toast.error(res.error || res.data?.message || 'Kode OTP tidak valid');
      }
    } catch {
      toast.error('Tidak dapat terhubung ke server');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e?.preventDefault();
    if (!newPassword) {
      toast.error('Password baru wajib diisi');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password minimal 6 karakter');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Konfirmasi password tidak cocok');
      return;
    }

    setLoading(true);
    try {
      const res = await authAPI.resetPassword(resetToken, newPassword);
      if (res.ok) {
        toast.success('Password berhasil direset!');
        setStep(3);
      } else {
        toast.error(
          res.error || res.data?.message || 'Gagal mereset password'
        );
      }
    } catch {
      toast.error('Tidak dapat terhubung ke server');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setOtp('');
    await handleRequestOTP();
  };

  const formatTime = (s) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  const stepVariants = {
    initial: { opacity: 0, x: 16 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -16 },
  };

  return (
    <AuthEditorialShell
      backHref="/login"
      backLabel="Kembali ke Login"
      hideShowcase
      formMaxWidthClass="max-w-[430px]"
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <Card className="rounded-xl border border-[var(--auth-rule)] bg-[var(--auth-paper)] shadow-none">
          <CardContent className="px-5 pb-7 pt-6 sm:px-7">
            <div className="mb-4 flex justify-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--auth-rule)] bg-[var(--auth-lilac)] text-[var(--auth-link)]">
                <KeyRound className="h-5 w-5" />
              </div>
            </div>

            <h1 className="mb-1.5 text-center text-2xl font-semibold tracking-tight text-[var(--auth-ink)]">
              {step === 3 ? 'Password Berhasil Direset!' : 'Lupa Password'}
            </h1>
            <p className="mb-5 text-center text-xs leading-relaxed text-[var(--auth-muted)]">
              {step === 0 && 'Masukkan email untuk menerima kode verifikasi.'}
              {step === 1 && 'Masukkan kode 6 digit yang dikirim ke email Anda.'}
              {step === 2 && 'Buat password baru untuk akun Anda.'}
              {step === 3 && 'Silakan login dengan password baru Anda.'}
            </p>

            {step < 3 && (
              <StepIndicator
                current={step}
                steps={['Email', 'OTP', 'Password']}
              />
            )}

            <AnimatePresence mode="wait">
              {step === 0 && (
                <motion.form
                  key="step0"
                  {...stepVariants}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleRequestOTP}
                >
                  <div className="space-y-4">
                    <Field id="email" label="Email">
                      {(a11y) => (
                        <div className="relative">
                          <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--auth-muted)]" />
                          <Input
                            {...a11y}
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="nama@ulbi.ac.id"
                            className={cn(authInputClass, 'pl-10')}
                            autoFocus
                          />
                        </div>
                      )}
                    </Field>
                    <Button
                      type="submit"
                      disabled={loading || !email.trim()}
                      className={authPrimaryPillButtonClass}
                    >
                      {loading ? (
                        <span className="flex items-center gap-2">
                          <LoaderCircle className="h-4 w-4 animate-spin" />
                          Mengirim...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          Kirim Kode OTP <ArrowRight className="h-4 w-4" />
                        </span>
                      )}
                    </Button>
                  </div>
                </motion.form>
              )}

              {step === 1 && (
                <motion.form
                  key="step1"
                  {...stepVariants}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleVerifyOTP}
                >
                  <div className="space-y-5">
                    <div className="text-center">
                      <p className="text-xs text-[var(--auth-muted)]">
                        Dikirim ke{' '}
                        <span className="font-semibold text-[var(--auth-link)]">
                          {email}
                        </span>
                      </p>
                      {countdown > 0 && (
                        <p className="mt-1 font-mono text-xs font-semibold tabular-nums text-[var(--auth-link)]">
                          Berlaku: {formatTime(countdown)}
                        </p>
                      )}
                    </div>

                    <OTPInput value={otp} onChange={setOtp} disabled={loading} />

                    <div className="text-center">
                      <button
                        type="button"
                        onClick={handleResend}
                        disabled={loading || countdown > 240}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-xs font-medium text-[var(--auth-muted)] transition-colors hover:bg-[var(--auth-sunken)] hover:text-[var(--auth-ink)] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Kirim ulang kode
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
                          <ShieldCheck className="h-4 w-4" /> Verifikasi OTP
                        </span>
                      )}
                    </Button>

                    <button
                      type="button"
                      onClick={() => {
                        setStep(0);
                        setOtp('');
                      }}
                      className="flex min-h-11 w-full items-center justify-center gap-1.5 rounded-full border border-[var(--auth-rule)] bg-[var(--auth-sunken)] px-4 text-xs font-semibold text-[var(--auth-body)] transition-colors hover:bg-[var(--auth-lilac)] hover:text-[var(--auth-ink)]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Ganti email
                    </button>
                  </div>
                </motion.form>
              )}

              {step === 2 && (
                <motion.form
                  key="step2"
                  {...stepVariants}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleResetPassword}
                >
                  <div className="space-y-4">
                    <Field id="newPassword" label="Password Baru">
                      {(a11y) => (
                        <div className="relative">
                          <Input
                            {...a11y}
                            type={showPw ? 'text' : 'password'}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Minimal 6 karakter"
                            className={cn(authInputClass, 'pr-11')}
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => setShowPw(!showPw)}
                            className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[var(--auth-muted)] transition-colors hover:text-[var(--auth-ink)] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
                            aria-label={
                              showPw
                                ? 'Sembunyikan password'
                                : 'Tampilkan password'
                            }
                          >
                            {showPw ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      )}
                    </Field>

                    <Field id="confirmPassword" label="Konfirmasi Password">
                      <Input
                        id="confirmPassword"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Ulangi password baru"
                        className={authInputClass}
                      />
                    </Field>

                    {newPassword && (
                      <div className="text-xs font-medium">
                        {newPassword.length < 6 ? (
                          <span className="text-[var(--auth-danger)]">
                            Minimal 6 karakter
                          </span>
                        ) : newPassword.length < 10 ? (
                          <span className="text-[var(--auth-link)]">
                            Kekuatan password: Cukup kuat
                          </span>
                        ) : (
                          <span className="text-[var(--auth-good)]">
                            Kekuatan password: Kuat
                          </span>
                        )}
                        {confirmPassword && newPassword !== confirmPassword && (
                          <span className="ml-3 text-[var(--auth-danger)]">
                            Password belum cocok
                          </span>
                        )}
                      </div>
                    )}

                    <Button
                      type="submit"
                      disabled={
                        loading ||
                        !newPassword ||
                        newPassword !== confirmPassword
                      }
                      className={authPrimaryPillButtonClass}
                    >
                      {loading ? (
                        <span className="flex items-center gap-2">
                          <LoaderCircle className="h-4 w-4 animate-spin" />
                          Menyimpan...
                        </span>
                      ) : (
                        <span className="flex items-center gap-2">
                          <KeyRound className="h-4 w-4" /> Reset Password
                        </span>
                      )}
                    </Button>
                  </div>
                </motion.form>
              )}

              {step === 3 && (
                <motion.div
                  key="step3"
                  {...stepVariants}
                  transition={{ duration: 0.2 }}
                >
                  <div className="space-y-5 text-center">
                    <div className="flex justify-center">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[var(--auth-rule)] bg-[var(--auth-good-soft)]">
                        <CheckCircle2 className="h-8 w-8 text-[var(--auth-good)]" />
                      </div>
                    </div>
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
          </CardContent>
        </Card>
      </motion.div>
    </AuthEditorialShell>
  );
}
