use eframe::egui::{self, Color32, Rect, Sense, pos2, vec2};

const TRACKS: [(&str, Color32, &[Clip]); 3] = [
    ("#public", Color32::from_rgb(115, 191, 244), &[
        (25, "Sam", "Radio check from the trailhead."),
        (295, "Lee", "Copy, receiving you clearly."),
    ]),
    ("#eastmesh", Color32::from_rgb(104, 216, 172), &[
        (173, "Maya", "At the ridge now. I’ll stay here for another ten minutes. If you’re taking the southern track, the last section is slippery after the rain."),
        (470, "Lee", "Heading up from the trailhead."),
        (475, "Maya", "I can see the southern track from here."),
        (479, "Sam", "Thanks, I’ll take the northern route."),
    ]),
    ("#ops", Color32::from_rgb(241, 181, 108), &[
        (325, "You", "Heading back to base."),
        (525, "Jo", "Base is open. See you shortly."),
    ]),
];
type Clip = (i32, &'static str, &'static str);

pub struct Demo(Timeline);

pub struct Timeline {
    start: f32,
    span: f32,
    selected: Option<(crate::app::ChatKey, u64)>,
    follow: bool,
    destination: Option<crate::app::ChatKey>,
    origin: u64,
}

impl Demo {
    pub fn new(cc: &eframe::CreationContext) -> Self {
        crate::fonts::Fonts::install(&cc.egui_ctx);
        cc.egui_ctx.set_visuals(egui::Visuals::dark());
        Self(Timeline::new(0))
    }
}

impl eframe::App for Demo {
    fn ui(&mut self, ui: &mut egui::Ui, _frame: &mut eframe::Frame) {
        egui::CentralPanel::default().show(ui, |ui| self.0.show(ui, &demo_tracks(), 600, true));
    }
}

fn clock(seconds: i32) -> String {
    let t = (14 * 3600 + seconds).rem_euclid(86400);
    format!("{:02}:{:02}:{:02}", t / 3600, t / 60 % 60, t % 60)
}

type Track<'a> = (crate::app::ChatKey, String, Color32, Vec<(i32, u64, &'a str, &'a str)>);

fn demo_tracks() -> Vec<Track<'static>> {
    TRACKS.iter().enumerate().map(|(i, (name, color, clips))| (crate::app::ChatKey::Channel([i as u8; 16]), name.to_string(), *color,
        clips.iter().map(|&(t, a, text)| (t, t as u64, a, text)).collect())).collect()
}

impl Timeline {
    pub fn new(origin: u64) -> Self {
        Self { start: 0.0, span: 600.0, selected: None, destination: None, follow: true, origin }
    }

    pub fn destination(&self) -> Option<crate::app::ChatKey> { self.destination }

    pub fn live(&mut self, ui: &mut egui::Ui, app: &crate::app::App) -> Option<(crate::app::ChatKey, u64)> {
        use crate::app::ChatKey;
        let mut keys: Vec<_> = app.channels.iter().map(|c| ChatKey::Channel(c.secret)).collect();
        let mut historical: Vec<_> = app.chats.keys().filter(|k| matches!(k, ChatKey::Channel(_)) && !keys.contains(k)).copied().collect();
        historical.sort_by_key(|k| (app.chat_title(k), if let ChatKey::Channel(s) = k { *s } else { [0; 16] }));
        keys.extend(historical);
        let mut seen = std::collections::HashSet::new();
        keys.retain(|k| seen.insert(*k));
        let colors = [TRACKS[0].1, TRACKS[1].1, TRACKS[2].1];
        let seconds = |t: u64| (t as i64 - self.origin as i64).clamp(i32::MIN as i64, i32::MAX as i64) as i32;
        let tracks: Vec<_> = keys.iter().enumerate().map(|(i, k)| {
            let mut clips: Vec<_> = app.chats.get(k).into_iter().flat_map(|c| &c.msgs)
                .map(|m| (seconds(if m.ts == 0 {m.recv} else {u64::from(m.ts)}), m.id, if m.out { "You" } else { &m.author }, m.text.as_str())).collect();
            clips.sort_by_key(|c| (c.0, c.1));
            let unread = app.chats.get(k).map_or(0, |c| c.unread);
            let mut name = app.chat_title(k);
            if unread > 0 { name.push_str(&format!(" ({unread})")); }
            (*k, name, colors[i % colors.len()], clips)
        }).collect();
        self.show(ui, &tracks, seconds(crate::util::now()), false);
        let (key, id) = self.selected?;
        let m = app.chats.get(&key)?.msgs.iter().find(|m| m.id == id)?;
        ui.weak(format!("Local {} · Sender {}", crate::util::fmt_full(m.recv), crate::util::fmt_full(m.ts as u64)));
        if let Some(snr) = m.snr { ui.weak(format!("SNR {snr:.1} dB · {}", if m.path_len == 255 { "Direct".into() } else { format!("{} hop(s)", m.path_len & 63) })); }
        if m.out { ui.weak(format!("{:?} · {} relay observation(s)", m.status, m.repeats.len())); }
        Some((key, id))
    }

