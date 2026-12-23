RC22 navigation and site cards live in panel/public/index.html, app.js and style.css.
Files editing, sorting and upload controls remain in files-v21.js.
tests/navigation-browser.test.mjs checks late responses, draft guards, responsive menus and editor controls.

RC20: app.js clears Files immediately before loading registry, tracks Files and
navigation generations and captures site/path per render. files-v21.js checks
isCurrent after list HTTP before mounting controls. unzip-ui.test delays registry
and list responses to verify old-site upload and stale-tab races are closed.

RC19 additions: public/unzip.js owns the inline Files ZIP form, progress/status,
conflict selection and lost-response reconciliation. zip-stream.mjs normalizes
root destinations and stores operation-bound private receipts; server.mjs exposes
authenticated unzip-status. public/site-input.js shares strict hostname/slug
normalization with sites.mjs. site-wizard.js reports validation inline and updates
the Websites list before Cloudflare preview. unzip-ui/site-create tests use real
isolated Panel HTTP/Chrome plus filesystem checks; no live Cloudflare writes.

# Code map

RC18: zip-stream.mjs gives yauzl sole ownership of a raw no-follow fd, awaits
its close/error and closes directly only if opening the ZIP failed. No FileHandle
can later close the same/reused fd. zip-lifecycle.test delays native close in a
child process across accepted/refused archives; it failed before the fix.

RC17: app.js tracks navigation generations so delayed dashboard telemetry or
old navigation errors cannot replace a newer Files view. node-build-browser.test
holds the actual overview response until after Files opens to reproduce the
native-discovered race. No Node build/backend/Cloudflare algorithm change.

RC16: node-build.mjs owns nested Node build staging/preview, syntax, hashes,
directory swap, bounded HTTP startup checks and conservative rollback/recovery.
node-build-state.mjs supplies the pending journal gate without blocking the
Node launcher. server.mjs rechecks the site gate inside the mutation queue and
adapts legacy deploy-stored to the safe nested-build updater. node-build.js
extends Files with typed preview/update/status/recovery, rereading after errors.
Tests cover isolated PC filesystem/HTTP/Chrome; native evidence is separate.

RC14 site onboarding: public/site-wizard.js integrates short
subdomain/site creation, automatic unused folder slug, existing domain preview/
typed apply and HTTPS status into original Websites/workspace. app.js owns modal
actions and list status; server.mjs only adds the static module allowlist entry.
Domain API/auth/ownership/rollback behavior is unchanged. site-wizard-browser.test
uses real Chrome + isolated HTTP Panel with injected domain operations, not a
phone or Internet API. Existing domains.test covers official SDK mock boundaries.

RC13: monitor.js hides unavailable resource cards/details on each refresh while
retaining valid zero values and temperature-only battery readings. doctor.mjs
checks whether the Android Termux:Boot app is installed/enabled separately from
the boot wrapper/receipt; physical reboot remains a distinct acceptance check.

M5: tools/reinstall.mjs owns verified external-backup reset plan, MHS-only service
stop/data quarantine and guarded undo; cli.mjs adds first-site/reset helpers.
tools/secure-downloads.mjs migrates only registered MHS Nginx configs to deny public
transfer archives, with config backups/reload rollback. file-policy.mjs checks
native upload guard and trusted canonical parent aliases. Adminer transport/parser
split into lazy panel/vendor/adminer.mjs; normal Panel startup avoids loading it.
tests/browser-v21.test.mjs uses existing Chrome via MHS_BROWSER_TEST_EXE for local
PC UI only; tests/reinstall/secure-downloads cover boundaries and rollback fixtures.
Build runtime needs npm only for local vendor regeneration; releases ship vendor
JS/assets/third-party notices, never node_modules or dev restic/Chrome binaries.

V2.1 Issue #2: MODULES-V21.md records candidate/license/runtime decisions;
package-lock.json pins dependencies/integrity; deployment will use local vendor
bundles, no runtime CDN/npm requirement. RC1/RC2 archives remain immutable.

M1: file-policy.mjs shared site/protected-path/no-follow/link/disk limits;
uploads.mjs adapts real Tus/FileStore with private chunk checksum staging + final
SHA256 and ownership journals. zip-stream.mjs uses yauzl lazy entries/CRC/limits
and per-site transactional unzip recovery. file-manager.mjs owns copy/move/trash/
search/Archiver downloads. frontend.mjs owns directory-only deploy/health/rollback.
files-v21.js plugs Uppy/Tus + CodeMirror into original Files; browser bundle is
lazy local, tools/build-vendor.mjs produces runtime/browser + license notices.
tests/files-v21 tests actual35/90/150/512MiB HTTP streams, disconnect/resume,
security boundaries and disk/ZIP/frontend fixtures. No native Android claim.

M2: adminer.mjs handles per-site DB provisioning/binding, staged form parsing and
bounded private FastCGI proxy; panel/tools/adminer.php verifies adapter proof and
pins site-user/socket/schema with separate PHP session. Vendored official Adminer
asset/hash/license in panel/vendor + docs/vendor. websiteWorkspace in app.js keeps
site operations within original Panel. adminer.test uses real HTTP + synthetic
FastCGI, not native PHP/MariaDB. See DATABASE-ADMIN.md for interactive limits.

