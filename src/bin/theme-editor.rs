//! Farscape theme editor: a standalone, double-click program. It serves the editor page and a copy
//! of the Farscape web UI (embedded at build time, so it always matches this build) against sample
//! data, opens the browser, and saves themes into the same data folder the Farscape service reads.
//! No radio, network or Farscape service is needed.
#![allow(dead_code)]

#[path = "../themes.rs"]
mod themes;
#[path = "../util.rs"]
mod util;

use serde_json::{json, Value};
use std::io::Read;
use std::time::{SystemTime, UNIX_EPOCH};
use tiny_http::{Header, Method, Request, Response, Server, StatusCode};

const EDITOR_HTML: &str = include_str!("../../tools/theme-editor/editor.html");
const EDITOR_LIB: &str = include_str!("../../tools/theme-editor/lib.mjs");
const APP_HTML: &str = include_str!("../../web/index.html");
const APP_JS: &str = include_str!("../../web/app.js");
const FONT_LORA: &[u8] = include_bytes!("../../assets/fonts/Lora-Variable.ttf");
const FONT_UBUNTU: &[u8] = include_bytes!("../../assets/fonts/Ubuntu-Light.ttf");
const MAX_BODY: u64 = 3_000_000;

fn respond(req: Request, status: u16, mime: &str, data: Vec<u8>) {
    let _ = req.respond(Response::from_data(data).with_status_code(StatusCode(status))
        .with_header(Header::from_bytes("Content-Type", mime).unwrap())
        .with_header(Header::from_bytes("Cache-Control", "no-store").unwrap())
        .with_header(Header::from_bytes("X-Content-Type-Options", "nosniff").unwrap()));
}
fn reply(req: Request, status: u16, v: Value) { respond(req, status, "application/json", v.to_string().into_bytes()); }

/// Sample conversations so every part of the UI has something to show. Times are relative to now.
fn mock_state() -> Value {
    let now = SystemTime::now().duration_since(UNIX_EPOCH).map_or(0, |d| d.as_secs());
    let m = |id: u32, chan: u32, ago: u64, who: &str, text: &str, status: &str, out: bool| json!([chan, now - ago, who, text, id, status, if out { Value::Null } else { json!(-4.5) }, out]);
    json!({
        "connection": "Connected", "remembered": false, "limit": 140,
        "radio": {"name":"Farscape Demo","frequency":869525,"bandwidth":250000,"sf":11,"cr":5,"power":14,"maxPower":22,"lat":0,"lon":0,"repeat":null,"clock":now},
        "channels": [
            {"id":0,"name":"Public","unread":0,"messages":[
                m(1,0,5400,"Gary","Good morning mesh!","Received",false), m(2,0,4300,"Dave","Anyone on the hill today?","Received",false),
                m(3,0,3300,"Priya","Heading up now, will relay from the summit.","Received",false), m(4,0,2100,"You","Copy that, I can hear you at SNR −4.","Sent",true),
                m(5,0,900,"Gary","Weather is turning — packing up in 20.","Received",false), m(6,0,240,"Dave","Safe trip down everyone","Received",false)]},
            {"id":1,"name":"#test","unread":0,"messages":[
                m(7,1,3900,"Tester","ping 1","Received",false), m(8,1,3880,"Tester","ping 2","Received",false),
                m(9,1,600,"Tester","long message to check bubble wrapping across several lines of the timeline lane and the reader","Received",false)]},
            {"id":2,"name":"EastMesh Chat","unread":0,"messages":[
                m(10,2,7000,"Mel","Repeater on the water tower is back online.","Received",false), m(11,2,1500,"Sam","Confirmed, seeing it at 3 hops.","Received",false)]}],
        "contacts": [
            {"id":3,"kind":"dm","name":"Alice","unread":0,"joined":false,"busy":null,"login_error":null,"messages":[
                m(20,3,2600,"Alice","Hi there, are you receiving me?","Received",false), m(21,3,2500,"You","Loud and clear!","Delivered",true), m(22,3,300,"You","Are you still around?","Failed",true)]},
            {"id":4,"kind":"room","name":"Village Room","unread":0,"joined":true,"busy":null,"login_error":null,"messages":[
                m(30,4,1800,"Bob","Meeting notes are pinned.","Received",false), m(31,4,700,"You","Thanks, reading now.","Sent",true)]},
            {"id":5,"kind":"dm","name":"Bob 🚲","unread":0,"joined":false,"busy":null,"login_error":null,"messages":[
                m(40,5,1200,"Bob 🚲","Out riding, back at six.","Received",false)]}],
    })
}

fn open_browser(url: &str) {
    use std::process::Command;
    #[cfg(windows)] let r = Command::new("cmd").args(["/C", "start", "", url]).spawn();
    #[cfg(target_os = "macos")] let r = Command::new("open").arg(url).spawn();
    #[cfg(all(unix, not(target_os = "macos")))] let r = Command::new("xdg-open").arg(url).spawn();
    if r.is_err() { println!("Could not open a browser automatically; open {url} yourself."); }
}

