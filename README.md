# EastMesh MeshCore Web Client

A **web-only** MeshCore companion client and host service. Open it in any browser on the host or trusted LAN. Chat and the DAW-inspired conversation timeline share one live companion backend and one composer. Supports USB serial, Bluetooth LE, and TCP companions, subject to host OS and firmware support.

Based on [sblandford/meshcore-rust-client](https://github.com/sblandford/meshcore-rust-client). Upstream history and the [GPL-3.0-only license](LICENSE) are retained. This is independent software, not an official MeshCore app.

## Screenshots

These screenshots show sample traffic, not messages from a live radio.

### Browser Timeline

![Browser Timeline with channel tracks, an expanded message, and the shared composer](docs/screenshots/web-timeline.png)

### Browser Chat

![Browser Chat with the conversation list and an open conversation](docs/screenshots/web-chat.png)

## Features

- Chat for channels, direct messages, and room servers, including room login and delivery status for outgoing DMs.
- Timeline tracks for channels, rooms, and DMs, with independent type filters, name search, wheel zoom, drag-to-pan, 24-hour zoom, and latest-message navigation.
- Companion settings for RF, node preferences, channels, diagnostics, and firmware-supported advanced controls.
- Saved companion profiles with reconnect after service restart; saved room login after the room confirms authentication.

## Linux installation

The installer supports Debian/Ubuntu-family Linux, including Linux Mint. Run as the user who should own the service—not as root:

```sh
git clone https://github.com/eastmesh/meshcore-timeline.git
cd meshcore-timeline
./scripts/install.sh
```

Fresh installs bind to **`0.0.0.0:8876`** so other LAN devices can reach the page. On the host, open `http://127.0.0.1:8876/`; elsewhere, use the host’s LAN IP. For local-only access, pass `--bind 127.0.0.1:8876`. The service starts at boot; updates use `./scripts/update.sh`. On supported graphical desktops, the optional tray launcher opens the web UI.

## Run from source

```sh
cargo run --locked                          # Start the web service
cargo run --locked -- --bind 127.0.0.1:8876 # Bind only to loopback
cargo run --locked -- --help                # Options and diagnostics
cargo test --locked
```

The default listener is all IPv4 interfaces at port 8876. Set `MESHCORE_BIND` or use `--bind IP:PORT` to choose another address. The browser can connect to a companion attached to the host; a browser on a different device does not directly access its local USB or Bluetooth radios.

## Security

The web UI has **no login and no TLS**. Anyone who can reach it may read messages, transmit through the companion, change radio settings, and access sensitive identity functions. Keep it on a trusted network; do not expose it to the public internet.

See [INSTALL.md](INSTALL.md) for setup and [EASTMESH.md](EASTMESH.md) for service details. Upstream client notes are retained in [UPSTREAM.md](UPSTREAM.md).
