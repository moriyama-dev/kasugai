# Kasugai — Remote SSH

<img src="resources/icon.png" width="96" align="right" alt="Kasugai icon">

**Stable, fast SSH remote development for VSCodium and VS Code.**

A *kasugai* (鎹) is the iron staple Japanese carpenters drive across two timbers so they never come apart. Kasugai does the same for your editor and your server: it keeps the connection together through Wi-Fi changes, sleeping laptops and flaky VPNs. When the network comes back, your session picks up where it left off.

[日本語の説明はこちら](README.ja.md)

Found a problem or have an idea? [Open an issue on GitHub](https://github.com/moriyama-dev/kasugai/issues), or use the *Feedback* form in the Kasugai panel.

## Why Kasugai

### Stability first

- **Reconnects by itself.** When the SSH connection drops, Kasugai keeps re-establishing it in the background, waiting longer between tries (from 0.5 s up to 15 s), for up to an hour. Your remote session survives: open editors, terminals and the extension host carry on.
- **Notices a dead link quickly.** SSH keepalives every 15 s, so a silently broken connection is detected within about 45 s instead of hanging. `ServerAliveInterval` / `ServerAliveCountMax` from your SSH config are honoured.
- **Works through jump hosts.** When it reconnects, it rebuilds `ProxyJump` chains and `ProxyCommand` processes hop by hop.
- **Asks once.** Private keys you unlocked with a passphrase stay unlocked in memory for the window, so a reconnect doesn't prompt again. A forwarded SSH agent is re-attached after a reconnect.
- **Never takes the editor down.** Network errors on forwarded connections and a failing `ProxyCommand` are handled instead of crashing the extension host.
- **Shows what's happening.** The status bar shows *reconnecting…*, *reconnected* or *disconnected*. The log records every drop, every retry and the duration of each step.
- **Hosts without internet access.** If the host cannot download the server, Kasugai downloads it on your machine and uploads it over SSH (`kasugai.localServerDownload`).
- **Unstick a host.** `Kasugai: Kill Server on Host...` stops a wedged remote server and starts a fresh one.

### Then speed

- **Instant reloads.** Reloading the window or reconnecting reuses the open SSH session. No new handshake or login, and the running server is found again in tens of milliseconds.
- **Fewer round trips.** Each host's platform is remembered and re-checked inside the install script instead of being detected again on every connection.
- **Low-latency forwarding.** `TCP_NODELAY` on the SSH socket and every forwarded connection, so keystrokes and language-server messages aren't held back by Nagle's algorithm.
- **Quicker start.** Server readiness is polled every 100 ms.

## Install

| Editor | How |
|---|---|
| **VSCodium** | Search for **Kasugai** in the Extensions view and click **Install**, or run `codium --install-extension moriyama-dev.kasugai-ssh`. It comes from [Open VSX](https://open-vsx.org/extension/moriyama-dev/kasugai-ssh), and VSCodium keeps it up to date. |
| **VS Code** | Download `kasugai-ssh-<version>.vsix` from [GitHub Releases](https://github.com/moriyama-dev/kasugai/releases) and run `code --install-extension kasugai-ssh-<version>.vsix`. (The VS Code Marketplace does not accept extensions that need the API described below.) |

Kasugai works the same on Windows, macOS and Linux (including Ubuntu). It uses the `ssh` client that comes with the system: built in on macOS and on Windows 10/11, and in the `openssh-client` package on Ubuntu (`sudo apt install openssh-client` if `ssh` is missing).

**From a `.vsix` (VS Code, or VSCodium without Open VSX), on any OS:** download `kasugai-ssh-<version>.vsix` from the [latest release](https://github.com/moriyama-dev/kasugai/releases/latest). In the editor, open the Extensions view (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>X</kbd>, or <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>X</kbd> on macOS), click the **...** menu at the top and choose **Install from VSIX...**. Then follow [One-time setup](#one-time-setup) below. After that, Kasugai keeps itself up to date (see [Updates](#updates)).

**With one command.** Use `codium` for VSCodium or `code` for VS Code.

macOS and Ubuntu (Terminal):

```sh
url=$(curl -fsSL https://api.github.com/repos/moriyama-dev/kasugai/releases/latest | grep -o 'https://[^"]*\.vsix' | head -n 1) && curl -fsSL -o /tmp/kasugai-ssh.vsix "$url" && codium --install-extension /tmp/kasugai-ssh.vsix --force
```

Windows (PowerShell):

```powershell
$u = (Invoke-RestMethod https://api.github.com/repos/moriyama-dev/kasugai/releases/latest).assets | Where-Object name -like '*.vsix' | Select-Object -First 1 -ExpandProperty browser_download_url; Invoke-WebRequest $u -OutFile "$env:TEMP\kasugai-ssh.vsix"; codium --install-extension "$env:TEMP\kasugai-ssh.vsix" --force
```

If `codium` or `code` is not found: on macOS, open the editor, press <kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd> and run **Shell Command: Install 'codium' command in PATH** (**'code'** in VS Code), then open a new Terminal window. On Windows, open a new PowerShell window after installing the editor. On Ubuntu, the `.deb`, Snap and apt packages add the command; with the `.tar.gz` build, use `bin/codium` or `bin/code` inside its folder.

### Updates

Installed from Open VSX, Kasugai is updated by VSCodium like any other extension.

Editors do not update a copy installed from a `.vsix`, so that copy updates itself: once a day it checks [GitHub Releases](https://github.com/moriyama-dev/kasugai/releases) and offers a new version. Choose **Update**: it downloads the `.vsix`, verifies it against the release's `SHA256SUMS` and installs it. Then reload the window. You can also run **Kasugai: Check for Updates...**, or turn the check off with `"kasugai.updateCheck": "off"`.

### One-time setup

Remote windows depend on an editor API that VSCodium and VS Code only enable for extensions listed in `argv.json`. **On first start, Kasugai offers to add itself there for you.** Choose *Enable Kasugai*, then quit and restart the editor (reloading the window is not enough).

To do it by hand, run **Preferences: Configure Runtime Arguments**, add the following and restart:

```jsonc
{
    "enable-proposed-api": ["moriyama-dev.kasugai-ssh"]
}
```

## Use

- **Kasugai: Connect to Host...** (also in the remote indicator at the bottom left) opens a remote window. Hosts come from your `~/.ssh/config`.
- The **Kasugai** icon in the Activity Bar (the left edge) opens a panel with your SSH hosts and recently opened folders (*SSH Targets*) and a *Feedback* form.
- **Kasugai: Show Log** shows the connection log.
- **Kasugai: Kill Server on Host...** restarts a stuck remote server.
- **Kasugai: Check for Updates...** looks for a new release on GitHub.
- **Kasugai: Send Feedback...** opens the *Feedback* form. **Kasugai: Report an Issue** / **Kasugai: Open on GitHub** go straight to GitHub.

Kasugai uses its own remote type (`kasugai-ssh`), so it can be installed next to other SSH remote extensions without conflict.

### Opening hosts from other extensions (Tailscale and others)

Some extensions, such as the Tailscale extension, open SSH windows with the remote type `ssh-remote`, which belongs to the other SSH remote extensions. To open those windows with Kasugai, set `"kasugai.handleSshRemote": true` and disable the other SSH remote extensions (open-remote-ssh, Remote - SSH): only one extension can handle `ssh-remote`. The setting applies to windows opened after the change.

If such a window opens while the setting is off and no other SSH remote extension is enabled, the editor reports *No remote extension installed to resolve ssh-remote*. Kasugai then shows a notification with **Turn On and Reload**, which turns the setting on and reloads the window.

## SSH host requirements

- Linux (x86_64, ARMv7l, ARMv8l/AArch64, ppc64le, riscv64, s390x, loong64), macOS, FreeBSD, Windows 10+
- `AllowTcpForwarding yes` in the server's `sshd_config`
- Alpine Linux needs `bash` and `libstdc++` (`apk add bash libstdc++`)

## Settings

| Setting | Default | Purpose |
|---|---|---|
| `kasugai.keepAliveInterval` | `15` | Seconds between keepalives. `0` disables them. `ServerAliveInterval` in your SSH config wins. |
| `kasugai.keepAliveCountMax` | `3` | Unanswered keepalives before reconnecting. `ServerAliveCountMax` wins. |
| `kasugai.reconnectTimeout` | `3600` | Seconds to keep trying to reconnect. `0` disables automatic reconnection. |
| `kasugai.connectTimeout` | `60` | Seconds allowed for connecting and logging in. |
| `kasugai.handleSshRemote` | `false` | Also open `ssh-remote+<host>` windows (e.g. from the Tailscale extension). Disable other SSH remote extensions first. |
| `kasugai.updateCheck` | `notify` | Check GitHub Releases once a day and offer updates. `off` disables it. |
| `kasugai.localServerDownload` | `auto` | `auto`: download on the host, fall back to this machine. `always`: always download here and upload. `off`: host only. |
| `kasugai.configFile` | | Custom SSH config file. |
| `kasugai.verifyUnknownHosts` / `kasugai.verifyKnownHosts` | `ask` / `reject` | Host key checking policy. |
| `kasugai.enableAgentForwarding` | `true` | Honour `ForwardAgent` from the SSH config. |
| `kasugai.enableDynamicForwarding` | `true` | Use SSH dynamic forwarding for port tunnels. |
| `kasugai.remoteServerListenOnSocket` | `false` | Server listens on a Unix socket instead of a port. |
| `kasugai.serverInstallPath` | `{}` | Per-host server install directory (wildcards allowed). |
| `kasugai.defaultExtensions` | `[]` | Extensions to install on every host. |
| `kasugai.remotePlatform` | `{}` | Force the platform of a host (`linux`, `macos`, `windows`). |
| `kasugai.serverDownloadUrlTemplate`, `kasugai.serverVersion`, `kasugai.serverValidation`, `kasugai.serverBinaryName` | | Which server release to install. See below. |

**Coming from another SSH remote extension?** Any of these you already set as `remote.SSH.<name>` are picked up automatically as long as the `kasugai.<name>` counterpart is not set.

### Which server is installed

Kasugai always runs the open-source VSCodium remote server.

- In **VSCodium** it installs the release that matches your editor, in `~/.vscodium-server`.
- In **VS Code** and other builds it installs the closest VSCodium release for your editor version and aligns its commit (`serverVersion: closest`, `serverValidation: force`). It keeps that install in **`~/.kasugai-server`**, so it never mixes with servers that other extensions keep in `~/.vscode-server`.

## Troubleshooting

1. Run **Kasugai: Show Log**. Each connection logs how long each step took, and every drop and reconnect is listed.
2. If the window says the server cannot be reached after a long outage, run **Kasugai: Kill Server on Host...**.
3. Behind a firewall without internet on the host, set `kasugai.localServerDownload` to `always`.
4. Make sure `AllowTcpForwarding` is enabled on the server.

Guides: [jump hosts](docs/jump-hosts.md), [GSSAPI / Kerberos](docs/gssapi-kerberos-authentication.md).

## Feedback

Found a problem or have an idea? Click the **Kasugai** icon in the Activity Bar and fill in the *Feedback* form. Choose the type (bug, feature request, opinion), write what happened, and press **Open on GitHub**: a new issue opens in your browser with your text, your editor and OS versions and, if you keep the box ticked, the recent Kasugai log. Host names, user names, IP addresses, home folders, host key fingerprints and connection tokens are masked first, and **Preview the log** shows exactly what will be attached. Nothing is sent until you press **Submit new issue** on GitHub.

You can also open an issue on [GitHub](https://github.com/moriyama-dev/kasugai/issues) directly.

## Credits and license

Kasugai is based on [open-remote-ssh](https://github.com/jeanp413/open-remote-ssh) by jeanp413 and its contributors, and is released under the same [MIT License](LICENSE.txt). The design notes behind the stability work are in [docs/design](docs/design).

Kasugai is an independent project and is not affiliated with Microsoft or the VSCodium project.
