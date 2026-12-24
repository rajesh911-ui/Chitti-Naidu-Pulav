import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '@/context/AppContext';

export const LoginPage: React.FC = () => {
  const { user, setSession, logout, showToast } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isDemoMode = import.meta.env.VITE_DEMO_MODE === 'true';
  const rawNext = searchParams.get('next') || '';
  const safeNext = rawNext.startsWith('/menu') ? rawNext : '';
  const demoCode = '1234';

  const [step, setStep] = useState<'phone' | 'otp' | 'signedIn'>(user ? 'signedIn' : 'phone');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState(false);
  const [demoOtp, setDemoOtp] = useState('');
  const [digits, setDigits] = useState(['', '', '', '']);
  const [otpError, setOtpError] = useState('');
  const [timer, setTimer] = useState(30);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (user && safeNext) {
      navigate(safeNext, { replace: true });
    } else if (user) {
      setStep('signedIn');
    }
  }, [user, safeNext, navigate]);

  useEffect(() => {
    if (step !== 'otp' || timer <= 0) return;
    const id = setInterval(() => setTimer((t) => t - 1), 1000);
    return () => clearInterval(id);
  }, [step, timer]);

  const requestOtp = async (cleanPhone: string) => {
    if (isDemoMode) {
      setDemoOtp(demoCode);
      setDigits(['', '', '', '']);
      setOtpError('');
      setTimer(30);
      return true;
    }

    const res = await fetch('/api/auth/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone: cleanPhone, name: name.trim() }),
    });
    const data = await res.json();
    if (!data.ok) {
      showToast(data.error || 'Failed to send OTP', true);
      return false;
    }
    setDemoOtp(data.demoOtp);
    setDigits(['', '', '', '']);
    setOtpError('');
    setTimer(30);
    return true;
  };

  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = phone.replace(/\D/g, '');
    if (clean.length !== 10) {
      setPhoneError(true);
      return;
    }
    setPhoneError(false);
    setPhone(clean);
    const ok = await requestOtp(clean);
    if (ok) {
      setStep('otp');
      setTimeout(() => inputsRef.current[0]?.focus(), 50);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = digits.join('');
    if (code.length !== 4) {
      setOtpError('Please enter the 4-digit OTP code.');
      return;
    }

    if (isDemoMode) {
      if (code !== demoCode) {
        setOtpError('Please enter the demo OTP shown above.');
        return;
      }

      setSession({ phone, name: name.trim() }, 'demo-session');
      if (safeNext) {
        showToast('Signed in! Opening menu...');
        navigate(safeNext);
      } else {
        showToast('Signed in successfully!');
        setStep('signedIn');
      }
      return;
    }

    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, code }),
    });
    const data = await res.json();
    if (!data.ok) {
      setOtpError(data.error || 'Invalid OTP.');
      return;
    }
    setSession(data.user, data.token);
    if (safeNext) {
      showToast('Signed in! Opening menu...');
      navigate(safeNext);
    } else {
      showToast('Signed in successfully!');
      setStep('signedIn');
    }
  };

  return (
    <div className="flex items-center justify-center py-6">
      <div className="w-full max-w-4xl rounded-md bg-light-surface-container-highest theme-card border-2 border-dark-surface-container-lowest overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Panel */}
        <div className="md:col-span-5 bg-dark-surface-container-lowest text-accent p-gutter-lg flex flex-col justify-between gap-gutter-md border-b-2 md:border-b-0 md:border-r-2 border-dark-surface-container-lowest">
          <div className="flex flex-col gap-3">
            <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-accent text-dark-surface-container-lowest font-label text-xs font-semibold">
              <span className="material-symbols-outlined text-xs">lock</span>
              Passwordless OTP Login
            </span>
            <h1 className="font-display text-3xl font-bold text-accent">Welcome to Chitti Naidu Pulav</h1>
            <p className="font-body text-sm text-light-surface-container-high">
              Sign in with your mobile number for faster ordering, delivery updates, and saved orders.
            </p>
          </div>
          <div className="rounded overflow-hidden border-2 border-accent/40 h-48">
            <img src="images/image_2.png" alt="Pot Biryani" className="w-full h-full object-cover" />
          </div>
          <ul className="flex flex-col gap-2 font-body text-xs text-light-surface-container-high">
            <li className="flex items-center gap-2">
              <span className="material-symbols-outlined text-base text-accent">bolt</span>
              <span>Instant 4-digit SMS OTP verification</span>
            </li>
            <li className="flex items-center gap-2">
              <span className="material-symbols-outlined text-base text-accent">local_dining</span>
              <span>View past orders and reorder in one click</span>
            </li>
          </ul>
        </div>

        {/* Right Panel */}
        <div className="md:col-span-7 p-gutter-lg sm:p-gutter-xl flex flex-col justify-center">
          {step === 'phone' && (
            <form onSubmit={handlePhoneSubmit} className="flex flex-col gap-gutter-md">
              <div>
                <h2 className="font-headline text-2xl font-semibold text-dark-surface-container-lowest">
                  Sign In with Mobile Number
                </h2>
                <p className="font-body text-xs text-dark-surface-container-lowest/80 mt-1">
                  {isDemoMode
                    ? 'Demo mode: enter any 10-digit number and use OTP 1234. No SMS will be sent.'
                    : "We'll send a one-time 4-digit verification code."}
                </p>
              </div>
              <div>
                <label htmlFor="user-name" className="block font-label text-xs font-semibold mb-1">
                  Your Name (optional)
                </label>
                <input
                  id="user-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3.5 py-2.5 rounded bg-accent/40 theme-pill border-2 border-dark-surface-container-lowest font-body text-sm focus:outline-none focus:ring-2 focus:ring-light-primary"
                />
              </div>
              <div>
                <label htmlFor="phone-input" className="block font-label text-xs font-semibold mb-1">
                  Mobile Number
                </label>
                <div className="flex">
                  <span className="inline-flex items-center px-3.5 rounded-l bg-dark-surface-container-lowest text-accent font-mono text-sm border-2 border-r-0 border-dark-surface-container-lowest">
                    +91
                  </span>
                  <input
                    id="phone-input"
                    type="tel"
                    maxLength={10}
                    inputMode="numeric"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9876543210"
                    className="w-full px-3.5 py-2.5 rounded-r bg-accent/40 theme-pill border-2 border-dark-surface-container-lowest font-mono text-sm focus:outline-none focus:ring-2 focus:ring-light-primary"
                  />
                </div>
                {phoneError && (
                  <p className="font-body text-xs text-light-primary-container mt-1">
                    Please enter a valid 10-digit mobile number.
                  </p>
                )}
              </div>
              <button
                type="submit"
                className="mt-2 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-light-primary text-light-on-primary border-2 border-dark-surface-container-lowest hover:bg-light-primary-container font-label text-sm font-semibold transition-colors"
              >
                <span>Send OTP</span>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleOtpSubmit} className="flex flex-col gap-gutter-md">
              <div>
                <button
                  type="button"
                  onClick={() => setStep('phone')}
                  className="inline-flex items-center gap-1 font-label text-xs font-semibold text-light-primary-container hover:underline mb-2"
                >
                  <span className="material-symbols-outlined text-xs">arrow_back</span>
                  <span>Change number</span>
                </button>
                <h2 className="font-headline text-2xl font-semibold">Enter 4-Digit OTP</h2>
                <p className="font-body text-xs text-dark-surface-container-lowest/80 mt-1">Sent to +91 {phone}</p>
              </div>
              <div className="rounded bg-dark-surface-container-lowest text-accent px-3.5 py-2.5 flex items-center justify-between font-mono text-xs">
                <span>Demo OTP Code:</span>
                <span className="text-base font-bold tracking-widest">{demoOtp}</span>
              </div>
              <div className="flex gap-3 justify-between max-w-xs">
                {digits.map((val, idx) => (
                  <input
                    key={idx}
                    ref={(el) => { inputsRef.current[idx] = el; }}
                    type="text"
                    maxLength={1}
                    inputMode="numeric"
                    value={val}
                    onChange={(e) => {
                      const v = e.target.value.replace(/\D/g, '').slice(0, 1);
                      const next = [...digits];
                      next[idx] = v;
                      setDigits(next);
                      if (v && idx < 3) inputsRef.current[idx + 1]?.focus();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Backspace' && !val && idx > 0) {
                        inputsRef.current[idx - 1]?.focus();
                      }
                    }}
                    className="w-14 h-14 text-center rounded bg-accent/40 theme-pill border-2 border-dark-surface-container-lowest font-mono text-xl font-bold focus:outline-none focus:ring-2 focus:ring-light-primary"
                  />
                ))}
              </div>
              {otpError && <p className="font-body text-xs text-light-primary-container">{otpError}</p>}
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-dark-surface-container-lowest/80">
                  {timer > 0 ? `Resend in ${timer}s` : "Didn't receive it?"}
                </span>
                <button
                  type="button"
                  disabled={timer > 0}
                  onClick={async () => {
                    if (await requestOtp(phone)) showToast('New OTP sent');
                  }}
                  className="font-label font-semibold text-light-primary-container disabled:opacity-40 hover:underline"
                >
                  Resend OTP
                </button>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded bg-veg text-on-veg border-2 border-dark-surface-container-lowest hover:opacity-95 font-label text-sm font-semibold transition-colors"
              >
                <span>Verify &amp; Sign In</span>
                <span className="material-symbols-outlined text-base">verified</span>
              </button>
            </form>
          )}

          {step === 'signedIn' && user && (
            <div className="flex flex-col gap-gutter-md">
              <div className="flex items-center gap-3">
                <span className="w-12 h-12 rounded-full bg-veg text-on-veg flex items-center justify-center border-2 border-dark-surface-container-lowest">
                  <span className="material-symbols-outlined text-2xl">verified_user</span>
                </span>
                <div>
                  <h2 className="font-headline text-2xl font-semibold">You&apos;re Signed In</h2>
                  <p className="font-mono text-sm text-light-primary-container">
                    {user.name ? `${user.name} · ` : ''}+91 {user.phone}
                  </p>
                </div>
              </div>
              <p className="font-body text-sm">
                Your session is active across the Overview and Order Menu pages.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  to="/menu"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-light-primary text-light-on-primary border-2 border-dark-surface-container-lowest hover:bg-light-primary-container font-label text-xs font-semibold"
                >
                  <span>Go to Order Menu</span>
                  <span className="material-symbols-outlined text-sm">arrow_forward</span>
                </Link>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    setStep('phone');
                    showToast('Signed out');
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded bg-dark-surface-container-lowest text-accent border-2 border-dark-surface-container-lowest hover:bg-dark-surface font-label text-xs font-semibold"
                >
                  <span className="material-symbols-outlined text-sm">logout</span>
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
