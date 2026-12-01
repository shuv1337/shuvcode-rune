# Shuvcode (Rune) sync resolutions

Run `scripts/fork-sync-triage.sh` from the fork checkout before a sync. It
fetches both remotes and reports the exact input commits, conflict paths, Rune
pin ancestry, and fork-boundary result for the raw merge preview as JSON.
`noop` means there is nothing to merge; `clean` means the preview and
boundary check passed. `mechanical` is limited to the known files below, and
`rust-semantic` covers other conflicts. Theme or settings conflicts, a failing
fork-boundary check (including violations in unresolved hunks), and invalid
or regressed Rune pins are `ui-semantic`. Rerun the boundary check after
resolving conflicts; preflight does not replace the build gates.

| File | Resolution |
| --- | --- |
| `Cargo.toml`, `Cargo.lock` | Use upstream's pin throughout when it contains the fork pin. Take the upstream lockfile, then run `cargo metadata --format-version 1` to settle workspace dependencies. |
| `README.md` | Keep the Shuvcode connection instructions, fork contract link, and upstream attribution. Accept upstream feature descriptions and omit upstream download and auto-update instructions. |
| `apps/desktop/scripts/package-linux.sh` | Keep upstream packaging behavior and use `shuvcode-rune` for the packaged executable, desktop entry, application ID, icon, and package paths. Keep CLI bundling off by default. |
| `apps/desktop/src/workspace/lifecycle/launch/boot.rs` | Preserve `rune::set_app_id("shuvcode-rune")` on Linux and use upstream's platform conditions for the embedded icon. |
| `apps/desktop/src/workspace/system/export_logs.rs` | Use upstream's export logic with `Shuvcode (Rune)` in the manifest. |
| `crates/opencode-ui/src/themes.rs` | Keep `BASE` (`oc-2`) first in the built-in picker and as the source of overlay tokens. Keep `DEFAULT` (`s2-dark`) for fresh profiles and missing themes. Include `shuvcode-themes.json` alongside upstream's assets and audit every new `DEFAULT` caller for which role it needs. |

With `rerere.enabled` and `rerere.autoupdate` set, Git can reuse resolutions on
later merges. Inspect any reused resolutions and keep the upstream merge
commit when landing the PR.
