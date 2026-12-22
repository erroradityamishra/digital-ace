import { useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/AuthProvider';
import { useMockApi } from '../../lib/apiClient';
import { supabase } from '../../lib/supabase';
import { resolveAuthRedirect, type AuthRedirectState } from './redirect';
import { normalizeCredentials, validateCredentials, type AuthMode } from './validation';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';

interface AuthFormProps {
  mode: AuthMode;
}

export function AuthForm({ mode }: AuthFormProps) {
  const { signIn, signUp, resetPassword, configError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const summaryRef = useRef<HTMLDivElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const isPreview = useMockApi && !supabase;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    setSuccess(null);

    const fieldErrors = validateCredentials(mode, email, password);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }

    const credentials = normalizeCredentials(email, password);
    setSubmitting(true);
    try {
      if (mode === 'register') {
        await signUp(credentials.email, credentials.password);
        setSuccess(
          isPreview ? 'Account created — you are signed in.' : 'Account created. Check your email to confirm your address, then sign in.',
        );
      } else {
        await signIn(credentials.email, credentials.password);
        navigate(resolveAuthRedirect(location.state as AuthRedirectState | null), { replace: true });
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to continue. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
    passwordInputRef.current?.focus();
  };

  const handleResetPassword = async () => {
    setSubmitError(null);
    setSuccess(null);
    const emailError = validateCredentials('login', email, 'password').email;
    if (emailError) {
      setErrors({ email: emailError });
      emailInputRef.current?.focus();
      return;
    }
    setErrors({});
    try {
      await resetPassword(email.trim());
      setSuccess(
        isPreview
          ? 'Preview mode: no email is sent. Sign in with any university email and a password.'
          : 'Check your email for a password reset link.',
      );
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Unable to send a reset link. Please try again.');
    }
  };

  const hasFieldErrors = Object.keys(errors).length > 0;

  return (
    <div className="space-y-5">
      {configError ? (
        <div role="alert" className="rounded-card border border-danger bg-danger/10 p-4 text-sm text-danger">
          {configError}
        </div>
      ) : null}

      {hasFieldErrors ? (
        <div
          ref={summaryRef}
          role="alert"
          tabIndex={-1}
          aria-labelledby="auth-error-title"
          className="rounded-card border border-danger bg-danger/10 p-4 text-sm text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-focal"
        >
          <h2 id="auth-error-title" className="font-semibold">There is a problem</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {Object.entries(errors).map(([field, message]) => (
              <li key={field}>
                <a className="underline" href={`#auth-${field}`}>
                  {message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {submitError ? (
        <div role="alert" className="rounded-card border border-danger bg-danger/10 p-4 text-sm text-danger">
          {submitError}
        </div>
      ) : null}

      {success ? (
        <div role="status" aria-live="polite" className="rounded-card bg-mint p-4 text-sm font-semibold text-text">
          {success}
        </div>
      ) : null}

      <form noValidate onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="auth-email" className="block text-label-md font-semibold text-text">
            Student email or college ID
          </label>
          <Input
            ref={emailInputRef}
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@university.edu"
            required
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'auth-email-error' : undefined}
            leftIcon={<span className="material-symbols-outlined text-[18px]" aria-hidden="true">mail</span>}
            error={errors.email}
            className="h-12"
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="auth-password" className="block text-label-md font-semibold text-text">
              Password
            </label>
            {mode === 'login' ? (
              <button
                type="button"
                onClick={handleResetPassword}
                className="text-label-sm text-emerald-primary hover:underline font-label"
              >
                Forgot password?
              </button>
            ) : null}
          </div>
          <Input
            ref={passwordInputRef}
            id="auth-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={mode === 'register' ? 'Minimum 8 characters' : 'Enter your password'}
            required
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'auth-password-error' : undefined}
            leftIcon={<span className="material-symbols-outlined text-[18px]" aria-hidden="true">lock</span>}
            rightIcon={
              <button
                type="button"
                onClick={togglePasswordVisibility}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="w-10 h-10 inline-flex items-center justify-center rounded-full text-muted hover:text-text hover:bg-border/50 transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focal"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            }
            error={errors.password}
            className="h-12"
          />
        </div>

        <Button
          type="submit"
          disabled={submitting || Boolean(configError)}
          fullWidth
          size="lg"
          isLoading={submitting}
          className="auth-gemini__submit"
        >
          {mode === 'register' ? 'Create student account' : 'Sign in to Digital ACE'}
        </Button>

        {isPreview ? (
          <p className="font-body text-body-sm text-muted text-center">
            Preview mode · any valid email and password signs you in
          </p>
        ) : null}
      </form>
    </div>
  );
}
