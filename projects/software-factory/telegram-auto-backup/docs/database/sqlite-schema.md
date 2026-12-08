# Thiết kế cơ sở dữ liệu SQLite

Tài liệu chi tiết cho **Bước 1 — Mục 4** (đã cập nhật theo QA-01 bổ sung `correlation_id` và trạng thái `UPLOAD_UNCONFIRMED` phục vụ Reconciliation). Xem sơ đồ ERD tại `database-erd.mmd`.

## 1. Cấu hình SQLite bắt buộc khi khởi tạo kết nối
```sql
PRAGMA journal_mode = WAL;
PRAGMA synchronous = NORMAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;
PRAGMA temp_store = MEMORY;
```
- **Lưu ý phạm vi nguyên tử:** Giao dịch SQLite bảo đảm tính toàn vẹn dữ liệu cục bộ (không để bản ghi `file_versions` mồ côi thiếu `telegram_message_references`), nhưng **không** bảo đảm nguyên tử xuyên qua Telegram Cloud. Các trường hợp ngắt kết nối giữa lúc upload xong và trước lúc `COMMIT` được xử lý bằng `correlation_id` và trạng thái `UPLOAD_UNCONFIRMED` ở bảng `backup_items`.

## 2. Danh sách bảng (7 bảng bắt buộc + 4 bảng mở rộng thiết yếu)

### 2.1. `watch_roots` *(Bảng mở rộng)*
- `id` `INTEGER PRIMARY KEY AUTOINCREMENT`
- `root_path` `TEXT NOT NULL UNIQUE`
- `display_name` `TEXT NOT NULL`
- `is_enabled` `INTEGER NOT NULL DEFAULT 1`
- `scan_subfolders` `INTEGER NOT NULL DEFAULT 1`
- `created_at` `TEXT NOT NULL`
- `updated_at` `TEXT NOT NULL`

### 2.2. `exclusion_rules` *(Bảng mở rộng)*
- `id` `INTEGER PRIMARY KEY AUTOINCREMENT`
- `watch_root_id` `INTEGER NULL REFERENCES watch_roots(id) ON DELETE CASCADE`
- `rule_type` `TEXT NOT NULL` (`EXACT_PATH | SUBPATH_PREFIX | GLOB_PATTERN`)
- `pattern` `TEXT NOT NULL`
- `is_enabled` `INTEGER NOT NULL DEFAULT 1`
- `created_at` `TEXT NOT NULL`

### 2.3. `files` *(Bảng bắt buộc)*
- `id` `INTEGER PRIMARY KEY AUTOINCREMENT`
- `watch_root_id` `INTEGER NOT NULL REFERENCES watch_roots(id) ON DELETE RESTRICT`
- `relative_path` `TEXT NOT NULL`
- `absolute_path` `TEXT NOT NULL`
- `file_name` `TEXT NOT NULL`
- `latest_version_id` `INTEGER NULL`
- `is_deleted_on_disk` `INTEGER NOT NULL DEFAULT 0`
- `first_seen_at` `TEXT NOT NULL`
- `last_seen_at` `TEXT NOT NULL`
- `UNIQUE(watch_root_id, relative_path)`

### 2.4. `file_versions` *(Bảng bắt buộc)*
- `id` `INTEGER PRIMARY KEY AUTOINCREMENT`
- `file_id` `INTEGER NOT NULL REFERENCES files(id) ON DELETE RESTRICT`
- `version_number` `INTEGER NOT NULL`
- `sha256` `TEXT NOT NULL`
- `file_size_bytes` `INTEGER NOT NULL`
- `source_last_write_time` `TEXT NOT NULL`
- `version_date` `TEXT NOT NULL` (`YYYY-MM-DD` từ `source_last_write_time`)
- `daily_sequence` `INTEGER NOT NULL`
- `version_label` `TEXT NOT NULL` (`YYYY-MM-DD` hoặc `YYYY-MM-DD_v2`...)
- `backup_job_id` `INTEGER NOT NULL REFERENCES backup_jobs(id)`
- `created_at` `TEXT NOT NULL`
- `UNIQUE(file_id, version_number)`
- `UNIQUE(file_id, version_date, daily_sequence)`

### 2.5. `telegram_message_references` *(Bảng bắt buộc)*
- `id` `INTEGER PRIMARY KEY AUTOINCREMENT`
- `file_version_id` `INTEGER NOT NULL REFERENCES file_versions(id) ON DELETE RESTRICT`
- `chat_id` `TEXT NOT NULL`
- `message_id` `INTEGER NOT NULL`
- `remote_file_id` `TEXT NOT NULL`
- `remote_unique_file_id` `TEXT NULL`
- `document_id` `INTEGER NULL`
- `access_hash` `INTEGER NULL`
- `remote_file_name` `TEXT NOT NULL`
- `correlation_id` `TEXT NULL UNIQUE` — Khớp với `backup_items.correlation_id` phục vụ đối soát chống upload trùng
- `part_index` `INTEGER NOT NULL DEFAULT 1`
- `total_parts` `INTEGER NOT NULL DEFAULT 1`
- `uploaded_at` `TEXT NOT NULL`
- `UNIQUE(file_version_id, part_index)`

