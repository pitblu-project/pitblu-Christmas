# Troubleshooting

| Symptom | What to check |
| --- | --- |
| Page unreachable from a TV | Confirm the Pi and TV share a trusted LAN. Check `systemctl status pitblu-christmas`, the port and the bind address in `/etc/pitblu-christmas/app.env`. |
| Dashboard is view-only | Use the separate operator code in Settings → Connection. Ask the Pi operator for access. |
| Gateway offline | Run **Test connection**, check the server-side address, existing pitblu-core service and protected token. The default gateway listens only on the Pi's loopback address. |
| Gateway live, probe unavailable | Check the registered device, assignment, thermometer availability and physical probe jack. Live header status indicates a gateway connection. Each panel shows its own reading state. |
| Reading stale | Verify that the gateway is still producing fresh observations. Reconnection restores the current snapshot. The gap in history is preserved. |
| No chart | Start a cook, assign probes and wait for new samples. Select a longer time window to see earlier readings. |
| Loads slowly, scene flashes or GPU is unavailable | Use **Low-performance mode**. The fallback is generated from the same turkey mesh and preserves probe alignment. |
| No alert sound | Use **Test sound** after opening the tab, enable alert sound, check volume and mute, and allow audio in the browser. |
| Install or wake-lock control is unavailable | Check for a supported browser and a local HTTPS origin. Some iOS browsers expose home-screen installation through the Share menu. |
| Demo appears on a TV | Amber DEMO indicates explicit demo selection. Use **Return to hardware** in Connection. Demo query parameters can be removed from the URL. |

## Check hardware before cooking

1. Use **Test connection** and confirm the expected gateway version and registered device.
2. Assign the four inputs. Change the temperature at one probe at a time and verify each panel follows the expected channel.
3. On a disposable cook, unplug one probe. Confirm its panel changes state, and reinsert it to verify recovery.
4. With operator approval for the test, interrupt network access to the gateway and restore it. The graph should preserve earlier readings and show a gap.
5. Refresh the television browser and open the dashboard on another device. Confirm both display the same elapsed time and recorded values.
6. Export CSV, verify readings and probe assignments, then end the disposable cook.

For installation rollback and backup, see [INSTALL.md](INSTALL.md).
