import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginForm } from './login-form';

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  getSession: vi.fn(),
  resetPasswordForEmail: vi.fn(),
}));

vi.mock('@/lib/supabase/client', () => ({ supabaseBrowser: () => ({ auth }) }));

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

function fillLogin() {
  render(<LoginForm expired />);
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'person@example.com' } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'test-password' } });
  return screen.getByRole('button', { name: 'Sign in' });
}

describe('Sign-in connection failures', () => {
  it('explains a returned fetch error and lets the user retry', async () => {
    auth.signInWithPassword
      .mockResolvedValueOnce({ error: { name: 'AuthRetryableFetchError', message: 'Failed to fetch' } })
      .mockResolvedValueOnce({ error: { message: 'Invalid login credentials' } });
    const submit = fillLogin();
    fireEvent.click(submit);

    expect((await screen.findByRole('alert')).textContent).toContain('could not reach the sign-in service');
    expect(auth.getSession).not.toHaveBeenCalled();
    expect((submit as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(submit);
    await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('email and password do not match'));
    expect(auth.signInWithPassword).toHaveBeenCalledTimes(2);
  });

  it('releases the submit button when the request throws', async () => {
    auth.signInWithPassword.mockRejectedValue(new TypeError('Failed to fetch'));
    const submit = fillLogin();
    fireEvent.click(submit);

    expect((await screen.findByRole('alert')).textContent).toContain('could not reach the sign-in service');
    expect((submit as HTMLButtonElement).disabled).toBe(false);
  });

  it('reports a session lookup failure without blaming cookie settings', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    auth.getSession.mockResolvedValue({ data: { session: null }, error: { name: 'AuthRetryableFetchError', message: 'Failed to fetch' } });
    fireEvent.click(fillLogin());

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('could not reach the sign-in service');
    expect(alert.textContent).not.toContain('Enable cookies');
  });

  it('lets the user retry a password reset after a rejected network request', async () => {
    auth.resetPasswordForEmail.mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce({ error: null });
    fillLogin();
    const reset = screen.getByRole('button', { name: 'Forgot your password?' });
    fireEvent.click(reset);

    expect((await screen.findByRole('alert')).textContent).toContain('could not reach the sign-in service');
    expect((reset as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(reset);

    expect(await screen.findByText(/Password reset email sent/)).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
