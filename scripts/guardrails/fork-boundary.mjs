// Executable fork-boundary check for shuv1337/shuvcode-rune (fork of anomalyco/opencode-rune).
// Fails if canonical Shuvcode (Rune) identity drifts, retired upstream branding reappears in
// canonical surfaces, deliberate fork deltas are undone by an upstream merge, or preserved
// compatibility/provenance boundaries break.
//
// Runs on Bun or Node >= 18. Wired into scripts/guardrails/run.mjs.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(fileURLToPath(new URL("../..", import.meta.url)));
const args = process.argv.slice(2);
if (args.length !== 0 && !(args.length === 2 && args[0] === "--tree" && /^[0-9a-f]{40}$/.test(args[1]))) {
  console.error("Usage: fork-boundary.mjs [--tree <tree-sha>]");
  process.exit(2);
}

// Triage can check a git merge-tree result without checking it out.
const tree = args[1];
function git(...args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" });
}
const treePaths = tree && new Set(git("ls-tree", "-rz", "--name-only", tree).split("\0"));
const errors = [];

function exists(relPath) {
  return treePaths ? treePaths.has(relPath) : existsSync(join(root, relPath));
}

function read(relPath) {
  if (!exists(relPath)) {
    errors.push(`missing required file: ${relPath}`);
    return null;
  }
  return tree ? git("show", `${tree}:${relPath}`) : readFileSync(join(root, relPath), "utf8");
}

function mustContain(relPath, needle, reason) {
  const text = read(relPath);
  if (text === null) return;
  if (!text.includes(needle)) {
    errors.push(`${relPath}: missing ${JSON.stringify(needle)} (${reason})`);
  }
}

function mustNotContain(relPath, needle, reason) {
  const text = read(relPath);
  if (text === null) return;
  if (text.includes(needle)) {
    errors.push(`${relPath}: contains retired ${JSON.stringify(needle)} (${reason})`);
  }
}

// 1. Provenance & fork contract docs
mustContain("docs/fork-contract.md", "shuv1337/shuvcode-rune", "fork contract repository");
mustContain("docs/fork-contract.md", "anomalyco/opencode-rune", "upstream provenance");
mustContain("LICENSE", "MIT License", "MIT license preserved");
if (!exists("THIRD_PARTY_NOTICES.md")) {
  errors.push("missing THIRD_PARTY_NOTICES.md");
}
mustContain("README.md", "Shuvcode (Rune)", "canonical README title");
mustContain("README.md", "anomalyco/opencode-rune", "upstream attribution in README");
mustNotContain("README.md", "anoma.ly/release/opencode/desktop-rune", "upstream release download links");

// 2. Canonical product identity + compatibility scheme (crates/win-install/src/product.rs)
mustContain("crates/win-install/src/product.rs", 'PUBLISHER: &str = "Shuvcode"', "canonical Windows publisher");
mustContain("crates/win-install/src/product.rs", 'HOMEPAGE: &str = "https://github.com/shuv1337/shuvcode-rune"', "canonical homepage");
mustContain("crates/win-install/src/product.rs", 'FAMILY: &str = "dev.shuv.shuvcode-rune"', "canonical bundle/AUMID family");
mustContain("crates/win-install/src/product.rs", '"Shuvcode (Rune)"', "canonical default display name");
mustContain("crates/win-install/src/product.rs", 'own("shuvcode-rune", \'-\')', "canonical URL scheme");
mustContain("crates/win-install/src/product.rs", 'OPENCODE_SCHEME: &str = "opencode"', "preserved compatibility scheme");
mustNotContain("crates/win-install/src/product.rs", 'FAMILY: &str = "anomaly.opencode-rune"', "retired upstream family");
mustNotContain("crates/win-install/src/product.rs", 'None => "OpenCode (Rune)"', "retired upstream default name");

