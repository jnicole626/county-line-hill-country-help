import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
const actions = vi.hoisted(() => ({ record: vi.fn(), retry: vi.fn(), setup: vi.fn() }));
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock('@/lib/payment.functions', () => ({ recordManualPayment: actions.record, retryReceipt: actions.retry, getPaymentSetup: actions.setup }));
import { ManualPaymentForm, PaymentsTab, parsePendingPayment, pendingPaymentKey } from './payments';
import { customerFixture, invoiceFixture, paymentFixture, workspaceFixture } from './test-fixtures';
import { localToday } from './validation';
const paymentId = '44444444-4444-4444-8444-444444444444';
function enterPayment() {
  fireEvent.change(screen.getByLabelText('Customer'), { target: { value: customerFixture.id } });
  fireEvent.change(screen.getByLabelText('Invoice'), { target: { value: invoiceFixture.id } });
  fireEvent.change(screen.getByLabelText('Amount ($)'), { target: { value: '100.00' } });
}
function submitPayment() { fireEvent.submit(screen.getByRole('button', { name: /Record payment received|Retry same payment/ }).closest('form')!); }
beforeEach(() => { vi.clearAllMocks(); sessionStorage.clear(); actions.setup.mockResolvedValue({ cardReady: false, emailReady: false }); Object.defineProperty(globalThis.crypto, 'randomUUID', { configurable: true, value: vi.fn(() => paymentId) }); });
afterEach(cleanup);
describe('manual payments', () => {
  it('retains exactly the same UUID and locked data after a failed payment call', async () => {
    actions.record.mockRejectedValueOnce(new Error('Network interrupted')).mockResolvedValueOnce({ payment: paymentFixture(paymentId), receiptStatus: 'failed', receiptError: 'Email sender unavailable' });
    render(<ManualPaymentForm data={workspaceFixture()} userId="staff-id" refresh={vi.fn().mockResolvedValue(undefined)} />);
    enterPayment(); submitPayment();
    await screen.findByText('Network interrupted');
    expect(screen.getByLabelText('Amount ($)')).toBeDisabled();
    const first = actions.record.mock.calls[0]?.[0].data;
    expect(first.paymentId).toBe(paymentId);
    expect(JSON.parse(sessionStorage.getItem(pendingPaymentKey('staff-id'))!)).toEqual(first);
    submitPayment();
    await screen.findByText('Payment recorded: $100.00.');
    expect(actions.record).toHaveBeenCalledTimes(2);
    expect(actions.record.mock.calls[1]?.[0].data).toEqual(first);
    expect(sessionStorage.getItem(pendingPaymentKey('staff-id'))).toBeNull();
    expect(screen.queryByRole('button', { name: 'Retry same payment' })).not.toBeInTheDocument();
    expect(screen.getByText(/The payment is saved/)).toBeInTheDocument();
  });
  it('disables submit while a request is in flight and prevents double invocation', async () => {
    let resolve: (value: unknown) => void = () => {};
    actions.record.mockImplementation(() => new Promise((done) => { resolve = done; }));
    render(<ManualPaymentForm data={workspaceFixture()} userId="staff-id" refresh={vi.fn().mockResolvedValue(undefined)} />);
    enterPayment(); const form = screen.getByRole('button', { name: 'Record payment received' }).closest('form')!;
    fireEvent.submit(form); fireEvent.submit(form);
    expect(actions.record).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Recording…' })).toBeDisabled();
    resolve({ payment: paymentFixture(paymentId, 'sent'), receiptStatus: 'sent' });
    await screen.findByText('Payment recorded: $100.00.');
  });
  it('restores an uncertain payment attempt after unmount without generating a new ID', async () => {
    const pending = { paymentId, customerId: customerFixture.id, invoiceId: invoiceFixture.id, amountCents: 10000, method: 'check', paidOn: localToday() };
    sessionStorage.setItem(pendingPaymentKey('staff-id'), JSON.stringify(pending));
    actions.record.mockResolvedValue({ payment: paymentFixture(paymentId, 'sent'), receiptStatus: 'sent' });
    render(<ManualPaymentForm data={workspaceFixture()} userId="staff-id" refresh={vi.fn().mockResolvedValue(undefined)} />);
    await screen.findByRole('button', { name: 'Retry same payment' });
    submitPayment(); await screen.findByText('Payment recorded: $100.00.');
    expect(actions.record).toHaveBeenCalledWith({ data: pending });
    expect(crypto.randomUUID).not.toHaveBeenCalled();
  });
  it('does not resubmit an uncertain attempt already present in workspace records', async () => {
    sessionStorage.setItem(pendingPaymentKey('staff-id'), JSON.stringify({ paymentId, customerId: customerFixture.id, invoiceId: invoiceFixture.id, amountCents: 10000, method: 'cash', paidOn: localToday() }));
    render(<ManualPaymentForm data={workspaceFixture({ payments: [paymentFixture(paymentId)] })} userId="staff-id" refresh={vi.fn().mockResolvedValue(undefined)} />);
    await screen.findByText('Payment recorded: $100.00.'); expect(actions.record).not.toHaveBeenCalled();
  });
  it('offers cash/check only, rejects negative/over-balance payment without a server call', async () => {
    render(<ManualPaymentForm data={workspaceFixture()} userId="staff-id" refresh={vi.fn().mockResolvedValue(undefined)} />);
    expect(screen.getByLabelText('Method').querySelectorAll('option')).toHaveLength(2);
    expect(screen.getByRole('option', { name: 'Check (Johnson City Bank)' })).toBeInTheDocument();
    enterPayment(); fireEvent.change(screen.getByLabelText('Amount ($)'), { target: { value: '-1' } }); submitPayment();
    await screen.findByText(/nonnegative dollar amount/);
    expect(actions.record).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Amount ($)'), { target: { value: '200.01' } }); submitPayment();
    await screen.findByText(/must not exceed/); expect(actions.record).not.toHaveBeenCalled();
  });
  it('retries a failed receipt without calling record payment', async () => {
    actions.retry.mockResolvedValue({ receiptStatus: 'sent' });
    render(<PaymentsTab data={workspaceFixture({ payments: [paymentFixture(paymentId)] })} userId="staff-id" refresh={vi.fn().mockResolvedValue(undefined)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Retry receipt only' }));
    await waitFor(() => expect(actions.retry).toHaveBeenCalledWith({ data: { paymentId } }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Retry receipt only' })).not.toBeInTheDocument());
    expect(actions.record).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Print receipt' })).toHaveAttribute('href', `/documents/receipt/${paymentId}`);
  });
  it('rejects corrupt retained payment payloads rather than treating them as money', () => {
    expect(parsePendingPayment('{bad')).toBeNull(); expect(parsePendingPayment(JSON.stringify({ paymentId, amountCents: -1 }))).toBeNull();
  });
});