    fn show(&mut self, ui: &mut egui::Ui, tracks: &[Track<'_>], now: i32, demo: bool) {
        let clock = |t: i32| if demo { clock(t) } else { crate::util::fmt_clock(self.origin.saturating_add_signed(t as i64)) };
        if self.follow { self.start = now as f32 - self.span; }

        if ui.input(|i| i.key_pressed(egui::Key::Escape)) {
            self.selected = None;
        }
        ui.heading("Channel timeline");
        ui.weak(if demo { "Sample traffic · no radio connected" } else { "Channel history · plotted by original message time" });
        ui.add_space(8.0);
        ui.horizontal(|ui| {
            let old = self.span;
            if ui.button("Zoom +").clicked() { self.span = (old / 1.6).max(20.0); }
            if ui.button("Zoom −").clicked() { self.span = (old * 1.6).min(604800.0); }
            self.start += (old - self.span) / 2.0;
            if ui.button("Earlier").clicked() { self.follow = false; self.start -= self.span / 4.0; }
            if ui.button("Later").clicked() { self.follow = false; self.start += self.span / 4.0; }
            if ui.button("Jump to now").clicked() { self.follow = true; self.start = now as f32 - self.span; }
            ui.checkbox(&mut self.follow, "Follow live");
            if let Some(oldest) = tracks.iter().filter_map(|t| t.3.first()).map(|c| c.0).min() {
                if ui.button("Oldest").clicked() {
                    self.follow = false;
                    self.start = oldest as f32;
                }
            }
        });
        ui.add_space(8.0);
        if tracks.is_empty() { ui.label("No channels yet. Connect a radio to load channels and history."); return; }
        egui::ScrollArea::vertical().scroll_source(egui::scroll_area::ScrollSource::SCROLL_BAR).max_height((ui.available_height() - 205.0).max(100.0)).show(ui, |ui| {
        let (board, _) = ui.allocate_exact_size(vec2(ui.available_width(), 28.0 + tracks.len() as f32 * 60.0), Sense::hover());
        let left = board.left() + 104.0;
        let grid = Rect::from_min_max(pos2(left, board.top()), board.max);
        if grid.width() < 1.0 { return; }
        if let Some(pos) = ui.input(|i| i.pointer.hover_pos()).filter(|p| grid.contains(*p) && ui.clip_rect().contains(*p)) {
            let scroll = ui.input(|i| i.smooth_scroll_delta.y);
            if scroll.abs() > 0.01 {
                let old = self.span;
                self.span = (old * (-scroll * 0.005).exp()).clamp(20.0, 604800.0);
                self.start += (old - self.span) * ((pos.x - left) / grid.width());
                self.follow = false;
            }
        }
        let scale = grid.width() / self.span;

        let mut inspect = None;
        self.start = self.start.clamp(-2_000_000_000.0, now as f32);
        let start = self.start;
        let x = |t: i32| left + (t as f32 - start) * scale;
        let painter = ui.painter().with_clip_rect(board);
        painter.rect_filled(board, 6.0, Color32::from_gray(26));
        let font = egui::FontId::monospace(12.0);
        let tick = [5, 10, 15, 30, 60, 120, 300, 600, 1800, 3600, 14400, 86400].into_iter()
            .find(|t| *t as f32 * scale >= 75.0).unwrap_or(86400);
        let first = (self.start.ceil() as i32 + tick - 1).div_euclid(tick) * tick;
        for t in (first..=(self.start + self.span) as i32).step_by(tick as usize) {
            painter.vline(x(t), board.y_range(), egui::Stroke::new(1.0, Color32::from_gray(54)));
            painter.text(pos2(x(t) + 4.0, board.top() + 6.0), egui::Align2::LEFT_TOP, clock(t), font.clone(), Color32::GRAY);
        }
        if grid.x_range().contains(x(now)) {
            painter.vline(x(now), board.y_range(), egui::Stroke::new(2.0, Color32::from_rgb(115, 191, 244)));
        }
        for (track, (key, name, color, clips)) in tracks.iter().enumerate() {
            let color = *color;
            let y = board.top() + 28.0 + track as f32 * 60.0;
            painter.hline(board.x_range(), y, egui::Stroke::new(1.0, Color32::from_gray(54)));
            let row = Rect::from_min_size(pos2(board.left(),y), vec2(board.width(),60.0));
            let lane = ui.interact(row, ui.id().with(("lane",key)), Sense::click_and_drag());
            if lane.dragged() { self.follow=false; self.start -= lane.drag_delta().x / scale; }
            if lane.clicked() { self.destination=Some(*key); }
            if self.destination==Some(*key) { painter.rect_filled(row,0.0,Color32::from_rgb(25,39,55)); }
            painter.text(pos2(board.left() + 10.0, y + 28.0), egui::Align2::LEFT_CENTER, name, font.clone(), color);
            let visible: Vec<_> = clips.iter().enumerate().filter(|(_, c)| x(c.0) >= left && x(c.0) < grid.right()).collect();
            let starts: Vec<_> = visible.iter().map(|(_, c)| x(c.0).round() as i32).collect();
            for group in crate::timeline_layout::slots(&starts, 116) {
                let (idx, clip) = visible[group.start];
                let rect = Rect::from_min_max(pos2(x(clip.0).min(grid.right() - 1.0), y + 10.0), pos2((x(clip.0) + 112.0).min(grid.right()), y + 49.0));
                let active = visible[group.clone()].iter().any(|(i, _)| self.selected == Some((*key, clips[*i].1)));
                let label = if group.len() == 1 {
                    format!("{} · {}", clip.2, clip.3.chars().take(12).collect::<String>())
                } else { format!("{} messages", group.len()) };
                let button = egui::Button::new(egui::RichText::new(label).color(Color32::WHITE).size(12.0))
                    .truncate().fill(if active { color.gamma_multiply(0.55) } else { color.gamma_multiply(0.26) });
                let response = ui.push_id((track, idx), |ui| ui.put(rect, button)).inner;
                if group.len() == 1 {
                    if response.on_hover_text(clip.3).clicked() { inspect = Some((*key, clip.1, clip.0)); }
                } else {
                    egui::Popup::menu(&response).show(|ui| {
                        for &(_, c) in &visible[group] {
                            if ui.button(format!("{} · {} · {}", clock(c.0), c.2, c.3)).clicked() {
                                inspect=Some((*key,c.1,c.0));
                            }
                        }
                    });
                }
            }
        }
        if let Some((key,id,time))=inspect {
            self.destination=Some(key);
            self.selected=Some((key,id));
            if self.span>90.0 { self.span=90.0; self.start=time as f32 - 45.0; self.follow=false; }
        }
        });
        ui.add_space(8.0);
        if !demo {
            ui.weak(format!("{} — {}", crate::util::fmt_full(self.origin.saturating_add_signed(self.start as i64)), crate::util::fmt_full(self.origin.saturating_add_signed((self.start + self.span) as i64))));
        }
        ui.weak("Wheel to zoom · Drag to pan · Click a clip to read · Esc to close");
        ui.separator();
        if let Some((name, &(time, _, author, text))) = self.selected.and_then(|(key, id)| {
            let (_, name, _, clips) = tracks.iter().find(|t| t.0 == key)?;
            Some((name, clips.iter().find(|c| c.1 == id)?))
        }) {
            ui.horizontal(|ui| {
                ui.strong(format!("{name} · {author} · {}", clock(time)));
                if ui.button("Copy").clicked() { ui.ctx().copy_text(text.to_owned()); }
                if ui.button("Close").clicked() { self.selected = None; }
            });
            egui::ScrollArea::vertical().max_height(80.0).show(ui, |ui| { ui.label(egui::RichText::new(text).size(16.0)); });
        } else {
            ui.weak("Select a message to see its full text here.");
        }
    }
}