// 3. Isolated profile directories + shared browser engine compatibility (dirs.rs & install.rs)
mustContain("apps/desktop/src/workspace/system/dirs.rs", 'APP_ID: &str = "shuvcode-rune"', "canonical data dir id");
mustContain("apps/desktop/src/workspace/system/dirs.rs", 'DEBUG_APP_ID: &str = "shuvcode-rune.debug"', "canonical debug data dir id");
mustContain("apps/desktop/src/workspace/system/dirs.rs", '"dev.shuv.shuvcode-rune"', "canonical macOS updates cache bundle");
mustContain("apps/desktop/src/workspace/system/dirs.rs", '"co.anomaly.opencode"', "preserved shared browser engine dir");
mustContain("apps/desktop/src/workspace/system/dirs.rs", '"ai.opencode.desktop"', "preserved official desktop seed dirs");
mustNotContain("apps/desktop/src/workspace/system/dirs.rs", 'APP_ID: &str = "rune-opencode"', "retired upstream data dir id");
mustNotContain("apps/desktop/src/workspace/system/dirs.rs", '"anomaly.opencode-rune"', "retired upstream bundle id");
mustContain("apps/desktop/src/workspace/system/install.rs", 'strip_prefix("dev.shuv.shuvcode-rune.")', "canonical uninstall folder lookup");
mustNotContain("apps/desktop/src/workspace/system/install.rs", 'strip_prefix("anomaly.opencode-rune.")', "retired upstream uninstall prefix");

// 4. Desktop boot identity (boot.rs, telemetry.rs, web.rs)
mustContain("apps/desktop/src/workspace/lifecycle/launch/boot.rs", 'shuvcode-rune {} ({})', "canonical --version output");
mustContain("apps/desktop/src/workspace/lifecycle/launch/boot.rs", 'rune::set_app_id("shuvcode-rune")', "canonical Linux app_id");
mustContain("apps/desktop/src/workspace/lifecycle/launch/boot.rs", 'let fallback = "Shuvcode (Rune)";', "canonical wasm window title");
mustContain("crates/opencode-platform/src/telemetry.rs", 'otlp_lite::start("shuvcode-rune"', "canonical telemetry service name");
mustContain("crates/opencode-storage/src/web.rs", 'const DB: &str = "shuvcode-rune-storage";', "canonical web IndexedDB name");
mustContain("apps/desktop/src/shell/perf/export.rs", 'app: "shuvcode-rune"', "canonical perf export app slug");
mustContain("apps/desktop/src/shell/diag/capture/io.rs", 'format!("shuvcode-rune/{ver}', "canonical .runecap build id");
mustNotContain("apps/desktop/src/shell/diag/capture/io.rs", 'format!("opencode-rune/{ver}', "retired upstream .runecap build id");

// 5. Web app identity + compatibility auth username
mustContain("apps/web/index.html", "<title>Shuvcode (Rune)</title>", "canonical web title");
mustContain("apps/web/index.html", 'value="opencode"', "preserved HTTP Basic auth username");
mustContain("apps/web/boot.js", "opencode.global.dat:language", "preserved locale localStorage key");
mustContain("apps/web/pwa/manifest.webmanifest", '"name": "Shuvcode (Rune)"', "canonical PWA name");
mustContain("apps/web/pwa/manifest.webmanifest", '"short_name": "Shuvcode"', "canonical PWA short_name");

// 6. Packaging scripts
mustContain("apps/desktop/scripts/package-linux.sh", 'expected="shuvcode-rune $version', "canonical Linux --version check");
mustContain("apps/desktop/scripts/package-linux.sh", 'stem="$out/Shuvcode-Rune-$version-linux-$arch"', "canonical Linux artifact stem");
mustNotContain("apps/desktop/scripts/package-linux.sh", "OpenCode-Rune-", "retired Linux artifact stem");
mustContain("apps/desktop/scripts/package-linux.sh", "Name=Shuvcode (Rune)", "canonical Linux .desktop name");
mustContain("apps/desktop/scripts/package-linux.sh", "Package: shuvcode-rune", "canonical deb package name");
mustContain("apps/desktop/scripts/package-linux.sh", "OPENCODE_RUNE_BUNDLE_CLI:-0", "fork delta: do not bundle opencode-cli by default");
mustContain("apps/desktop/scripts/build-app.sh", 'APP_NAME=${OPENCODE_RUNE_APP_NAME:-Shuvcode (Rune)}', "canonical macOS app name");
mustContain("apps/desktop/scripts/build-app.sh", 'BUNDLE_ID=${OPENCODE_RUNE_BUNDLE_ID:-dev.shuv.shuvcode-rune}', "canonical macOS bundle id");
mustContain("apps/desktop/scripts/build-app.sh", "OPENCODE_RUNE_BUNDLE_CLI:-0", "fork delta: macOS does not bundle opencode-cli by default");
mustContain("apps/installer/scripts/package.ps1", '$stem = "Shuvcode-Rune-$version-windows-$Arch"', "canonical Windows artifact stem");

