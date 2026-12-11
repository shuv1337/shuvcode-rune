# Shuvcode (Rune) sync resolutions

Run `scripts/fork-sync-triage.sh` from the fork checkout before a sync. It
fetches both remotes and reports the exact input commits, conflict paths, Rune
pin ancestry, and fork-boundary result for the raw merge preview as JSON.
`noop` means there is nothing to merge; `clean` means the preview and
boundary check passed. `mechanical` is limited to `Cargo.toml`, `Cargo.lock`, `README.md`,
`package-linux.sh`, `boot.rs` and `export_logs.rs`, and `rust-semantic`
covers other conflicts, including the other files below. Theme or settings conflicts, a failing
fork-boundary check (including violations in unresolved hunks), and invalid
or regressed Rune pins are `ui-semantic`. Rerun the boundary check after
resolving conflicts; preflight does not replace the build gates.

| File | Resolution |
| --- | --- |
| `Cargo.toml`, `Cargo.lock` | Use upstream's pin throughout when it contains the fork pin. Take the upstream lockfile, then run `cargo metadata --format-version 1` to settle workspace dependencies. |
| `README.md` | Keep the Shuvcode connection instructions, fork contract link, and upstream attribution. Accept upstream feature descriptions and omit upstream download and auto-update instructions. |
| `apps/desktop/scripts/package-linux.sh` | Keep upstream packaging behavior and use `shuvcode-rune` for the packaged executable, desktop entry, application ID, icon, and package paths. Keep the `Shuvcode-Rune-…` artifact stem and CLI bundling off by default. |
| `apps/desktop/src/workspace/lifecycle/launch/boot.rs` | Preserve `rune::set_app_id("shuvcode-rune")` on Linux and use upstream's platform conditions for the embedded icon. |
| `apps/desktop/src/workspace/system/export_logs/` | Take the split exporter. The manifest and system diagnostics use `launch::window_title()`; `perf_v1.rs` uses the `shuvcode-rune` slug like `shell/perf/export.rs`. Keep the `opencode.*` schema IDs and perf filename compatibility. |
| `apps/desktop/scripts/build-app.sh` | Take upstream's build, PGO and packaging changes. Keep `Shuvcode (Rune)`, `dev.shuv.shuvcode-rune`, the `shuvcode-rune` URL scheme, the Info.plist strings, and `shuvcode-rune` in every `--version` comparison. |
| `apps/installer/scripts/package.ps1` | Take upstream's packaging changes. Keep the `Shuvcode-Rune-…` artifact stem, `shuvcode-rune` in the `--version` check, and `OPENCODE_RUNE_BUNDLE_CLI -eq '1'` (CLI bundling off by default). |
| `apps/desktop/src/lib.rs` | Keep the fork's `theme-warm` loop over `BASE` and `DEFAULT`, adopting upstream's `palette` signatures inside it. |
| `crates/opencode-kit/src/local_service.rs` | Take upstream's loopback host arms, then keep the fork's non-loopback `h if !h.contains(['/', '@', ' '])` arm after them, the `shuvcode/` candidates ahead of `opencode/`, and the exact-base password match in `password_for_base`. |
| `apps/desktop/src/workspace/servers/sidecar/`, `plugins/pairing/` | Keep every start, restart, and stop behind `sidecar::managed()`. In particular, `disable()` must return before it reads a service registration, even when called by Settings or during startup. Pairing may only read `service get remote`. On Linux, resolve the optional packaged CLI under `<prefix>/share/shuvcode-rune`, with no fallback to another app's packaged CLI. |
| `scripts/guardrails.sh`, `scripts/guardrails/run.mjs` | Keep every new upstream check and list `fork-boundary` last. |
| Deleted upstream files | When upstream deletes a file carrying a fork edit, accept the deletion and port the edit to its successor. In the `e38782c48b` sync, `shell/diag/diagnostics.rs` became `shell/perf/` and `shell/diag/capture/`, so their `app` and `build_id` strings use `shuvcode-rune`. |
| `apps/desktop/src/shell/view/home.rs`, `home/servers.rs`, `home/projects.rs` | Take upstream's Home changes and keep the `shuv1337 fork:` All hosts hooks: `home.rs` picks `all_hosts::sessions_column` while `all_hosts::shown`; `servers::groups` heads the list with `all_hosts::row_view` and selects no server or project while it shows; `servers::focus` and a project row's press call `all_hosts::leave`; the narrow and scoped pickers say `All hosts`. `session/menu.rs`'s `open_session` switches to the row's server for good (`runtime::switch`) rather than `with_server`, so the opened page's folder check asks that server. If upstream renames `ServerData`'s cells or `Checkout`'s parked halves, follow them in `windows/peer/all_hosts.rs` and `servers/all_hosts.rs`. |
| `crates/opencode-ui/src/themes.rs` | Keep `BASE` (`oc-2`) first in the built-in picker and as the source of overlay tokens. Keep `DEFAULT` (`s2-dark`) for fresh profiles and missing themes. Include `shuvcode-themes.json` alongside upstream's assets and audit every new `DEFAULT` caller for which role it needs: an upstream caller that means OpenCode's own theme (for example a story labelled `oc-2`) takes `BASE`, and a fallback name paired with `DEFAULT` is `S2Code Dark`. `crates/opencode-ui/src/theme_swatch.rs` carries an `s2-dark` row whose light band is `oc-2`'s. |
| `crates/session-view/src/pickers/`, `features/connect/src/list_intern/model.rs`, `features/connect/src/picker_reads/wire/catalogs.rs`, `apps/desktop/src/shell/view/composer/toolbar.rs` | In `pickers/shared/accumulate.rs`, infer and show bases after explicit speed parsing and before rebuilding the index. Keep the Standard speed trigger and capitalized menu labels. Preserve explicit speeds, differing `modelID`s, and `body.service_tier` in both JSON compaction paths. Keep `[effort, speed]` in the memoized toolbar's fold budget, including its separate mic row; a chosen speed always shows, Standard only where it fits. |
| `apps/web/index.html`, `apps/web/boot.js` | Keep the Shuvcode title and PWA title. Follow upstream's bootstrap split; the shared `opencode.global.dat:language` key now lives in `boot.js`. |
| Stable-channel packaging and Windows installation | Keep upstream's packaging checks and stable artwork, but use the fork's package, launcher, bundle and URL identities. Omit the Linux Electron replacement metadata and launcher. On Windows keep the official Electron ID only for path protection and the upstream migration code; the Shuvcode stable default must never select that migration. |
| `crates/win-install/src/win/`, `apps/desktop/src/workspace/system/install.rs` | Include upstream Rune registrations in setup's overlap protection, but keep uninstall enumeration fork-only. Detached uninstall cleanup must check the root-bound Shuvcode receipt before deleting; a normal uninstall may add that marker for an older registered fork install before unregistering it. |
| `crates/opencode-ui/src/themes/web.rs` | Keep the upstream lazy fetch for the bulk catalog. Include the fork's embedded theme in both the initial and fetched picker lists; keep `oc-2` at index zero for base palette handling. |

With `rerere.enabled` and `rerere.autoupdate` set, Git can reuse resolutions on
later merges. Inspect any reused resolutions and keep the upstream merge
commit when landing the PR.
