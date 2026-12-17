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
vi.mock('../../../supabase/queryHelpers/push', async () => ({
  ...push,
  EnablePushError: (
    await vi.importActual<typeof import('../../../supabase/queryHelpers/push')>(
      '../../../supabase/queryHelpers/push',
    )
  ).EnablePushError,
}));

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

  it('shows loading only on the pressed button while a test is sent', async () => {
    push.currentPushState.mockResolvedValue('on');
    let finish: (v: 'ok') => void = () => {};
    push.sendTestNotification.mockReturnValue(new Promise((r) => (finish = r)));
    render(<NotificationSettings userId="u1" isAdmin />);
    const test = await screen.findByRole('button', { name: 'Send en testvarsling' });
    const off = screen.getByRole('button', { name: 'Slå av varsler på denne enheten' });
    await userEvent.click(test);
    expect(test).toHaveAttribute('aria-busy', 'true');
    expect(off).not.toHaveAttribute('aria-busy', 'true');
    finish('ok');
    expect(await screen.findByText(/Testvarsel er sendt/)).toBeInTheDocument();
    expect(test).not.toHaveAttribute('aria-busy', 'true');
  });

  it('shows an error and frees the button when switching on fails', async () => {
    const { EnablePushError } = await import('../../../supabase/queryHelpers/push');
    push.currentPushState.mockResolvedValue('off');
    push.enablePush.mockRejectedValue(new EnablePushError('subscribe'));
    render(<NotificationSettings userId="u1" isAdmin />);
    await userEvent.click(await screen.findByRole('button', { name: 'Slå på varsler' }));
    expect(await screen.findByText(/Nettleseren svarte ikke på varsler/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Slå på varsler' })).toBeEnabled();
  });

  it('shows the browsers own error text and the build version', async () => {
    const { EnablePushError } = await import('../../../supabase/queryHelpers/push');
    push.currentPushState.mockResolvedValue('off');
    push.enablePush.mockRejectedValue(
      new EnablePushError('subscribe', {
        cause: Object.assign(new Error('push service error'), { name: 'AbortError' }),
      }),
    );
    render(<NotificationSettings userId="u1" isAdmin />);
    expect(await screen.findByText(/Versjon: dev/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Slå på varsler' }));
    expect(
      await screen.findByText(/subscribe: AbortError: push service error/),
    ).toBeInTheDocument();
  });
});
