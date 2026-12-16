import { describe, expect, it } from 'vitest';
import { assertAdminRole, stockInput, variantInput } from '@/lib/admin-validation';

const variant = {
  product_id: '2bc7d10e-8313-4f3e-b5db-f37f7b0f792a',
  sku: 'ALORII-GOLD-M',
  size: 'M',
  colour: 'Gold',
  price_adjustment: 4.5,
};

describe('admin validation', () => {
  it('accepts a variant with a two-decimal price adjustment', () => {
    expect(variantInput.parse(variant)).toMatchObject({ price_adjustment: 4.5 });
  });

  it('rejects a variant price adjustment with more than two decimal places', () => {
    expect(variantInput.safeParse({ ...variant, price_adjustment: 4.501 }).success).toBe(false);
  });

  it('turns blank variant options into null values supported by the existing table', () => {
    expect(variantInput.parse({ ...variant, size: '', colour: '' })).toMatchObject({ size: null, colour: null });
  });

  it('rejects negative stock quantities', () => {
    expect(stockInput.safeParse({ id: variant.product_id, stock_quantity: -1, low_stock_threshold: 5, previous_quantity: 0 }).success).toBe(false);
  });

  it('rejects a missing or unconfirmed administrator role', () => {
    expect(() => assertAdminRole(null)).toThrow('Administrator access required.');
    expect(() => assertAdminRole(false)).toThrow('Administrator access required.');
  });
});
