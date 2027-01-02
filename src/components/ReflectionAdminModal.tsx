import { FormEvent, useEffect, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  Quote,
  Save,
  ShieldAlert,
  X,
} from 'lucide-react';
import { ADMIN_EMAIL } from '../lib/firebase';
import { REFLECTION_LIMITS, useReflection } from '../contexts/ReflectionContext';

interface ReflectionAdminModalProps {
  onClose: () => void;
}

const MALAY_MONTHS = [
  'Januari',
  'Februari',
  'Mac',
  'April',
  'Mei',
  'Jun',
  'Julai',
  'Ogos',
  'September',
  'Oktober',
  'November',
  'Disember',
];

function getMalaysiaNowFormatted(): { date: string; time: string } {
  const now = new Date();
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kuala_Lumpur',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).formatToParts(now);

    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    const day = get('day');
    const monthIdx = Math.max(0, Math.min(11, Number(get('month')) - 1));
    const year = get('year');
    const hour = get('hour');
    const minute = get('minute');
    const dayPeriod = get('dayPeriod').toLowerCase() === 'am' ? 'PG' : 'PTG';

    return {
      date: `${day} ${MALAY_MONTHS[monthIdx]} ${year}`,
      time: `${hour}:${minute} ${dayPeriod}`,
    };
  } catch {
    return {
      date: `${now.getDate()} ${MALAY_MONTHS[now.getMonth()]} ${now.getFullYear()}`,
      time: now.toLocaleTimeString('ms-MY', { hour: 'numeric', minute: '2-digit' }),
    };
  }
}

