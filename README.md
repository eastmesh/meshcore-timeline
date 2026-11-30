# EastMesh MeshCore Timeline

A MeshCore companion client with classic Chat and a DAW-inspired channel Timeline, available as a native desktop app or a browser UI hosted on your LAN. Based on [sblandford/meshcore-rust-client](https://github.com/sblandford/meshcore-rust-client), with upstream history and its [GPL-3.0 license](LICENSE) retained. This is not an official MeshCore app.

## Screenshots

These screenshots show sample traffic, not live radio messages.

### Browser Timeline

![Browser Timeline with channel tracks, an expanded message, and the shared composer](docs/screenshots/web-timeline.png)

### Browser Chat

![Browser Chat with the channel sidebar and a conversation open](docs/screenshots/web-chat.png)

### Native desktop Timeline

![Native desktop Timeline showing three sample channels on a shared ruler](docs/screenshots/desktop-timeline.png)

## What it does

- **Chat:** browse channels, direct messages, and room servers. The browser’s **Open conversation** picker lists DMs and rooms from the companion’s contacts. Log into a room before posting.
- **Timeline:** click a channel lane to set the destination, wheel to zoom, drag to pan, and use the vertical scrollbar to browse tracks. Click a message to zoom in and read it. The Timeline plots the original message time when available.
- **Companion:** connect using USB serial, Bluetooth LE, or TCP. Available radio and device settings depend on firmware. The web service remembers a successful connection and reconnects after restart.

## Install and update on Linux

The scripts target Debian and Ubuntu-family systems, including Linux Mint 22.x. Run as the user who should own the service, not as root.

```sh
git clone https://github.com/eastmesh/meshcore-timeline.git
cd meshcore-timeline
./scripts/install.sh
./scripts/update.sh
```

Fresh installs bind to `0.0.0.0:8876` (all IPv4 interfaces). Open `http://127.0.0.1:8876/` on the host or use the host’s numeric IPv4 address from another device. Use `./scripts/install.sh --bind 127.0.0.1:8876` for local-only access. Existing installs keep their configured bind address. The service starts at boot. On desktops with AppIndicator support, **MeshCore Timeline Tray** starts at graphical login and opens the browser or desktop app. Use `--no-tray` on a headless server.

> **Trusted networks only.** The web client has no login or TLS. Anyone who can reach it can read messages, transmit, change radio settings, and request private-key export. Do not expose it to the internet or untrusted networks.

## Run from source

```sh
cargo run --locked                         # Native Chat and Timeline
cargo run --locked -- --timeline-demo       # Native Timeline with sample data
cargo run --locked -- --web 127.0.0.1:8876  # Browser UI
cargo test --locked
```

See [service setup and update notes](EASTMESH.md), [upstream desktop documentation](UPSTREAM.md), and [third-party notices](THIRD-PARTY-NOTICES.txt).
