# Configuration

## Server and network

The system service reads `/etc/pitblu-christmas/app.env`. It can use the following values.

| Setting | Default | Purpose |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Listen address. Use the Pi's private LAN address for direct television access. |
| `PORT` | `8788` | Dashboard port. |
| `PITBLU_CORE_URL` | `http://127.0.0.1:8080` | Initial and allowed pitblu-core origin. |
| `PITBLU_CORE_ALLOWED_ORIGINS` | empty | Additional comma-separated origins that may receive the gateway credential. |
| `PITBLU_SECURE_COOKIES` | unset | Set to `1` behind a private HTTPS reverse proxy. |
| `PITBLU_LOCAL_CONTROL` | unset | Set to `1` only for a disposable loopback development server. |
| `PITBLU_LAN_CONTROL` | unset | Set to `1` to let devices on the same private IPv4 subnet control cooks and settings without a code. Open the dashboard by its configured `HOST` IP address. |
| `PITBLU_DB` | `data/state.sqlite3` | Database location. The systemd service sets `/var/lib/pitblu-christmas/state.sqlite3`. |
| `PITBLU_DIST` | `dist` | Built web directory, useful for tests or custom launchers. |

Systemd passes the existing gateway bearer as the protected `core-token` credential and the separate dashboard operator password as `operator-code`. When launching without systemd, the server can read `PITBLU_CORE_TOKEN` and `PITBLU_OPERATOR_CODE` from its process environment. Keep secrets out of source, client URLs and terminal transcripts. The operator session expires or requires a fresh sign-in after a dashboard server restart. Direct HTTP is intended for trusted private networks. Use local HTTPS if other network users should be unable to observe traffic.

## Settings

Gateway URL, reconnect behavior, polling interval, probe mapping, targets, alert thresholds and probe colors are shared on the server. Only an operator can change them. Each physical probe is identified by the registered device ID and channel. Changes to a mapping during an active cook close the prior assignment at the change time. Delayed observations are interpreted at their observed time. Histories retain gaps through unplugging and disconnections.

Display unit, history window, sound, wake lock and graphics settings are per browser. Use **Display → Rotate turkey** to control the two-axis HUD rotation. Probe markers and leader lines follow the physical points on the model. Reduced motion follows the OS preference. Low-performance mode uses the same-model static image and trims background animation. Full screen and wake lock depend on browser support. A browser may need a tap on **Test sound** or **Enable sound for this tab** after visiting or reloading. Muting sound still allows visual warnings. The PWA shell caches static files on secure origins. Cook and gateway responses stay on the network.

## Sessions and alerts

Start a session to persist graph history. The active elapsed time includes periods when viewers have closed their browsers. Ending freezes elapsed time. Resuming a historical cook appends future readings to its history. Reset changes the timer start, keeping existing history. Historical graph windows are anchored to the end of a finished cook. CSV exports retain original Celsius values, observation times and probe-channel metadata.

A configurable target can produce approaching, reached or above-target notifications. A rapid fall can produce a drop alert. Staleness, missing probes and loss of the gateway are visible independently of target alerts. Probe target, approach and drop values are user settings. The app ships without food-safety presets.