### 2.6. `backup_jobs` *(Bảng bắt buộc)*
- `id` `INTEGER PRIMARY KEY AUTOINCREMENT`
- `trigger_type` `TEXT NOT NULL` (`MANUAL | SCHEDULED | RESUMED`)
- `status` `TEXT NOT NULL` (`PENDING | RUNNING | PAUSED | COMPLETED | COMPLETED_WITH_ERRORS | FAILED | INTERRUPTED | CANCELLED`)
- `total_files_scanned` `INTEGER NOT NULL DEFAULT 0`
- `new_or_changed_files` `INTEGER NOT NULL DEFAULT 0`
- `skipped_unchanged_files` `INTEGER NOT NULL DEFAULT 0`
- `uploaded_files` `INTEGER NOT NULL DEFAULT 0`
- `failed_files` `INTEGER NOT NULL DEFAULT 0`
- `total_bytes_to_upload` `INTEGER NOT NULL DEFAULT 0`
- `bytes_uploaded` `INTEGER NOT NULL DEFAULT 0`
- `started_at` `TEXT NOT NULL`
- `finished_at` `TEXT NULL`
- `error_summary` `TEXT NULL`

### 2.7. `backup_items` *(Bảng bắt buộc — Hỗ trợ Upload Queue & Crash Reconciliation)*
- `id` `INTEGER PRIMARY KEY AUTOINCREMENT`
- `backup_job_id` `INTEGER NOT NULL REFERENCES backup_jobs(id) ON DELETE CASCADE`
- `file_id` `INTEGER NOT NULL REFERENCES files(id) ON DELETE RESTRICT`
- `source_path` `TEXT NOT NULL`
- `file_size_bytes` `INTEGER NOT NULL`
- `source_last_write_time` `TEXT NOT NULL`
- `computed_sha256` `TEXT NULL`
- `correlation_id` `TEXT NULL UNIQUE` — UUID sinh trước khi upload, gắn vào caption Telegram để đối soát khi crash trước lúc SQLite commit
- `action` `TEXT NOT NULL` (`PENDING_DECISION | UPLOAD | SKIP_UNCHANGED | SKIP_TOO_LARGE`)
- `status` `TEXT NOT NULL` (`PENDING | HASHING | QUEUED | UPLOADING | UPLOAD_UNCONFIRMED | RECONCILED_UPLOADED | UPLOADED | SKIPPED | FAILED | CANCELLED`)
- `file_version_id` `INTEGER NULL REFERENCES file_versions(id)`
- `retry_count` `INTEGER NOT NULL DEFAULT 0`
- `next_retry_at` `TEXT NULL`
- `error_code` `TEXT NULL`
- `error_message` `TEXT NULL`
- `updated_at` `TEXT NOT NULL`

*Giải thích trạng thái mới:*
- `UPLOADING`: Đang truyền dữ liệu lên Telegram.
- `UPLOAD_UNCONFIRMED`: Payload đã được đẩy đi hoặc có tín hiệu gửi, đang chờ xác nhận `message_id` cuối cùng và commit SQLite. Nếu crash ở `UPLOADING` hoặc `UPLOAD_UNCONFIRMED`, lần khởi động sau sẽ đối soát qua `correlation_id` trên Group trước khi quyết định re-upload.
- `RECONCILED_UPLOADED` (hoặc chuyển trực tiếp về `UPLOADED` kèm log): Đã tìm thấy tin nhắn khớp `correlation_id` trên Telegram trong pha Reconciliation, tái tạo bản ghi DB thành công mà không upload trùng.

### 2.8. `restore_jobs` & `restore_items` *(Bảng mở rộng)*
- `restore_jobs`: `id`, `target_directory`, `conflict_policy` (`ASK | OVERWRITE | RENAME | SKIP`), `status`, `total_items`, `completed_items`, `failed_items`, `started_at`, `finished_at`.
- `restore_items`: `id`, `restore_job_id`, `file_version_id`, `target_path`, `status` (`PENDING | WAITING_CONFLICT_DECISION | DOWNLOADING | VERIFYING | COMPLETED | SKIPPED | FAILED_HASH_MISMATCH | FAILED`), `verified_sha256`, `error_message`, `updated_at`.

### 2.9. `settings` *(Bảng bắt buộc — Không lưu secrets)*
- `key` `TEXT PRIMARY KEY`
- `value` `TEXT NOT NULL`
- `value_type` `TEXT NOT NULL` (`STRING | INTEGER | BOOLEAN | JSON`)
- `updated_at` `TEXT NOT NULL`

### 2.10. `operation_logs` *(Bảng bắt buộc)*
- `id` `INTEGER PRIMARY KEY AUTOINCREMENT`
- `level` `TEXT NOT NULL` (`INFO | WARN | ERROR`)
- `module` `TEXT NOT NULL` (`SCANNER | VERSIONING | QUEUE | TELEGRAM | RESTORE | SECURITY | RECONCILIATION | SYSTEM`)
- `job_type` `TEXT NULL` (`BACKUP | RESTORE`)
- `job_id` `INTEGER NULL`
- `message` `TEXT NOT NULL`
- `details_json` `TEXT NULL`
- `created_at` `TEXT NOT NULL`

## 3. Các chỉ mục quan trọng
```sql
CREATE INDEX idx_files_watch_root ON files(watch_root_id);
CREATE INDEX idx_file_versions_file_id ON file_versions(file_id, version_number DESC);
CREATE INDEX idx_file_versions_sha256 ON file_versions(sha256);
CREATE INDEX idx_backup_items_job_status ON backup_items(backup_job_id, status);
CREATE INDEX idx_backup_items_retry ON backup_items(status, next_retry_at);
CREATE INDEX idx_backup_items_correlation ON backup_items(correlation_id);
CREATE INDEX idx_tg_refs_version ON telegram_message_references(file_version_id);
CREATE INDEX idx_logs_created_level ON operation_logs(created_at DESC, level);
```
