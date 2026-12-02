//! User-made themes. The standalone theme editor writes `themes.json` into the data directory;
//! the web service reads it at request time so a browser refresh picks up changes.
//! Shared by both binaries (see `src/bin/theme-editor.rs`).

use serde_json::{json, Value};
use std::path::PathBuf;

const MAX_THEMES: usize = 64;
const MAX_CSS: usize = 150_000;
const MAX_TOTAL: usize = 2_000_000;
const MAX_MODEL: usize = 100_000;

pub fn themes_path() -> PathBuf { crate::util::data_dir().join("themes.json") }

fn valid_id(id: &str) -> bool {
    id.len() <= 40 && id.starts_with("x-") && !id.ends_with("-light") && !id.ends_with('-')
        && id.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
        && !id.contains("--")
}

/// Every non-comment line must start inside this theme's own selector scope, and nothing may
/// load external resources. This is defence in depth: the editor already generates scoped CSS.
fn css_ok(id: &str, css: &str) -> bool {
    if css.len() > MAX_CSS || css.contains('\0') { return false; }
    let low = css.to_ascii_lowercase();
    if low.contains("@import") || low.contains("</") || low.contains("<!--") || low.contains("expression(") || low.contains("javascript:") || low.contains('\\') { return false; }
    if low.match_indices("url(").any(|(i, _)| !low[i..].starts_with("url(\"data:image/svg+xml,")) { return false; }
    // every `@` must open a media query
    if low.match_indices('@').any(|(i, _)| !low[i..].starts_with("@media(")) { return false; }
    let scope = format!("html[data-theme=\"{id}\"]");
    css.lines().map(str::trim).filter(|l| !l.is_empty() && !l.starts_with("/*")).all(|l| {
        l.starts_with(&scope)
            || ["@media(min-width:581px){", "@media(max-width:580px){"].iter().any(|m| l.strip_prefix(m).is_some_and(|r| r.starts_with(&scope)))
    })
}

/// Validate a pack `{themes:[{id,label,css,model?}]}` and return a cleaned copy.
pub fn clean_pack(v: &Value) -> Result<Value, String> {
    let list = v["themes"].as_array().ok_or("Expected {\"themes\": [...]}")?;
    if list.len() > MAX_THEMES { return Err(format!("At most {MAX_THEMES} themes")); }
    let (mut out, mut total, mut seen) = (Vec::new(), 0usize, std::collections::HashSet::new());
    for t in list {
        let id = t["id"].as_str().unwrap_or("");
        if !valid_id(id) { return Err(format!("Invalid theme id “{id}”")); }
        if !seen.insert(id.to_string()) { return Err(format!("Duplicate theme id “{id}”")); }
        let label: String = t["label"].as_str().unwrap_or("").chars().filter(|c| !c.is_control() && !"<>&\"".contains(*c)).take(40).collect();
        let css = t["css"].as_str().unwrap_or("");
        if !css_ok(id, css) { return Err(format!("Theme “{label}” contains CSS that is not allowed")); }
        total += css.len();
        if total > MAX_TOTAL { return Err("Themes are too large".into()); }
        let model = t["model"].clone();
        if model.to_string().len() > MAX_MODEL { return Err("Theme data is too large".into()); }
        let scheme = if t["scheme"].as_str() == Some("light") { "light" } else { "dark" };
        out.push(json!({"id":id,"label":if label.trim().is_empty(){id.to_string()}else{label.trim().to_string()},"scheme":scheme,"css":css,"model":model}));
    }
    Ok(json!({"themes":out}))
}

pub fn load() -> Value {
    use std::io::Read;
    let mut bytes = Vec::new();
    let ok = std::fs::File::open(themes_path()).and_then(|f| f.take(MAX_TOTAL as u64 * 2).read_to_end(&mut bytes)).is_ok();
    let parsed = ok.then(|| serde_json::from_slice::<Value>(&bytes).ok()).flatten();
    parsed.and_then(|v| clean_pack(&v).ok()).unwrap_or_else(|| json!({"themes":[]}))
}

pub fn save(v: &Value) -> Result<Value, String> {
    let clean = clean_pack(v)?;
    let path = themes_path();
    let tmp = path.with_extension("new");
    std::fs::write(&tmp, clean.to_string()).map_err(|e| format!("Could not write {}: {e}", path.display()))?;
    std::fs::rename(&tmp, &path).map_err(|e| { let _ = std::fs::remove_file(&tmp); format!("Could not save {}: {e}", path.display()) })?;
    Ok(clean)
}

pub fn css() -> String {
    load()["themes"].as_array().map(|l| l.iter().filter_map(|t| t["css"].as_str()).collect::<Vec<_>>().join("\n")).unwrap_or_default()
}

pub fn list_json() -> Value {
    json!(load()["themes"].as_array().map(|l| l.iter().map(|t| json!({"id":t["id"],"label":t["label"]})).collect::<Vec<_>>()).unwrap_or_default())
}

#[cfg(test)]
mod tests {
    use super::*;
    fn pack(css: &str) -> Value { json!({"themes":[{"id":"x-mine","label":"Mine","css":css}]}) }
    #[test]
    fn accepts_scoped_css_and_rejects_everything_else() {
        let good = "/* Mine */\nhtml[data-theme=\"x-mine\"]{--theme-ink:#fff}\n@media(min-width:581px){html[data-theme=\"x-mine\"] #board .row{grid-template-columns:200px 1fr}}";
        assert!(clean_pack(&pack(good)).is_ok());
        for bad in ["body{display:none}", "@import 'x';", "html[data-theme=\"x-mine\"]{background:url(http://a/b)}", "html[data-theme=\"x-other\"]{}",
                    "html[data-theme=\"x-mine\"]{}</style><script>", "@font-face{}", "html[data-theme=\"x-mine\"]{c:\\41}"] {
            assert!(clean_pack(&pack(bad)).is_err(), "{bad}");
        }
        assert!(clean_pack(&pack("html[data-theme=\"x-mine\"]{mask:url(\"data:image/svg+xml,%3Csvg%3E\")}")).is_ok());
    }
    #[test]
    fn ids_must_be_namespaced_and_unique() {
        for id in ["modern", "x-", "x-a--b", "x-foo-light", "x-Bad", "x-a b"] {
            assert!(clean_pack(&json!({"themes":[{"id":id,"css":""}]})).is_err(), "{id}");
        }
        assert!(clean_pack(&json!({"themes":[{"id":"x-a","css":""},{"id":"x-a","css":""}]})).is_err());
    }
    #[test]
    fn labels_are_stripped_and_missing_file_is_empty() {
        let c = clean_pack(&json!({"themes":[{"id":"x-a","label":"<b>Hi</b>","css":""}]})).unwrap();
        assert_eq!(c["themes"][0]["label"], "bHi/b");
    }
}
