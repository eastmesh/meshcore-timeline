# EastMesh MeshCore Timeline

Built on [sblandford/meshcore-rust-client](https://github.com/sblandford/meshcore-rust-client). The upstream license and history are retained.

```sh
cargo test --locked
cargo run --locked                       # Desktop Chat and Timeline
cargo run --locked -- --timeline-demo     # Desktop sample traffic
cargo run --locked -- --web 127.0.0.1:8876 # Browser UI on this machine
```

For trusted LAN usage, replace the loopback address with the server’s LAN IP and open that exact address in the browser. **There is no login or TLS.** Anyone who can reach the page can control the connected companion, transmit, and access sensitive radio settings and credentials. Do not expose it to the internet. Keep the service’s data directory private and separate from the desktop client (set `XDG_DATA_HOME` for the service on Linux).

The browser service remembers the companion after a successful connection and retries it after restart. Use **Radio → Forget saved companion** to remove the saved profile. TCP reconnect was verified against a companion fixture; physical USB and Bluetooth reconnection remain unverified.

## Debian/Ubuntu installation

From a checkout, run as the account that should own the service (not as root):

```sh
./scripts/install.sh                      # all IPv4 interfaces on fresh installs
./scripts/install.sh --bind YOUR_LAN_IP:8876 # use a fixed LAN address
./scripts/update.sh                       # from a clean checkout; GitHub access required
```

Use `--no-tray` for a headless server or `--skip-deps` if the OS dependencies are already installed. To adopt an existing service, pass its current bind address. `./scripts/update.sh --local` deliberately builds the current checkout without fetching. Updates restart the service and leave companion profiles and history in place.

The **MeshCore Timeline Tray** launcher starts at graphical login where AppIndicator icons are supported. It opens either the browser or the native desktop client; quitting the tray does not stop the service. A desktop session without an indicator host can still launch the app from the application menu.
