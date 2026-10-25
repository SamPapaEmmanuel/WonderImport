import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SHIPMENT_FLOW } from '@/lib/status';
import type { DashboardSummary, PeriodKey } from '@/lib/types';
import { DashboardScreen } from './dashboard-screen';
import { getDashboardSummary } from './api';

const navigation = vi.hoisted(() => ({ query: '', replace: vi.fn() }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(navigation.query),
  usePathname: () => '/dashboard',
  useRouter: () => ({ replace: navigation.replace }),
}));
vi.mock('./api', () => ({ getDashboardSummary: vi.fn() }));
vi.mock('@/stores/session-store', () => ({
  useSessionStore: (selector: (state: { me: { role: 'ADMIN' } }) => unknown) => selector({ me: { role: 'ADMIN' } }),
}));

function summary(key: PeriodKey, goods = 10): DashboardSummary {
  const sums = { goods, units: goods * 2, landedCost: '100.00', revenue: '300.00', profit: '200.00', margin: goods ? '66.67' : null };
  return {
    period: { key, from: key === 'all' ? null : '2026-10-01', to: key === 'all' ? null : '2026-10-25', label: key, definition: 'By order date.' },
    totals: { ...sums, inTransit: { goods, units: sums.units, landedCost: '100.00' }, checkInMissing: 0 },
    pipeline: SHIPMENT_FLOW.map((status) => ({ ...sums, status, goods: status === 'IN_TRANSIT' ? goods : 0, checkInMissing: 0 })),
    recent: [], leadingClients: { revenue: [], profit: [], items: [], namedClients: 0 }, unassigned: null,
  };
}

beforeEach(() => {
  navigation.query = '';
  vi.clearAllMocks();
});
afterEach(cleanup);

describe('Dashboard periods and drill-through', () => {
  it('replaces all previous-period figures with loading placeholders until the new totals arrive', async () => {
    let resolve!: (value: DashboardSummary) => void;
    vi.mocked(getDashboardSummary).mockResolvedValueOnce(summary('all')).mockImplementationOnce(() => new Promise((done) => { resolve = done; }));
    const view = render(<DashboardScreen />);
    await screen.findByRole('link', { name: 'In transit: 10 goods, GHS 100 landed cost' });

    navigation.query = 'period=30d';
    view.rerender(<DashboardScreen />);
    await waitFor(() => expect(getDashboardSummary).toHaveBeenLastCalledWith('30d'));
    expect(screen.queryByRole('link', { name: /In transit: 10 goods/ })).toBeNull();
    expect(screen.getByRole('region', { name: 'Key figures' }).getAttribute('aria-busy')).toBe('true');

    resolve(summary('30d', 2));
    const stage = await screen.findByRole('link', { name: 'In transit: 2 goods, GHS 100 landed cost' });
    const link = new URL(stage.getAttribute('href')!, 'http://localhost');
    expect(link.searchParams.get('status')).toBe('IN_TRANSIT');
    expect(link.searchParams.get('orderedFrom')).toBe('2026-10-01');
    expect(link.searchParams.get('orderedTo')).toBe('2026-10-25');
    expect(within(screen.getByRole('region', { name: 'Key figures' })).getByRole('link', { name: /Goods recorded 2 4 units/ })).toBeTruthy();
  });

  it('keeps other query parameters when a date filter changes', async () => {
    navigation.query = 'view=compact';
    vi.mocked(getDashboardSummary).mockResolvedValue(summary('all'));
    render(<DashboardScreen />);
    await screen.findByRole('link', { name: /Goods recorded 10/ });
    fireEvent.click(screen.getByRole('button', { name: '90 days' }));
    expect(navigation.replace).toHaveBeenCalledWith('/dashboard?view=compact&period=90d', { scroll: false });
  });

  it('shows zero-revenue and empty-route states without NaN or an invented margin', async () => {
    const empty = summary('all', 0);
    Object.assign(empty.totals, { landedCost: '0.00', revenue: '0.00', profit: '0.00' });
    vi.mocked(getDashboardSummary).mockResolvedValue(empty);
    const { container } = render(<DashboardScreen />);
    await screen.findByText('No goods recorded yet');
    expect(screen.getByText('No goods in this view yet. Stage shares will appear as goods are recorded.')).toBeTruthy();
    expect(container.textContent).not.toMatch(/NaN|Infinity/);
    expect(screen.getByRole('link', { name: /Average margin/ }).textContent).toContain('—');
    expect(screen.queryByRole('img', { name: /Share of goods by stage/ })).toBeNull();
  });
});
