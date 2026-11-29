import { describe, expect, it } from 'vitest';
import { moneyInput, requireDate, validateItems, validateRelations, bookingMatchesCustomer, appointmentMarker, hasCustomerRelations } from './validation';
import { invoicePaidCents, paymentsForInvoice } from '@/lib/office-types';
import { customerFixture, estimateFixture, invoiceFixture, bookingFixture, jobFixture, paymentFixture, workspaceFixture } from './test-fixtures';

describe('office input safety', () => {
  it('converts dollars exactly to whole cents', () => { expect(moneyInput('125.09')).toBe(12509); expect(moneyInput('0.01', true)).toBe(1); expect(moneyInput('1.2')).toBe(120); });
  it.each(['-1', '1.001', 'NaN', 'Infinity', '1e3', '', '$10', '1,000', '9007199254740991'])('rejects invalid money %s', (value) => expect(() => moneyInput(value)).toThrow());
  it('requires positive payment amounts', () => expect(() => moneyInput('0', true)).toThrow());
  it('checks actual calendar dates', () => { expect(requireDate('2028-02-29')).toBe('2028-02-29'); expect(() => requireDate('2026-02-29')).toThrow(); expect(() => requireDate('2026-04-31')).toThrow(); expect(() => requireDate('2026-13-01')).toThrow(); });
  it('supports fractional quantities without losing whole-cent prices', () => { const result = validateItems([{ description: 'Service', price: '19.99', qty: '1.5', date: '' }], '8.25'); expect(result.items[0]).toEqual({ description: 'Service', priceCents: 1999, qty: 1.5 }); });
  it.each(['-1', '0', 'NaN', '1e2'])('rejects invalid quantity %s', (qty) => expect(() => validateItems([{ description: 'Service', price: '1', qty, date: '' }], '0')).toThrow());
  it.each(['-1', '101', 'NaN', 'Infinity', ''])('rejects invalid tax %s', (tax) => expect(() => validateItems([{ description: 'Service', price: '1', qty: '1', date: '' }], tax)).toThrow());
  it('requires scope and at least one line', () => { expect(() => validateItems([], '0')).toThrow(); expect(() => validateItems([{ description: ' ', price: '1', qty: '1', date: '' }], '0')).toThrow(); });
});
describe('office relations and account math', () => {
  it('rejects cross-customer estimate, invoice and job selection', () => {
    expect(() => validateRelations('other', estimateFixture, undefined)).toThrow();
    expect(() => validateRelations('other', undefined, jobFixture)).toThrow();
    expect(() => validateRelations('other', undefined, undefined, invoiceFixture)).toThrow();
    expect(() => validateRelations(customerFixture.id, estimateFixture, { ...jobFixture, estimate_id: 'other' })).toThrow();
  });
  it('credits an estimate deposit once, only to the earliest invoice', () => {
    const deposit = { ...paymentFixture('payment'), invoice_id: null };
    const laterInvoice = { ...invoiceFixture, id: 'later-invoice', number: 2002, created_at: '2026-01-03T12:00:00Z' };
    const data = workspaceFixture({ invoices: [laterInvoice, invoiceFixture], payments: [deposit] });
    expect(invoicePaidCents(invoiceFixture, data)).toBe(10000); expect(invoicePaidCents(laterInvoice, data)).toBe(0);
    expect(paymentsForInvoice(laterInvoice, [deposit], data.invoices)).toEqual([]);
  });
  it('matches booking history by explicit estimate link or matching contact, not by name alone', () => {
    const data = workspaceFixture();
    expect(bookingMatchesCustomer(bookingFixture, customerFixture, data)).toBe(true);
    expect(bookingMatchesCustomer({ ...bookingFixture, email: 'other@example.com', phone: '9999999999' }, customerFixture, data)).toBe(false);
    expect(bookingMatchesCustomer({ ...bookingFixture, email: null, phone: '' }, customerFixture, workspaceFixture({ estimates: [{ ...estimateFixture, booking_request_id: bookingFixture.id }] }))).toBe(true);
  });
  it('identifies retained history and a durable appointment/job reference', () => { expect(hasCustomerRelations(customerFixture, workspaceFixture())).toBe(true); expect(appointmentMarker('request-id')).toBe('[Appointment request: request-id]'); });
});
