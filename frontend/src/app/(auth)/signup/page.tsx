import type { Metadata } from 'next';
import { BrandMark } from '@/components/layout/brand';
import { SignupForm } from '@/features/auth/signup-form';

export const metadata: Metadata = { title: 'Create account' };

export default function SignupPage() {
  return (
    <>
      <BrandMark className="lg:hidden" />
      <h1 className="mt-5 text-2xl font-semibold tracking-[-0.015em] lg:mt-0">Create your account</h1>
      <p className="mt-1 mb-7 text-ink-2">Start with a view of your import workspace.</p>
      <SignupForm />
    </>
  );
}
