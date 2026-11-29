import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GoodDetail, Lookups } from '@/lib/types';
import { GoodFormDrawer } from './good-form-drawer';
import { goodsApi } from './api';
import { useLookups } from '@/features/lookups/use-lookups';

vi.mock('./api', () => ({ goodsApi: { create: vi.fn(), update: vi.fn() } }));
vi.mock('@/features/lookups/use-lookups', () => ({ useLookups: vi.fn() }));
vi.mock('@/features/settings/use-pricing-settings', () => ({ usePricingSettings: () => ({ data: { defaultExchangeRate: '1.887', priceMultiplier: '3' } }) }));
vi.mock('@/stores/toast-store', () => ({ toast: { success: vi.fn() } }));

const lookups: Lookups = {
  clients: [{ id: 'c1', code: 'CL-001', name: 'Constance', isStock: false }],
  categories: [{ id: 'k1', name: 'Electronics' }],
  suppliers: [],
};

const good = {
  id: 'g1', itemName: 'Mini Fan', trackingNumber: null,
  client: lookups.clients[0], category: lookups.categories[0], supplier: null,
  quantity: 1, quantitySold: 0, unitCost: '4', exchangeRate: '1.887', priceMultiplier: '3',
  priceOverridden: false, overrideReason: null, retailPrice: null,
  status: 'ORDERED', chinaCheckedIn: false, dates: { orderedAt: '2026-11-29' }, notes: null,
} as GoodDetail;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(useLookups).mockReturnValue({ data: lookups, error: null, loading: false, load: vi.fn() });
  vi.mocked(goodsApi.create).mockResolvedValue(good);
  vi.mocked(goodsApi.update).mockResolvedValue(good);
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
});

afterEach(cleanup);

describe('goods form optional supplier', () => {
  it.each([{ suppliers: [] }, { suppliers: [{ id: 's1', name: 'Existing supplier' }] }])('saves without assigning a hidden supplier (%j)', async ({ suppliers }) => {
    vi.mocked(useLookups).mockReturnValue({ data: { ...lookups, suppliers }, error: null, loading: false, load: vi.fn() });
    const onSaved = vi.fn();
    render(<GoodFormDrawer state={{ mode: 'create' }} onClose={vi.fn()} onSaved={onSaved} />);
    fireEvent.change(screen.getByLabelText('Item name'), { target: { value: 'Mini Fan' } });
    fireEvent.click(screen.getByRole('checkbox', { name: /Constance/ }));
    fireEvent.change(screen.getByLabelText('Category'), { target: { value: 'k1' } });
    fireEvent.change(screen.getByLabelText(/Unit cost/), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add good' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(good, 'create'));
    const payload = vi.mocked(goodsApi.create).mock.calls[0][0];
    expect(JSON.parse(JSON.stringify(payload))).not.toHaveProperty('supplierId');
    expect(screen.queryByText(/No active supplier/)).toBeNull();
  });

  it.each([null, { id: 's1', name: 'Existing supplier' }])('edits a good with supplier=%j without changing its supplier', async (supplier) => {
    const onSaved = vi.fn();
    render(<GoodFormDrawer state={{ mode: 'edit', good: { ...good, supplier } }} onClose={vi.fn()} onSaved={onSaved} />);
    fireEvent.change(screen.getByLabelText('Item name'), { target: { value: 'Updated fan' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }));
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith(good, 'edit'));
    expect(goodsApi.update).toHaveBeenCalledWith('g1', { itemName: 'Updated fan' });
  });
});