M3: restic.mjs: private repository setup/ID pin/tags, bounded child CLI, SQL+files+
private manifests, verified snapshot/restore/safety rollback, retention/prune,
AES-GCM/scrypt recovery kit. scheduler.mjs + tools/scheduler-service.mjs own durable
cron/interval/job state and local operation lock. backup-v21.js extends existing
Backups; install/boot/management add/stop scheduler across source rollback.
databases.mjs adds streamed SQL input and guard scan; old archive format retained.
restic.test runs official PC restic when MHS_RESTIC_TEST_EXE is set; SQL injected.

M4: domains.mjs private token/scope, connector binding, full remote config preview/
re-read/hash/version, owned DNS/rule journal, apply/HTTPS/remove/rollback. SDK lazy
local panel/vendor/cloudflare.mjs, build entry tools/vendor-cloudflare.mjs. UI in
domains-v21.js extends original Cloudflare page; CLI domain setup/plan/apply.
domains.test uses actual official SDK with mocked fetch endpoints, no live account.

Issue #1 R1: remote-access.mjs adds strict schema2 owner-identity mapping, separate
local/remote authorizers and bounded JWKS cache. createPanelServer factory keeps
local password and remote-only SSO sessions separate. tests/panel-sso exercises
real loopback HTTP with locally signed JWT/JWKS fixture, not live Cloudflare.

R2: monitor-server.mjs owns separate mhs-monitor service; lan-monitor.mjs provides
anonymous LAN and verified remote read-only factories with route allowlists.
remote-monitor.test covers method/Host/AUD/identity/session separation and fields.

R3: cloudflare.mjs Vietnamese owner/two-app wizard + safe local route plan; no API.
doctor.mjs: bounded sanitized package/service/config/permission/HTTP denial report.
setup-entry.mjs: fresh/resume vs verified existing-MHS source upgrade dispatch.
management.mjs: independent Monitor lifecycle when source upgrades/downgrades;
boot-record.mjs: invocation receipt, explicitly not physical reboot acceptance.

- panel/src/server.mjs: original HTTP Panel, loopback, password/session/CSRF/Host.
- config.mjs: separate MHS data marker and registry, MHC import refusal.
- security.mjs / zip.mjs: inherited scrypt, path and archive boundaries.
- sites.mjs / system.mjs: independent sites, files, Nginx, runit, local Monitor.
- databases.mjs / backups.mjs: local database and backup adapters.
- remote-access.mjs: exact Host + RS256 Access issuer/AUD/expiry/JWKS.
- panel/public: original layout/CSS/helpers/file manager, single-node pages.
- tests/standalone.test.mjs: isolated PC and real loopback HTTP tests.

Runtime belongs outside source. No Cluster runtime or Worker deployment exists.

S2: hosting.mjs owns standalone PHP/Nginx config and private WordPress config;
databases.mjs restricts import/dump to each MHS schema's own local socket user.
sites.mjs stages ZIP/CRC/SHA, rejects managed-site/private config imports and keeps
previous code. tools/cloudflare.mjs uses hidden connector input, token-file and
original origin JWT adapter; no Cloudflare API/Worker credentials. Tests/hosting
are PC fixtures, not native PHP/SQL/WordPress acceptance.

V2 Website Manager: updateSite validates hostname/port/relative Node entry and
private env; tools/node-app.mjs launches app without shell interpolation.
wordpress.mjs downloads only official WordPress HTTPS endpoints and verifies core
checksums; wordpress-install.php accepts fresh admin input on stdin. No WP-CLI
phar, MHC credentials or hosted controller required. Native acceptance NOT RUN.

archive.mjs: bounded checksummed MHS gzip archive with path-safe extraction.
backups.mjs: per-site safety backup, restore/upload/readback, SQL/files rollback,
maintenance journal. Backup/restore reuses original authenticated Panel endpoints.
tests/backup.test.mjs: real isolated files + injected SQL adapter failure.

tools/install.mjs: fresh/resume admin/own DB/config/services/Boot/health.
release.mjs / extract-release.mjs: source manifest/SHA/path bounds.
upgrade.mjs: current pointer/restart/health/automatic rollback, no SQL changes.
operation.mjs: local lock shared with Panel mutation queue.
build-release.mjs: committed Git blobs only → checksummed bundle/bootstrap.
scripts/bootstrap.sh.in / boot.sh: official Termux packages, MHS-owned runit.
cli.mjs: status/service/cloudflare/password/monitor/upgrade/rollback/recovery.
install-upgrade.test / package-smoke.mjs: PC fixtures, not Android acceptance.

RC3 deployment: panel/src/node-setup.mjs stages locked production npm dependencies,
privately binds owned DB/socket configuration and restarts/probes the owned site.
panel/public/node-setup.js guides Files/site workspace users through these steps.
panel/src/sql-imports.mjs owns bounded private chunks and durable SQL jobs;
panel/public/sql-import.js shows transfer and backup/import/recovery phases.
tests/node-setup, sql-imports, deploy-browser cover these boundaries.
Operator steps: docs/NODE-DEPLOY.md.