export function ReflectionAdminModal({ onClose }: ReflectionAdminModalProps) {
  const { reflection, authReady, user, isAdmin, signInAsAdmin, signOutAdmin, saveReflection } =
    useReflection();

  const [label, setLabel] = useState(reflection.label);
  const [date, setDate] = useState(reflection.date);
  const [time, setTime] = useState(reflection.time);
  const [greeting, setGreeting] = useState(reflection.greeting);
  const [quote, setQuote] = useState(reflection.quote);

  const [saving, setSaving] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');

  useEffect(() => {
    setLabel(reflection.label);
    setDate(reflection.date);
    setTime(reflection.time);
    setGreeting(reflection.greeting);
    setQuote(reflection.quote);
  }, [reflection]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleUseCurrentTime = () => {
    const now = getMalaysiaNowFormatted();
    setDate(now.date);
    setTime(now.time);
    setSavedMessage('');
  };

  const formatAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    switch (code) {
      case 'auth/popup-blocked':
        return 'Tetingkap log masuk disekat oleh pelayar. Benarkan pop-up atau buka laman web terus dalam Chrome/Safari.';
      case 'auth/popup-closed-by-user':
      case 'auth/cancelled-popup-request':
        return 'Tetingkap log masuk ditutup sebelum selesai. Sila cuba lagi.';
      case 'auth/unauthorized-domain':
        return `Domain laman ini belum dibenarkan untuk log masuk Google (${code}). Hubungi pentadbir teknikal untuk menambah domain ini.`;
      case 'auth/network-request-failed':
        return 'Ralat rangkaian semasa menghubungi Google. Sila semak sambungan internet anda.';
      case 'auth/operation-not-allowed':
        return 'Log masuk Google belum diaktifkan pada projek Firebase ini.';
      default:
        return code
          ? `Log masuk gagal (${code}). Sila cuba lagi atau buka laman terus di Chrome/Safari.`
          : 'Log masuk gagal atau dibatalkan. Sila cuba lagi.';
    }
  };

  const formatSaveError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (raw.includes('PERMISSION_DENIED') || raw.includes('403') || raw.includes('insufficient permissions')) {
      return `Kebenaran ditolak oleh pangkalan data. Pastikan anda log masuk dengan akaun ${ADMIN_EMAIL} yang disahkan.`;
    }
    if (raw.includes('offline') || raw.includes('unavailable') || raw.includes('Failed to fetch')) {
      return 'Sambungan ke pangkalan data terganggu. Sila semak internet anda dan cuba lagi.';
    }
    if (raw.includes('Sila lengkapkan')) {
      return raw;
    }
    return `Tidak dapat menyimpan perubahan. (${raw.slice(0, 120)})`;
  };

  const handleSignIn = async () => {
    setError('');
    setSigningIn(true);
    try {
      await signInAsAdmin();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSavedMessage('');

    if (!label.trim() || !date.trim() || !time.trim() || !greeting.trim() || !quote.trim()) {
      setError('Sila lengkapkan semua ruangan sebelum menyimpan.');
      return;
    }

    setSaving(true);
    try {
      await saveReflection({ label, date, time, greeting, quote });
      setSavedMessage('Berjaya disimpan! Laman web anda kini telah dikemas kini secara langsung.');
    } catch (err) {
      setError(formatSaveError(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F223A]/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-reflection-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto bg-[#FAFAF8] border border-[#E5E4DF] rounded-t-2xl sm:rounded-2xl shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-[#FAFAF8]/95 backdrop-blur-md border-b border-[#E5E4DF] px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8A2851]">
              Panel Pantas Telefon
            </p>
            <h2
              id="admin-reflection-title"
              className="font-[family-name:var(--font-display)] text-xl font-semibold text-[#0F223A]"
            >
              Kemas Kini Today&apos;s Reflection
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel pengurusan"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#E5E4DF] bg-white text-[#0F223A] hover:bg-[#F3F2EE] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {!authReady ? (
            <p className="text-sm text-[#4B5563] text-center py-8">Menyemak status log masuk...</p>
          ) : !user ? (
            <div className="bg-white border border-[#E5E4DF] rounded-xl p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[#0F223A]/5 text-[#0F223A] mx-auto flex items-center justify-center">
                <LogIn className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#0F223A]">
                  Log Masuk Pentadbir
                </h3>
                <p className="text-sm text-[#4B5563] leading-relaxed">
                  Gunakan akaun Google rasmi anda untuk mengemas kini ucapan, <em>quote</em>, serta
                  tarikh &amp; masa terus dari telefon.
                </p>
              </div>
              {error && (
                <p
                  role="alert"
                  className="text-xs font-medium text-[#8A2851] bg-[#8A2851]/10 border border-[#8A2851]/25 rounded-lg p-3"
                >
                  {error}
                </p>
              )}
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="w-full min-h-[48px] px-5 py-3 text-sm font-semibold text-white bg-[#0F223A] hover:bg-[#8A2851] disabled:opacity-60 rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>{signingIn ? 'Sedang log masuk...' : 'Log Masuk dengan Google'}</span>
              </button>
            </div>
          ) : !isAdmin ? (
            <div className="bg-white border border-[#8A2851]/30 rounded-xl p-6 text-center space-y-4">
              <ShieldAlert className="w-10 h-10 text-[#8A2851] mx-auto" aria-hidden="true" />
              <div className="space-y-1.5">
                <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold text-[#0F223A]">
                  Akses Dihadkan
                </h3>
                <p className="text-sm text-[#4B5563] leading-relaxed">
                  Akaun <strong className="text-[#0F223A]">{user.email}</strong> tidak mempunyai
                  kebenaran untuk mengemas kini halaman ini. Sila log masuk menggunakan{' '}
                  <strong className="text-[#0F223A]">{ADMIN_EMAIL}</strong>.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void signOutAdmin()}
                className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-[#0F223A] bg-[#F3F2EE] hover:bg-[#E5E4DF] rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Log Keluar</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="flex items-center justify-between gap-2 text-xs text-[#4B5563] bg-white border border-[#E5E4DF] rounded-lg px-3 py-2">
                <span className="truncate">
                  Log masuk: <strong className="text-[#0F223A]">{user.email}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => void signOutAdmin()}
                  className="text-[#8A2851] font-semibold hover:underline shrink-0 cursor-pointer"
                >
                  Log Keluar
                </button>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-[#8A2851]/10 border border-[#8A2851]/30 text-xs font-medium text-[#8A2851]"
                >
                  {error}
                </div>
              )}

              {savedMessage && (
                <div
                  role="status"
                  className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{savedMessage}</span>
                </div>
              )}

              {/* Live Preview */}
              <div className="rounded-xl bg-white border border-[#E5E4DF] border-l-[3px] border-l-[#8A2851] px-4 py-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#8A2851]">
                    {label || "Today's Reflection"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#6B7280] tabular-nums">
                    <CalendarClock className="w-3.5 h-3.5 text-[#8A2851]/80 shrink-0" aria-hidden="true" />
                    <span>
                      {date || '—'} · {time || '—'}
                    </span>
                  </span>
                </div>
                <p className="text-xs text-[#374151] leading-relaxed">
                  {greeting || 'Pratonton ucapan anda akan dipaparkan di sini.'}
                </p>
                <blockquote className="mt-2 pt-2 border-t border-[#F0EFEA] flex items-start gap-2 text-xs italic font-medium text-[#0F223A] leading-snug">
                  <Quote className="w-3.5 h-3.5 text-[#8A2851] shrink-0 mt-0.5" aria-hidden="true" />
                  <p>“{quote || 'Quote pilihan anda'}”</p>
                </blockquote>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="ref-label" className="text-xs font-semibold text-[#0F223A]">
                    Tajuk Kecil
                  </label>
                  <span className="text-[11px] text-[#6B7280] tabular-nums">
                    {label.length}/{REFLECTION_LIMITS.labelMax}
                  </span>
                </div>
                <input
                  id="ref-label"
                  type="text"
                  maxLength={REFLECTION_LIMITS.labelMax}
                  value={label}
                  onChange={(e) => {
                    setLabel(e.target.value);
                    setSavedMessage('');
                  }}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#E5E4DF] rounded-xl focus:outline-none focus:border-[#0F223A]"
                  required
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#0F223A]">Tarikh &amp; Masa</span>
                  <button
                    type="button"
                    onClick={handleUseCurrentTime}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8A2851] hover:underline cursor-pointer"
                  >
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Guna Waktu Sekarang</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    aria-label="Tarikh"
                    maxLength={REFLECTION_LIMITS.dateMax}
                    value={date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setSavedMessage('');
                    }}
                    placeholder="cth. 2 Januari 2027"
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#E5E4DF] rounded-xl focus:outline-none focus:border-[#0F223A]"
                    required
                  />
                  <input
                    type="text"
                    aria-label="Masa"
                    maxLength={REFLECTION_LIMITS.timeMax}
                    value={time}
                    onChange={(e) => {
                      setTime(e.target.value);
                      setSavedMessage('');
                    }}
                    placeholder="cth. 8:20 PG"
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white border border-[#E5E4DF] rounded-xl focus:outline-none focus:border-[#0F223A]"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="ref-greeting" className="text-xs font-semibold text-[#0F223A]">
                    Ucapan / Pesanan
                  </label>
                  <span className="text-[11px] text-[#6B7280] tabular-nums">
                    {greeting.length}/{REFLECTION_LIMITS.greetingMax}
                  </span>
                </div>
                <textarea
                  id="ref-greeting"
                  rows={3}
                  maxLength={REFLECTION_LIMITS.greetingMax}
                  value={greeting}
                  onChange={(e) => {
                    setGreeting(e.target.value);
                    setSavedMessage('');
                  }}
                  placeholder="Tulis ucapan atau pesanan ringkas anda..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E4DF] rounded-xl focus:outline-none focus:border-[#0F223A]"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="ref-quote" className="text-xs font-semibold text-[#0F223A]">
                    Quote Pilihan
                  </label>
                  <span className="text-[11px] text-[#6B7280] tabular-nums">
                    {quote.length}/{REFLECTION_LIMITS.quoteMax}
                  </span>
                </div>
                <textarea
                  id="ref-quote"
                  rows={2}
                  maxLength={REFLECTION_LIMITS.quoteMax}
                  value={quote}
                  onChange={(e) => {
                    setQuote(e.target.value);
                    setSavedMessage('');
                  }}
                  placeholder="Masukkan quote inspirasi pilihan anda..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E5E4DF] rounded-xl focus:outline-none focus:border-[#0F223A]"
                  required
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 min-h-[48px] px-5 py-3 text-sm font-semibold text-white bg-[#0F223A] hover:bg-[#8A2851] disabled:opacity-60 rounded-xl transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>{saving ? 'Menyimpan...' : 'Simpan & Terbitkan'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[48px] px-5 py-3 text-sm font-semibold text-[#0F223A] bg-white hover:bg-[#F3F2EE] border border-[#E5E4DF] rounded-xl transition-colors cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
