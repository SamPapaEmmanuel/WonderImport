import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SignupForm } from './signup-form';

const auth = vi.hoisted(() => ({ signUp: vi.fn() }));
vi.mock('@/lib/supabase/client', () => ({ supabaseBrowser: () => ({ auth }) }));
beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

function fillForm(password = 'long-test-password', confirm = password) {
  render(<SignupForm />);
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: '  Ama Mensah  ' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'Ama@Example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } });
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: confirm } });
  return screen.getByRole('button', { name: 'Create account' });
}

describe('Account creation', () => {
  it('validates the fields before contacting Supabase', () => {
    render(<SignupForm />);
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByText('Enter a valid email address.')).toBeTruthy();
    expect(screen.getByText('Enter your name (up to 120 characters).')).toBeTruthy();
    expect(screen.getByText('Use at least 10 characters.')).toBeTruthy();
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it('requires matching passwords', () => {
    fireEvent.click(fillForm('long-test-password', 'different-password'));
    expect(screen.getByText('The two passwords do not match.')).toBeTruthy();
    expect(auth.signUp).not.toHaveBeenCalled();
  });

  it('requests email confirmation without letting the browser choose a role', async () => {
    auth.signUp.mockResolvedValue({ data: { user: { id: 'new-user' }, session: null }, error: null });
    fireEvent.click(fillForm());
    expect(await screen.findByText('Check your email')).toBeTruthy();
    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'ama@example.com', password: 'long-test-password',
      options: { data: { name: 'Ama Mensah' }, emailRedirectTo: `${window.location.origin}/auth/confirm?flow=signup` },
    });
    expect(screen.queryByLabelText('Password')).toBeNull();
    expect(screen.getByRole('link', { name: 'Back to sign in' }).getAttribute('href')).toBe('/login');
  });

  it('allows a retry after a connection failure', async () => {
    auth.signUp.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce({ data: { session: null }, error: null });
    const submit = fillForm();
    fireEvent.click(submit);
    expect((await screen.findByRole('alert')).textContent).toContain('could not reach the sign-in service');
    expect((submit as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(submit);
    expect(await screen.findByText('Check your email')).toBeTruthy();
  });

  it('shows a useful message when registration is disabled', async () => {
    auth.signUp.mockResolvedValue({ data: { session: null }, error: { code: 'signup_disabled', message: 'Signups not allowed for this instance' } });
    const submit = fillForm();
    fireEvent.click(submit);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('Ask an administrator to enable registration'));
    expect((submit as HTMLButtonElement).disabled).toBe(false);
  });
});