// 7. Deliberate fork deltas (sidecar disabled, shuvcode discovery, port 4919, upstream updater disabled)
const sidecarPath = "apps/desktop/src/workspace/servers/sidecar/mod.rs";
const sidecar = read(sidecarPath);
if (sidecar !== null && !/pub fn managed\(\) -> bool \{\s*(?:\/\/[^\n]*\n\s*)*false\s*\}/.test(sidecar)) {
  errors.push(`${sidecarPath}: sidecar::managed() must unconditionally return false`);
}
if (sidecar !== null) {
  if (!/pub fn disable\(\) \{\s*(?:\/\/[^\n]*\n\s*)*if !managed\(\) \{\s*return;\s*\}/.test(sidecar)) {
    errors.push(`${sidecarPath}: disable() must return before touching an unmanaged service`);
  }
  if (!/pub fn shutdown_on_quit\(stop_service: bool\) \{\s*dispose\(\);\s*if !stop_service \|\| !managed\(\) \{\s*return;\s*\}/.test(sidecar)) {
    errors.push(`${sidecarPath}: shutdown_on_quit() must not stop an unmanaged service`);
  }
}
mustContain("plugins/pairing/app.js", "// shuv1337 fork: never change or start a local OpenCode service", "fork delta: Pairing never changes or starts a local OpenCode service");
mustNotContain("plugins/pairing/app.js", 'kind: "set-remote"', "fork delta: Pairing setRemote must not dispatch a service change");
mustContain("plugins/pairing/app.js", 'args: [...cli.args, "service", "get", "remote"]', "fork delta: Pairing runs only the read-only service command");
mustNotContain("plugins/pairing/app.js", 'program: "opencode"', "fork delta: Pairing must not fall back to the official desktop in PATH");
const localService = read("crates/opencode-kit/src/local_service.rs");
if (localService !== null) {
  const shuvPaths = [...localService.matchAll(/\.join\("shuvcode"\)/g)];
  const ocIdx = localService.indexOf('.join("opencode")');
  if (shuvPaths.length !== 2 || ocIdx === -1 || shuvPaths.some((path) => path.index > ocIdx)) {
    errors.push("crates/opencode-kit/src/local_service.rs: both shuvcode/service.json paths must precede opencode/service.json");
  }
  if (!localService.includes("let svc_port = local_port(&svc.base)?;")) {
    errors.push("crates/opencode-kit/src/local_service.rs: password port aliases must require a loopback service base");
  }
}
mustContain("crates/opencode-kit/src/client.rs", 'DEFAULT_SERVER: &str = "http://127.0.0.1:4919"', "fork delta: Shuvcode default port 0x1337");
mustContain("features/egg/src/view.rs", 'shuv1337 fork: "shuvcode" wordmark', "canonical shuvcode new-session wordmark");
mustContain("features/egg/src/draw.rs", 'shuv1337 fork: "shuvcode" logo blocks', "canonical shuvcode animated wordmark");
mustContain("features/egg/src/pins/mod.rs", 'shuv1337 fork: the "shuvcode" wordmark', "canonical shuvcode 3D pin board");
mustContain("features/settings/src/pages/about.rs", "['s', 'h', 'u', 'v', 'c', 'o', 'd', 'e']", "canonical shuvcode About wordmark");
mustContain("crates/opencode-ui/src/themes.rs", 'BASE: &str = "oc-2"', "OpenCode stays the base theme every other lays its tokens over");
mustContain("crates/opencode-ui/src/themes.rs", 'DEFAULT: &str = "s2-dark"', "fork delta: S2Code Dark is the default theme");
mustContain("crates/opencode-ui/src/themes.rs", 'include_str!("../../../apps/desktop/assets/shuvcode-themes.json")', "fork delta: bundled fork themes");
// Home's All hosts list and its hooks in upstream's Home.
mustContain("apps/desktop/src/shell/view/home.rs", "all_hosts::sessions_column(", "fork delta: All hosts sessions pane");
mustContain("apps/desktop/src/shell/view/home/servers.rs", "all_hosts::row_view(", "fork delta: All hosts row heads the grouped projects");
mustContain("apps/desktop/src/shell/view/home/servers.rs", "all_hosts::leave(", "fork delta: choosing a server leaves All hosts");
mustContain("apps/desktop/src/shell/view/home/projects.rs", "all_hosts::leave(", "fork delta: choosing a project leaves All hosts");
mustContain("apps/desktop/src/workspace/projects.rs", "all_hosts::register(", "fork delta: All hosts state and poll registered");
mustContain("apps/desktop/src/session/menu.rs", "crate::servers::runtime::switch(self, server);", "fork delta: a menu's Open works against the session's server for good");
// GPT service tiers as speeds and the composer entry point at standard speed.
mustContain("crates/session-view/src/pickers/shared/accumulate.rs", "tier_speeds::infer(models, &mut self.speeds);", "fork delta: infer unmarked service tiers");
mustContain("crates/session-view/src/pickers/mod.rs", "mod tier_speeds;", "fork delta: service-tier inference module");
mustContain("crates/session-view/src/pickers/view.rs", 'el().key("speed-slot").hover_group_focus()', "fork delta: reveal the Standard speed trigger in the composer");
mustContain("crates/session-view/src/pickers/shared/accumulate.rs", "tier_speeds::show_bases(", "fork delta: a shown speed keeps its base shown");
mustContain("crates/session-view/src/pickers/host.rs", 'Item::new(id.clone(), capitalize(&id))', "fork delta: speed menu labels match the trigger");
mustContain("apps/desktop/src/shell/view/composer/toolbar.rs", "[effort, speed]: [Option<&str>; 2]", "fork delta: the speed button is budgeted in the toolbar folds");
mustContain("apps/desktop/src/shell/view/composer/toolbar.rs", ".filter(|_| speed_shows)", "fork delta: Standard speed shows only where it fits");
mustContain("features/connect/src/list_intern/model.rs", 'v["body"]["service_tier"]', "fork delta: preserve tier evidence in compact catalogs");
mustContain("features/connect/src/picker_reads/wire/catalogs.rs", 'm.service_tier = sc.read_opt_string(bd)?', "fork delta: preserve tier evidence in streaming catalogs");
const forkThemes = read("apps/desktop/assets/shuvcode-themes.json");
if (forkThemes !== null) {
  try {
    const list = JSON.parse(forkThemes);
    const s2 = Array.isArray(list) ? list.find((t) => t && t.id === "s2-dark") : undefined;
    if (!s2 || s2.name !== "S2Code Dark" || typeof s2.dark !== "object" || typeof s2.light !== "object") {
      errors.push('apps/desktop/assets/shuvcode-themes.json: must carry { id: "s2-dark", name: "S2Code Dark", light, dark }');
    } else if (s2.dark["background-bg-base"] !== "#0c1119ff") {
      errors.push("apps/desktop/assets/shuvcode-themes.json: S2Code Dark canvas (background-bg-base) must stay #0c1119");
    }
  } catch (e) {
    errors.push(`apps/desktop/assets/shuvcode-themes.json: ${e.message}`);
  }
}
const updaterPlatform = read("features/updater/src/platform.rs");
if (updaterPlatform !== null && !/fn fork_updater_enabled\(\) -> bool \{\s*(?:\/\/[^\n]*\n\s*)*false\s*\}/.test(updaterPlatform)) {
  errors.push("features/updater/src/platform.rs: fork_updater_enabled() must return false so fork never auto-updates from anoma.ly");
}

if (errors.length > 0) {
  for (const err of errors) console.error(`  FAIL   ${err}`);
  console.error(`fork-boundary: ${errors.length} error(s)`);
  process.exit(1);
}

console.log("fork-boundary: ok (canonical Shuvcode (Rune) identity, compatibility boundaries, and fork deltas intact)");
