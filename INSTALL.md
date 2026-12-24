# Install Pitblu Christmas Edition

## Requirements

- Raspberry Pi OS or Debian ARM64 with systemd, a local network connection and an available dashboard port. The default is `8788`.
- Node.js **22.13 or later** on the system PATH, with `node:sqlite` available. The service uses its private runtime if installed, then searches `/usr/local/bin`, `/usr/bin` and `/bin`.
- A working pitblu-core installation if you want hardware readings. Have its configured address and existing bearer credential available to the Pi operator. Demonstration mode can run with no gateway.
- A development machine with Node.js and npm to prepare the bundle. A prebuilt release needs no npm installation on the Pi.

## Build and transfer

Run the following from the source checkout. On Windows, run the packaging step in Git Bash.

```sh
npm ci
npm run build
bash deploy/package.sh
```

Transfer `pitblu-christmas-1.0.0.tar.gz` to a directory you own on the Pi. There is no Bluetooth setup for this service.

```sh
tar -xzf pitblu-christmas-1.0.0.tar.gz
cd pitblu-christmas-1.0.0
sudo bash deploy/install.sh
```

If the Pi has no compatible Node.js, download the ARM64 `tar.xz` and SHA-256 manifest for a supported Node.js LTS release from the official distribution site. Transfer the archive and install it before running the application installer.

```sh
sudo bash deploy/install-runtime.sh NODE_ARCHIVE EXPECTED_SHA256
```

This installs a private executable under `/opt/pitblu-christmas/runtime`. The system Node.js and the existing gateway are independent of this runtime.

The installer creates a versioned release in `/opt/pitblu-christmas/releases/`, a service named `pitblu-christmas`, a configuration directory under `/etc` and a service-managed state directory under `/var/lib`. It starts the service and enables it on boot. The initial bind address is loopback.

## Connect the gateway and television

1. Inspect the active pitblu-core configuration for its existing address. Port `8080` on loopback is the upstream package default. Reuse the address in service today.
2. Use `sudoedit /etc/pitblu-christmas/app.env` to set `PITBLU_CORE_URL`. Leave it on loopback when the gateway is reachable there.
3. Put the existing pitblu-core bearer token into `/etc/pitblu-christmas/core-token` using `sudoedit`. The installer creates this file with restricted permissions. Keep the gateway configuration and credential rotation policy as they are.
4. For direct television access, set `HOST` to the Pi’s trusted LAN address. Alternatively, keep `HOST=127.0.0.1` behind an existing local HTTPS reverse proxy. Set `PITBLU_SECURE_COOKIES=1` for an HTTPS-only deployment. Keep the application on the private LAN and omit internet port forwarding.
5. Restart the service with `sudo systemctl restart pitblu-christmas`.
6. On the viewing device, open `http://<pi-lan-address>:8788/` or the local HTTPS address. To control cooks and probe settings, use the generated dashboard operator code stored in `/etc/pitblu-christmas/operator-code`. For a trusted local network, set `PITBLU_LAN_CONTROL=1` in the environment file and restart the service. A browser on the same subnet can then use the dashboard directly at the configured IP address without a code. The dashboard gateway token stays on the server.
7. Open Settings → Connection and run **Test connection**. In **Probes**, match each slot to the registered device and physical probe channel. Confirm the physical probe changes expected dashboard readings before starting the cook.

If using a reverse proxy, pass the viewer’s original `Host` header and forward the same-origin application and API traffic without buffering server-sent events. Secure-context browser features such as home-screen installation and wake lock generally require local HTTPS on a television or mobile device.

## Check startup

```sh
systemctl is-enabled pitblu-christmas
systemctl is-active pitblu-christmas
sudo journalctl -u pitblu-christmas -n 60 --no-pager
```

Fetch `/health` at the dashboard’s configured address. This checks the dashboard service. Check the **Connection** section for gateway, device and probe availability. Refresh the screen during a test cook to verify that its timer and recorded temperatures persist, then open it from another device.

## Back up, upgrade or roll back

Run these commands from the appropriate extracted release or source checkout.

```sh
sudo bash deploy/backup.sh /path/to/private/backup-parent
sudo bash deploy/upgrade.sh
sudo bash deploy/rollback.sh
```

The backup contains a consistent SQLite snapshot plus the dashboard environment file and credentials. Treat the output directory as private. With no argument, the backup is created under `/opt/pitblu-christmas/backups/`. Upgrade saves a backup first, switches release pointers atomically, then checks for a working dashboard endpoint. Rollback switches to the previous code and retains the persistent database. Export historical cooks as CSV separately if you want a portable record.

To restore a backed-up database, stop the service, verify the snapshot you intend to restore, and preserve the current database and any `-wal` and `-shm` files together before replacing it. Place the replacement at `/var/lib/pitblu-christmas/state.sqlite3` with the same ownership and mode as the existing file. Restore any desired config files separately with mode `0600` owned by `root`. Restart the service and check the cook list and configured gateway.

## Uninstall

```sh
sudo bash deploy/uninstall.sh
```

This removes the dashboard service and installed release files. Cooks, settings, credentials and backups remain available for reinstallation. The pitblu-core service and the existing pitblu-app installation use their own independent directories.
