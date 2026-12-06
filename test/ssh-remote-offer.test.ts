import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as vscode from 'vscode';
import { Log } from './mocks/logger';
import { findOtherSshRemoteExtension, isSshRemoteWindow, offerSshRemoteHandling } from '../src/sshRemoteOffer';

const ID = 'moriyama-dev.kasugai-ssh';
const TURN_ON = 'Turn On and Reload';

const env = vscode.env as unknown as { remoteName: string | undefined };
const installed = vscode.extensions as unknown as { all: { id: string; packageJSON: unknown }[] };
const kasugai = { id: ID, packageJSON: { activationEvents: ['onResolveRemoteAuthority:kasugai-ssh', 'onResolveRemoteAuthority:ssh-remote'] } };
const openRemoteSsh = { id: 'jeanp413.open-remote-ssh', packageJSON: { activationEvents: ['onResolveRemoteAuthority:ssh-remote'] } };
const tailscale = { id: 'tailscale.vscode-tailscale', packageJSON: { activationEvents: ['onStartupFinished'] } };

describe('offer to handle ssh-remote windows', () => {
    const logger = new Log('test') as unknown as Parameters<typeof offerSshRemoteHandling>[1];
    const update = vi.fn(() => Promise.resolve());

    beforeEach(() => {
        env.remoteName = 'ssh-remote';
        installed.all = [kasugai, tailscale];
        update.mockClear();
        vi.mocked(vscode.workspace.getConfiguration).mockClear();
        vi.mocked(vscode.workspace.getConfiguration).mockReturnValue({ get: vi.fn(), update } as unknown as vscode.WorkspaceConfiguration);
        vi.mocked(vscode.window.showErrorMessage).mockClear();
        vi.mocked(vscode.commands.executeCommand).mockClear();
    });

    afterEach(() => {
        env.remoteName = undefined;
        installed.all = [];
        vi.mocked(vscode.workspace.getConfiguration).mockReset();
        vi.mocked(vscode.window.showErrorMessage).mockReset();
    });

    it('recognises a window opened as ssh-remote', () => {
        expect(isSshRemoteWindow()).toBe(true);
        env.remoteName = 'kasugai-ssh';
        expect(isSshRemoteWindow()).toBe(false);
        env.remoteName = undefined;
        expect(isSshRemoteWindow()).toBe(false);
    });

    it('finds another extension that resolves ssh-remote, ignoring itself', () => {
        expect(findOtherSshRemoteExtension(ID)).toBeUndefined();
        expect(findOtherSshRemoteExtension('Moriyama-Dev.Kasugai-SSH')).toBeUndefined();
        installed.all = [kasugai, tailscale, openRemoteSsh];
        expect(findOtherSshRemoteExtension(ID)).toBe('jeanp413.open-remote-ssh');
    });

    it('turns the setting on for the user and reloads the window', async () => {
        vi.mocked(vscode.window.showErrorMessage).mockResolvedValue(TURN_ON as never);

        await expect(offerSshRemoteHandling(ID, logger)).resolves.toBe(true);

        // An error with a button stays on screen; a warning would be hidden after a few seconds
        expect(vscode.window.showErrorMessage).toHaveBeenCalledTimes(1);
        expect(vi.mocked(vscode.window.showErrorMessage).mock.calls[0] as unknown[]).toEqual([expect.stringContaining('"ssh-remote"'), TURN_ON]);
        expect(vscode.workspace.getConfiguration).toHaveBeenCalledWith('kasugai');
        expect(update).toHaveBeenCalledWith('handleSshRemote', true, vscode.ConfigurationTarget.Global);
        expect(vscode.commands.executeCommand).toHaveBeenCalledWith('workbench.action.reloadWindow');
    });

    it('changes nothing when the notification is dismissed', async () => {
        vi.mocked(vscode.window.showErrorMessage).mockResolvedValue(undefined as never);

        await expect(offerSshRemoteHandling(ID, logger)).resolves.toBe(false);

        expect(update).not.toHaveBeenCalled();
        expect(vscode.commands.executeCommand).not.toHaveBeenCalled();
    });

    it('stays quiet in windows of other types', async () => {
        for (const remoteName of [undefined, 'kasugai-ssh', 'wsl']) {
            env.remoteName = remoteName;
            await expect(offerSshRemoteHandling(ID, logger)).resolves.toBe(false);
        }
        expect(vscode.window.showErrorMessage).not.toHaveBeenCalled();
    });

    it('stays quiet when another SSH remote extension handles the window', async () => {
        installed.all = [kasugai, openRemoteSsh];

        await expect(offerSshRemoteHandling(ID, logger)).resolves.toBe(false);

        expect(vscode.window.showErrorMessage).not.toHaveBeenCalled();
        expect(update).not.toHaveBeenCalled();
    });

    it('says what to do by hand when the setting cannot be written', async () => {
        vi.mocked(vscode.window.showErrorMessage).mockResolvedValueOnce(TURN_ON as never).mockResolvedValue(undefined as never);
        update.mockRejectedValueOnce(new Error('EACCES: settings.json is read-only'));

        await expect(offerSshRemoteHandling(ID, logger)).resolves.toBe(false);

        expect(vscode.window.showErrorMessage).toHaveBeenCalledTimes(2);
        expect(vi.mocked(vscode.window.showErrorMessage).mock.calls[1] as unknown[]).toEqual([expect.stringContaining('kasugai.handleSshRemote')]);
        expect(vscode.commands.executeCommand).not.toHaveBeenCalled();
    });
});
