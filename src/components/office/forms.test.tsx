import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
const writes = vi.hoisted(() => ({ customer: vi.fn(), estimate: vi.fn(), invoice: vi.fn(), job: vi.fn(), booking: vi.fn(), appointment: vi.fn() }));
vi.mock('@/lib/office-client', () => ({ saveCustomer: writes.customer, saveEstimate: writes.estimate, saveInvoice: writes.invoice, saveJob: writes.job, updateBooking: writes.booking, updateAppointment: writes.appointment, lineItemsJson: (items: unknown) => items, bookingPhotoUrl: vi.fn() }));
import { EstimateForm } from './estimates';
import { InvoiceForm } from './invoices';
import { RequestsTab } from './requests';
import { bookingFixture, customerFixture, estimateFixture, invoiceFixture, jobFixture, workspaceFixture } from './test-fixtures';
beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);
describe('estimate and invoice forms', () => {
  it('saves a 50% deposit estimate without forging number, accepted state or signature', async () => {
    writes.estimate.mockResolvedValue({ ...estimateFixture, status: 'sent', signed_name: null, signed_at: null });
    render(<EstimateForm data={workspaceFixture()} onCancel={vi.fn()} onSaved={vi.fn().mockResolvedValue(undefined)} />);
    fireEvent.change(screen.getByLabelText('Customer'), { target: { value: customerFixture.id } });
    fireEvent.change(screen.getByLabelText('Scope / title'), { target: { value: 'Reviewed service' } });
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'sent' } });
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Service' } });
    fireEvent.change(screen.getByLabelText('Unit price ($)'), { target: { value: '125.05' } });
    expect(screen.queryByRole('option', { name: /Accepted/ })).not.toBeInTheDocument();
    fireEvent.submit(screen.getByRole('button', { name: 'Save' }).closest('form')!);
    await waitFor(() => expect(writes.estimate).toHaveBeenCalledTimes(1));
    const input = writes.estimate.mock.calls[0]?.[0];
    expect(input.deposit_percent).toBe(50); expect(input.status).toBe('sent'); expect(input.line_items[0].priceCents).toBe(12505);
    expect(input).not.toHaveProperty('number'); expect(input).not.toHaveProperty('signed_name'); expect(input).not.toHaveProperty('signed_at');
  });
  it('does not edit accepted estimate records', async () => {
    render(<EstimateForm data={workspaceFixture()} estimate={estimateFixture} onCancel={vi.fn()} onSaved={vi.fn()} />);
    fireEvent.submit(screen.getByRole('button', { name: 'Save' }).closest('form')!);
    await screen.findByText('Accepted estimates cannot be edited.'); expect(writes.estimate).not.toHaveBeenCalled();
  });
  it('creates an invoice snapshot from the selected estimate and optional matching job', async () => {
    writes.invoice.mockResolvedValue(invoiceFixture);
    render(<InvoiceForm data={workspaceFixture({ jobs: [jobFixture] })} onCancel={vi.fn()} onSaved={vi.fn().mockResolvedValue(undefined)} />);
    fireEvent.change(screen.getByLabelText('Customer'), { target: { value: customerFixture.id } });
    fireEvent.change(screen.getByLabelText('Source estimate'), { target: { value: estimateFixture.id } });
    fireEvent.change(screen.getByLabelText('Related job (optional)'), { target: { value: jobFixture.id } });
    fireEvent.submit(screen.getByRole('button', { name: 'Save' }).closest('form')!);
    await waitFor(() => expect(writes.invoice).toHaveBeenCalledTimes(1));
    const input = writes.invoice.mock.calls[0]?.[0]; expect(input.customer_id).toBe(customerFixture.id); expect(input.estimate_id).toBe(estimateFixture.id); expect(input.job_id).toBe(jobFixture.id); expect(input.line_items).toEqual(estimateFixture.line_items); expect(input).not.toHaveProperty('number');
  });
});
describe('request conversion', () => {
  it('preserves customer and estimate when scheduling fails, and resumes without duplicating them', async () => {
    writes.customer.mockResolvedValue(customerFixture);
    writes.estimate.mockResolvedValue({ ...estimateFixture, status: 'draft', signed_at: null, signed_name: null, booking_request_id: bookingFixture.id });
    writes.job.mockRejectedValueOnce(new Error('Scheduling unavailable')).mockResolvedValueOnce(jobFixture);
    writes.booking.mockResolvedValue(undefined);
    render(<RequestsTab data={workspaceFixture({ customers: [], estimates: [], invoices: [], bookings: [bookingFixture] })} refresh={vi.fn().mockResolvedValue(undefined)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Convert & schedule' }));
    fireEvent.change(screen.getByLabelText('Customer choice'), { target: { value: 'new' } });
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Reviewed mowing scope' } });
    fireEvent.change(screen.getByLabelText('Unit price ($)'), { target: { value: '150' } });
    fireEvent.click(screen.getByLabelText('Also schedule the job'));
    fireEvent.submit(screen.getByRole('button', { name: 'Create draft estimate & convert' }).closest('form')!);
    await screen.findByText(/Scheduling unavailable/);
    expect(writes.customer).toHaveBeenCalledTimes(1); expect(writes.estimate).toHaveBeenCalledTimes(1); expect(writes.booking).not.toHaveBeenCalled();
    fireEvent.submit(screen.getByRole('button', { name: 'Finish conversion' }).closest('form')!);
    await waitFor(() => expect(writes.booking).toHaveBeenCalledWith(bookingFixture.id, 'converted'));
    expect(writes.customer).toHaveBeenCalledTimes(1); expect(writes.estimate).toHaveBeenCalledTimes(1); expect(writes.job).toHaveBeenCalledTimes(2);
    expect(writes.job.mock.calls[1]?.[0].customer_id).toBe(customerFixture.id); expect(writes.job.mock.calls[1]?.[0].estimate_id).toBe(estimateFixture.id);
  });
  it('creates a job before confirming an appointment and retains the request marker', async () => {
    const request = { id: '77777777-7777-4777-8777-777777777777', customer_id: customerFixture.id, service: 'Lawn care', preferred_date: jobFixture.scheduled_date, time_window: 'Morning', notes: 'Customer notes', status: 'new', created_at: '2026-01-01T12:00:00Z' };
    writes.job.mockResolvedValue(jobFixture); writes.appointment.mockResolvedValue(undefined);
    render(<RequestsTab data={workspaceFixture({ appointmentRequests: [request] })} refresh={vi.fn().mockResolvedValue(undefined)} />);
    fireEvent.click(screen.getByRole('button', { name: 'Schedule job' }));
    fireEvent.submit(screen.getByRole('button', { name: 'Confirm scheduled job' }).closest('form')!);
    await waitFor(() => expect(writes.appointment).toHaveBeenCalledWith(request.id, { status: 'scheduled' }));
    expect(writes.job.mock.calls[0]?.[0].notes).toContain(`[Appointment request: ${request.id}]`);
    expect(writes.job.mock.invocationCallOrder[0]).toBeLessThan(writes.appointment.mock.invocationCallOrder[0]!);
  });
});