fn handle(mut req: Request, port: u16) {
    let host = req.headers().iter().find(|h| h.field.equiv("Host")).map(|h| h.value.as_str().to_string()).unwrap_or_default();
    if host != format!("127.0.0.1:{port}") && host != format!("localhost:{port}") {
        return reply(req, 403, json!({"error":"Use the configured server address"}));
    }
    let path = req.url().split('?').next().unwrap_or("").to_string();
    if req.method() == &Method::Get {
        let (mime, body): (&str, Vec<u8>) = match path.as_str() {
            "/" => ("text/html; charset=utf-8", EDITOR_HTML.as_bytes().to_vec()),
            "/lib.mjs" => ("text/javascript; charset=utf-8", EDITOR_LIB.as_bytes().to_vec()),
            "/preview/" | "/preview" => ("text/html; charset=utf-8", APP_HTML.replacen("<script src=\"app.js", "<style id=\"theme-editor-live\"></style><script src=\"app.js", 1).into_bytes()),
            "/preview/app.js" => ("text/javascript; charset=utf-8", APP_JS.as_bytes().to_vec()),
            "/preview/custom-themes.css" => ("text/css; charset=utf-8", Vec::new()),
            "/preview/custom-themes.json" => ("application/json", br#"{"styles":[],"schemes":[]}"#.to_vec()),
            "/preview/fonts/Lora-Variable.ttf" => ("font/ttf", FONT_LORA.to_vec()),
            "/preview/fonts/Ubuntu-Light.ttf" => ("font/ttf", FONT_UBUNTU.to_vec()),
            "/api/state" => ("application/json", mock_state().to_string().into_bytes()),
            "/api/devices" => ("application/json", json!({"serial":[],"ble":null,"scanError":null}).to_string().into_bytes()),
            "/_/themes" => { let mut v = themes::load(); v["path"] = json!(themes::themes_path().display().to_string()); ("application/json", v.to_string().into_bytes()) }
            _ => return reply(req, 404, json!({"error":"Not found"})),
        };
        return respond(req, 200, mime, body);
    }
    if req.method() != &Method::Put && req.method() != &Method::Post { return reply(req, 405, json!({"error":"Method not allowed"})); }
    let origin = req.headers().iter().find(|h| h.field.equiv("Origin")).map(|h| h.value.as_str().to_string());
    let json_type = req.headers().iter().any(|h| h.field.equiv("Content-Type") && h.value.as_str().starts_with("application/json"));
    if origin.as_deref() != Some(format!("http://{host}").as_str()) || !json_type {
        return reply(req, 403, json!({"error":"Same-origin JSON required"}));
    }
    let mut body = Vec::new();
    if req.as_reader().take(MAX_BODY + 1).read_to_end(&mut body).is_err() || body.len() as u64 > MAX_BODY {
        return reply(req, 413, json!({"error":"Request too large"}));
    }
    let value: Value = serde_json::from_slice(&body).unwrap_or(Value::Null);
    match (req.method().clone(), path.as_str()) {
        (Method::Post, "/api/action") => reply(req, 200, json!({})), // preview only: nothing is ever sent
        (Method::Put, "/_/themes") => match themes::save(&value) {
            Ok(mut v) => { v["path"] = json!(themes::themes_path().display().to_string()); reply(req, 200, v) }
            Err(e) => reply(req, 400, json!({"error":e})),
        },
        _ => reply(req, 404, json!({"error":"Not found"})),
    }
}

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.iter().any(|a| a == "--help" || a == "-h") {
        println!("Farscape theme editor\n\nUsage: farscape-theme-editor [--port N] [--no-open]\n\nOpens the editor in your browser. Themes are saved to:\n  {}\nand appear in Farscape under Settings → Display after a refresh.", themes::themes_path().display());
        return;
    }
    let start = args.iter().position(|a| a == "--port").and_then(|i| args.get(i + 1)).and_then(|p| p.parse::<u16>().ok()).unwrap_or(8899);
    let (server, port) = (start..start.saturating_add(20))
        .find_map(|p| Server::http(("127.0.0.1", p)).ok().map(|s| (s, p)))
        .unwrap_or_else(|| { eprintln!("Could not find a free port starting at {start}."); std::process::exit(1) });
    let url = format!("http://127.0.0.1:{port}/");
    println!("Farscape theme editor is running at {url}\nThemes are saved to {}\nClose this window (or press Ctrl+C) to stop.", themes::themes_path().display());
    if !args.iter().any(|a| a == "--no-open") { open_browser(&url); }
    for req in server.incoming_requests() { handle(req, port); }
}
