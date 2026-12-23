## MHS 2.1.0-rc.22

- Điện thoại rộng tối đa 700 px dùng thanh điều hướng dưới cùng. Chọn Thêm để mở Database, Dịch vụ, Backup, Cloudflare, Cài đặt và đăng xuất.
- Tổng quan hiển thị trạng thái tiến trình và thời điểm bản sao đã xác minh gần nhất trên máy. Monitor giữ tối đa 60 mẫu khi xem Tổng quan hoặc Monitor. Dữ liệu nằm trong bộ nhớ của trang, không ghi lịch sử lên điện thoại.
- Websites có tìm kiếm, lọc loại và trạng thái DNS. Thao tác khác chứa cấu hình, cài WordPress, sao lưu, khôi phục và xóa khi áp dụng.
- Files thu gọn tải lên trên điện thoại, bổ sung sắp xếp, menu từng mục và chỉnh sửa toàn màn hình. Bản nháp chưa lưu có cảnh báo từ RC21 và không được lưu vào bộ nhớ trình duyệt.

## RC21

Protect unsaved CodeMirror and .env edits, isolate late navigation responses and repair Files labels.

# MHS 2.1.0-rc.20

- Remove old Files upload/actions synchronously when switching site/directory,
  before registry/list network waits. Capture the requested site/path and ignore
  stale Files responses after a newer location/tab is selected.
- A delayed real Chrome registry response verifies no old upload control remains;
  a delayed Files response cannot replace the newer Websites tab. Guided unzip,
  creation and Node build Chrome targeted regressions PASS. Keep RC19 immutable.

# MHS 2.1.0-rc.19

- Replace chained unzip prompts with a destination/preview/overwrite form, inline
  progress, durable result and explicit Files refresh. Accept blank, dot and slash
  as site root. Destination changes invalidate the preview.
- Give unzip requests operation IDs and private terminal receipts. Lost-response
  retries return the original result without extracting again. Read authenticated,
  sanitized status; interrupted preparation remains recoverable. Keep CRC, path,
  private/Cluster guards, overwrite confirmation and per-file rollback.
- Normalize pasted root URLs/case in website creation, show validation in the form,
  refresh the site list immediately and reconcile a lost successful create reply.
- PC isolated filesystem/HTTP and mobile-width Chrome checks PASS. Android and
  Internet verification are recorded separately in LIVE-PROGRESS.md.

# MHS 2.1.0-rc.18

- Transfer a raw no-follow file descriptor to the ZIP reader and await its single
  close. Remove the competing FileHandle close/GC ownership that caused native
  EBADF, Panel restart/session loss and possible descriptor reuse races.
- Isolated child-process regression delays native close callbacks on valid and
  rejected ZIPs, checks no pending close on return and preserves a reused sentinel.
  Existing ZIP/Node/frontend/Chrome targeted checks PASS.

# MHS 2.1.0-rc.17

- Ignore delayed dashboard data/errors after the user navigates away, preserving
  Files and its ongoing update/result controls on slower Android telemetry.
- Reproduce with a delayed real Chrome response; Node update/rollback and website
  wizard regressions PASS. Keep RC16 artifacts immutable.

# MHS 2.1.0-rc.16

- Replace only dist for nested Node backends; preserve dependencies/env/media/SQL,
  remove stale assets, restart with HTTP retries, auto rollback and durable recovery.
- Add original Files preview/typed update/status/rollback. Re-read status after
  a lost response and block queued site mutations while recovery is pending.
- Keep frontend backend-overlap protection; route cached legacy deploy-stored
  through the safe updater. No runtime dependency or historical artifact changes.

# MHS 2.1.0-rc.15

- Native X7B verification found that existing manually published websites have
  no API ownership journal. Label that state as unrecorded via API rather than
  local-only; do not infer Internet availability from missing API configuration.
  Keep existing manual DNS/routes and RC14 artifacts unchanged.

# MHS 2.1.0-rc.14

- Add a website from a short subdomain in the configured zone; generate its unused
  folder code and show Node entrypoint only when relevant.
- Continue directly to the existing DNS/Tunnel preview and typed hostname apply.
  Reopen Publish/HTTPS from each site, with clear local/published/verified/recovery
  states, deployment next steps and one-time API setup guidance.
- Preserve the site after publishing errors and re-read state after a lost apply
  response. Do not offer another apply for published or recovery states.
- Reuse the original Panel and existing domain/auth/ownership/rollback logic.
  No new dependencies, runtime imports or changes to older immutable releases.

# MHS 2.1.0-rc.2 ? Xiaomi 11T installation fixes

- Install `php-gd`; require GD/mysqli/curl/mbstring/zip during native install health
  and show individual extension checks in doctor. Missing packages no longer
  silently appear ready for WordPress image processing.
- Allow the exact public `SecretStream` class directory used by official
  sodium_compat, while retaining private-name, traversal, symlink, CRC and size
  guards. Actual WordPress 7.1.4: 4,250 streamed entries and 3,338 core checksums PASS.
