'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Button, buttonClass } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Notice } from '@/components/ui/notice';
import { PasswordInput } from '@/components/ui/password-input';
import { supabaseBrowser } from '@/lib/supabase/client';
import { authErrorMessage } from './auth-error';

type Errors = Partial<Record<'name' | 'email' | 'password' | 'confirm', string>>;

export function SignupForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const next: Errors = {};
    if (!name.trim() || name.trim().length > 120) next.name = 'Enter your name (up to 120 characters).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (password.length < 10) next.password = 'Use at least 10 characters.';
    if (password !== confirm) next.confirm = 'The two passwords do not match.';
    setErrors(next);
    setError(null);
    if (Object.keys(next).length) return;

    setSubmitting(true);
    try {
      const address = email.trim().toLowerCase();
      const { data, error: signupError } = await supabaseBrowser().auth.signUp({
        email: address,
        password,
        options: {
          data: { name: name.trim() },
          emailRedirectTo: `${window.location.origin}/auth/confirm?flow=signup`,
        },
      });
      if (signupError) {
        setError(authErrorMessage(signupError));
        return;
      }
      setPassword('');
      setConfirm('');
      if (data.session) {
        window.location.assign('/dashboard');
        return;
      }
      setConfirmationEmail(address);
    } catch (error) {
      setError(authErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmationEmail) {
    return (
      <div className="flex flex-col gap-5">
        <Notice tone="success" title="Check your email">
          <p>Look for a confirmation link at <span className="break-all font-medium">{confirmationEmail}</span>. Open it to finish creating your account.</p>
        </Notice>
        <p className="text-[13px] leading-relaxed text-ink-2">After confirming your email, you can view the dashboard, goods and clients. Already have an account? Sign in with your existing password.</p>
        <Link href="/login" className={buttonClass('primary')}>Back to sign in</Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      {error && <Notice tone="error" title={error} />}
      <Field label="Full name" error={errors.name}>
        <Input autoComplete="name" maxLength={120} value={name} onChange={(event) => setName(event.target.value)} autoFocus />
      </Field>
      <Field label="Email" error={errors.email}>
        <Input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      </Field>
      <Field label="Password" error={errors.password} hint="At least 10 characters.">
        <PasswordInput autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} />
      </Field>
      <Field label="Confirm password" error={errors.confirm}>
        <PasswordInput autoComplete="new-password" value={confirm} onChange={(event) => setConfirm(event.target.value)} />
      </Field>
      <p className="text-[12.5px] leading-relaxed text-ink-3">New accounts have Viewer access. You can browse the workspace; an administrator can grant editing access later.</p>
      <Button type="submit" variant="primary" loading={submitting} className="mt-1 w-full">Create account</Button>
      <p className="mt-2 border-t border-line pt-5 text-[13px] text-ink-2">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-fjord underline-offset-2 hover:underline">Sign in</Link>
      </p>
    </form>
  );
}
