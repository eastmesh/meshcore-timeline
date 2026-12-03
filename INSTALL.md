# Install Farscape

This is a **web-only** application. The companion service runs on the host connected to the radio; use a browser to access Chat, Timeline, and settings. There is no native desktop message window.

## Debian / Ubuntu / Linux Mint

Run as the user who should own the service (do not run the installer with `sudo`):

```sh
git clone https://github.com/eastmesh/meshcore-timeline.git
cd meshcore-timeline
./scripts/install.sh
```

The installer installs Rust/build and Bluetooth packages, builds and tests the server, and enables a systemd user service at boot. A tray launcher is installed on graphical desktops with AppIndicator support.

Fresh installs listen on **all IPv4 interfaces** at port `8876`. On the host, open `http://127.0.0.1:8876/`. On another trusted LAN device, open `http://HOST_LAN_IP:8876/`.

To restrict access to this host only:

```sh
./scripts/install.sh --bind 127.0.0.1:8876
```

Options: `--bind IP:PORT`, `--no-tray` for headless systems, and `--skip-deps` when dependencies are already installed.

Update a clean checkout with:

```sh
./scripts/update.sh
```

This fetches EastMesh `main`, builds and tests before replacing the service executable, and restarts the service. Companion configuration and message history are preserved. `./scripts/update.sh --local` deliberately updates from the current checkout without fetching.

## Run directly from source

Install Rust and OS dependencies, then run:

```sh
cargo run --locked                          # all IPv4 interfaces, port 8876
cargo run --locked -- --bind 127.0.0.1:8876 # loopback only
cargo run --locked -- --help
```

The service also accepts `MESHCORE_BIND=IP:PORT`. Its optional diagnostic commands are `--scan` and `--probe DEVICE`.

## Connect a companion

In the browser, open **Settings → Connection** and choose USB serial, Bluetooth LE, or TCP. Connect once; the service saves the profile after the companion responds and retries it after a restart. Use **Forget saved companion** to remove the stored profile. USB and Bluetooth discovery require the corresponding device and OS permissions on the host running the service.

Room passwords are saved only after room login succeeds and are stored in the service’s private data directory. **Log out** removes the saved room password.

## Security warning

The browser UI has **no login or TLS**. Any device that can reach the service can read conversations, send through the companion, alter radio configuration, and access sensitive identity operations. Bind only to a trusted network; do not port-forward or expose it to the public internet.

## Verify downloads

For a Linux archive from Releases, check its SHA-256 using `sha256sum -c SHA256SUMS.txt --ignore-missing`.

The project is licensed under GPL-3.0-only. See [LICENSE](LICENSE) and [THIRD-PARTY-NOTICES.txt](THIRD-PARTY-NOTICES.txt).

### Migrating an older MeshCore Timeline installation

The old service must first receive this migration-capable updater: from its clean, installed checkout run `scripts/update.sh` to update from the old EastMesh main branch. Then open Settings → Updates and check for updates. The install confirmation migrates to the fixed `eastmesh/farscape` main branch in a **new sibling directory named `farscape`**; it leaves the old checkout and persistent user data in place. The service briefly restarts. Subsequent updates use the new checkout's updater.

Migration refuses a dirty or mismatched installed checkout, an existing destination, or a changed upstream revision. Check again after upstream changes. If cloning or building fails, the new directory may remain for inspection; move or remove it yourself only after checking its contents before retrying. If activation succeeds but install metadata fails, follow the displayed installer repair instructions; do not assume the old binary is still active. Do not use this updater on an untrusted network: access to the update controls permits service software installation.