- Export Termux `LOGDIR` before starting runit from Boot/non-login SSH. Existing
  stock SSH keys/service choices are preserved; doctor identifies a disabled SSH
  service instead of treating it as an Android crash.
- Fresh install marks stock nginx/php-fpm/mysqld down and also stops an already
  supervised instance before starting the MHS equivalents. Unknown/orphaned
  processes are not killed. A stop failure refuses startup for operator review.
- 12 targeted PC regression tests PASS. Full fresh RC2 Android installation and
  physical reboot remain NOT RUN; Wi-Fi loss/Android process termination cannot
  be repaired or certified by these source changes. Existing 11T RC1 deployment
  supplied the reported problems; no production or Cluster state was changed.
- Earlier release artifacts remain immutable. Follow the new pinned RC2 command
  in INSTALL.md; rerunning an old pinned command continues to install the old code.

# MHS2.1.0-rc.1

- Original Panel: site workspace, Files Uppy/Tus512MiB + SHA/resume, folder upload,
  ZIP streaming/preview/collision/rollback, trash/download, CodeMirror; frontend
  replacement riêng giữ backend/env/storage/SQL.
- Site-scoped Adminer6.2 qua cùng xác thực/CSRF Panel và private FPM socket.
- Restic mã hóa, SQL streaming512MiB, verify/safety restore/retention/recovery kit;
  scheduler cron/timezone/chu kỳ với journal, no overlap và retry gián đoạn.
- Official Cloudflare SDK tùy chọn: scoped token riêng connector, exact hostname
  preview/apply/HTTPS/remove, giữ toàn bộ ingress khác, ownership/rollback có điều kiện.
- First-site wizard, reset cách ly riêng MHS sau backup ngoài máy, rollback source.
- Trusted Android parent-path aliases; reserve9092/9093; bảo vệ khóa/private files
  và chặn Nginx tải các gói ZIP/SQL/backup đã upload, migration cấu hình có backup.

Runtime JS/assets vendor cục bộ, không CDN/npm trên máy đích. Legacy website,
WordPress/Node/SQL/backup và Access/Monitor được giữ. RC1/RC2 V2.0 bất biến.
PC tests không chứng nhận Android/PHP/MariaDB/Adminer/Internet; xem ACCEPTANCE.
WP-CLI/wildcard automation chưa bật. Chuyển config/URL WordPress độc lập thủ công.

## 2.1.0-rc.3

Guided Node deployment in original Panel Files/site workspace: locked first-use
production dependencies, private owned database/socket binding and restart/HTTP
verification. Bounded512MiB SQL uploads,8MiB SHA256 chunks, background backup,
import progress, rollback and interruption recovery guards. No runtime data or
credentials in release. See NODE-DEPLOY.md for application requirements.

## 2.1.0-rc.4

Fix native source upgrade management paths: rewrite the Panel run script after
switching source and resolve current before writing Panel/Monitor/scheduler paths.
This also makes rollback start historical entrypoints correctly. Data services,
websites and Tunnel are outside the management restart scope. Use the new pinned
installer to upgrade older code; do not modify a historical release in place.

RC5: direct .env file upload in guided Node deployment, private64KiB file storage,
Node built-in dotenv parsing before child launch; managed DB/URL overrides and
site-owned PORT retain precedence. No plaintext file/API value echo. SQL native
failure on a17.3MB INSERT exceeded the existing16MiB packet: client128MiB budget,
temporary scoped root-socket server allowance with finally restoration, fresh
service128MiB default. SQL diagnostics expose numeric code/line only. Fresh
service paths are also resolved before launch. Earlier artifacts unchanged.

## 2.1.0-rc.6

ZIP extraction now probes private staging filesystem case sensitivity. Android
private storage preserves distinct media paths such as TVCHH/tvchh; case-insensitive
filesystems still reject aliases. Exact duplicates, file/directory collisions,
traversal, private paths, links, CRC, byte/count and expansion-ratio limits remain
blocked. A332MB sheets ZIP failed on the previous unconditional lowercase map,
not on the512MiB upload or2GiB expanded-size limits.

## 2.1.0-rc.7

Files now includes an authenticated .env editor and Node restart/HTTP check.
The editor shows effective file + legacy managed environment, privately backs up
old values, and on save consolidates them into the uploaded .env file. It keeps
reserved-variable/size guards; normal file download/public paths still deny .env.
No secrets are logged or included in release. Update only dist when that is the
application's deployment layout; sheets remains alongside dist in app root.

## 2.1.0-rc.8

Fresh install and source upgrade/rollback now reconcile owned CLI and Termux:Boot
wrappers through current, instead of pinning them to the first installed release.
Supervised Node server entrypoints retain resolved version paths. Foreign launchers
and boot scripts remain protected.6 installer/upgrade/remote regression tests PASS;
89 JavaScript syntax checks PASS. Physical reboot still requires device acceptance.
