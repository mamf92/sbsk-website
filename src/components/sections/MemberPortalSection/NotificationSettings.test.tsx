import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationSettings } from './NotificationSettings';

const push = vi.hoisted(() => ({
  currentPushState: vi.fn(),
  enablePush: vi.fn(),
  disablePush: vi.fn(),
  getNotificationChoices: vi.fn(),
  saveNotificationChoices: vi.fn(),
  sendTestNotification: vi.fn(),
}));
vi.mock('../../../supabase/queryHelpers/push', () => push);

beforeEach(() => {
  Object.values(push).forEach((fn) => fn.mockReset());
  push.getNotificationChoices.mockResolvedValue({});
  push.saveNotificationChoices.mockResolvedValue(undefined);
});

describe('NotificationSettings', () => {
  it('explains when the browser cannot do it', async () => {
    push.currentPushState.mockResolvedValue('unsupported');
    render(<NotificationSettings userId="u1" isAdmin />);
    expect(await screen.findByText(/støtter ikke varsler/)).toBeInTheDocument();
  });

  it('sends iPhone visitors to the app first', async () => {
    push.currentPushState.mockResolvedValue('ios-needs-install');
    render(<NotificationSettings userId="u1" isAdmin />);
    expect(await screen.findByText(/bare fra appen/)).toBeInTheDocument();
  });

  it('says how to allow notifications again when they were refused', async () => {
    push.currentPushState.mockResolvedValue('denied');
    render(<NotificationSettings userId="u1" isAdmin />);
    expect(await screen.findByText(/slått av i nettleseren/)).toBeInTheDocument();
  });

  it('asks for permission only when the button is pressed', async () => {
    push.currentPushState.mockResolvedValue('off');
    push.enablePush.mockResolvedValue('on');
    render(<NotificationSettings userId="u1" isAdmin />);
    const button = await screen.findByRole('button', { name: 'Slå på varsler' });
    expect(push.enablePush).not.toHaveBeenCalled();
    await userEvent.click(button);
    expect(push.enablePush).toHaveBeenCalledOnce();
    expect(await screen.findByRole('checkbox', { name: /Ny påmelding/ })).toBeChecked();
  });

  it('saves a choice, sends a test, and switches off', async () => {
    push.currentPushState.mockResolvedValue('on');
    push.sendTestNotification.mockResolvedValue('ok');
    push.disablePush.mockResolvedValue(undefined);
    render(<NotificationSettings userId="u1" isAdmin />);
    await userEvent.click(await screen.findByRole('checkbox', { name: /Nytt medlem/ }));
    expect(push.saveNotificationChoices).toHaveBeenCalledWith('u1', { admin_new_member: false });

    await userEvent.click(screen.getByRole('button', { name: 'Send en testvarsling' }));
    expect(await screen.findByText(/Testvarsel er sendt/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Slå av varsler på denne enheten' }));
    expect(push.disablePush).toHaveBeenCalledOnce();
    expect(await screen.findByRole('button', { name: 'Slå på varsler' })).toBeInTheDocument();
  });
});
