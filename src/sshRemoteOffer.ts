import * as vscode from 'vscode';
import { CONFIG_SECTION } from './common/config';
import type { Log } from './common/logger';
import { t } from './common/l10n';

const SSH_REMOTE = 'ssh-remote';
const SETTING = 'handleSshRemote';

interface ExtensionManifest {
    displayName?: unknown;
    activationEvents?: unknown;
}

/** Whether this window was opened as `ssh-remote+<host>`. */
export function isSshRemoteWindow(): boolean {
    return vscode.env.remoteName === SSH_REMOTE;
}

/**
 * Another enabled extension that resolves `ssh-remote+...` windows
 * (open-remote-ssh, Remote - SSH), or `undefined` when there is none.
 */
export function findOtherSshRemoteExtension(ownId: string): string | undefined {
    for (const extension of vscode.extensions.all) {
        if (extension.id.toLowerCase() === ownId.toLowerCase()) {
            continue;
        }
        const manifest = extension.packageJSON as ExtensionManifest | undefined;
        const events = Array.isArray(manifest?.activationEvents) ? manifest.activationEvents : [];
        if (events.includes(`onResolveRemoteAuthority:${SSH_REMOTE}`)) {
            return extension.id;
        }
    }
    return undefined;
}

/**
 * Tools such as the Tailscale extension open their windows as `ssh-remote`.
 * With `kasugai.handleSshRemote` off and no other SSH remote extension, such
 * a window ends in the editor's "No remote extension installed" error, which
 * does not say what to change. Offer to turn the setting on instead.
 *
 * Resolves to `true` when the setting was turned on.
 */
export async function offerSshRemoteHandling(ownId: string, logger: Log): Promise<boolean> {
    if (!isSshRemoteWindow()) {
        return false;
    }

    const other = findOtherSshRemoteExtension(ownId);
    if (other) {
        logger.info(`This '${SSH_REMOTE}' window is left to ${other}`);
        return false;
    }

    logger.info(`This window was opened as '${SSH_REMOTE}', which no extension handles (kasugai.${SETTING} is off)`);
    const turnOn = t('Turn On and Reload');
    // An error, not a warning: the editor hides warnings after a few seconds,
    // while an error with a button stays next to the editor's own error
    const answer = await vscode.window.showErrorMessage(
        t('This window was opened as "{0}" (for example from the Tailscale extension), and no extension handles that type. Open these windows with Kasugai?', SSH_REMOTE),
        turnOn
    );
    if (answer !== turnOn) {
        return false;
    }

    try {
        await vscode.workspace.getConfiguration(CONFIG_SECTION).update(SETTING, true, vscode.ConfigurationTarget.Global);
    } catch (e) {
        logger.error(`Could not turn on kasugai.${SETTING}`, e);
        void vscode.window.showErrorMessage(
            t('Kasugai could not change the setting. Turn on "{0}" in the settings, then reload the window.', `kasugai.${SETTING}`)
        );
        return false;
    }

    logger.info(`Turned on kasugai.${SETTING}; reloading the window`);
    await vscode.commands.executeCommand('workbench.action.reloadWindow');
    return true;
}
