#!/bin/sh
# daily: one encrypted backup a day after 2 am, or as soon as the computer is on again.
# now: one backup now.   check: restore a backup into a spare database and count it.   restore: replace the live data.
# check and restore read the private key from standard input.
set -eu
set -o pipefail
umask 077
DIR=/backups KEEP=30
log() { echo "$(date '+%F %T') $*"; }

make() {
  name="samiti-$(date +%F-%H%M%S).dump.age"
  # Login sessions are left out, so everyone logs in again after a restore.
  if pg_dump -Fc --exclude-table-data=session samiti | age -r "$BACKUP_KEY" -o "$DIR/$name.part" && mv "$DIR/$name.part" "$DIR/$name"; then
    size=$(stat -c %s "$DIR/$name")
    psql -q -d samiti -c "insert into backup_log (file, bytes) values ('$name', $size)" || log "backup made, but it could not be noted in the database"
    # Old files go only after a new one is safely written.
    find "${DIR:?}" -maxdepth 1 -name 'samiti-*.dump.age' -mtime "+$((KEEP - 1))" -delete
    log "saved $name, $size bytes"
  else
    rm -f "${DIR:?}/${name:?}.part"; log "BACKUP FAILED"; return 1
  fi
}
load() { # load <database> <file name or empty for the newest>
  file=${2:-$(ls "$DIR" | grep -E '^samiti-.*\.dump\.age$' | sort | tail -1)}
  case "$file" in ""|*/*) log "no such backup"; exit 1;; esac
  [ -f "$DIR/$file" ] || { log "no such backup: $file"; exit 1; }
  trap 'rm -f /tmp/key' EXIT
  cat > /tmp/key
  dropdb --if-exists --force "$1"; createdb "$1"
  log "opening $file"
  if ! age -d -i /tmp/key "$DIR/$file" | pg_restore --exit-on-error -d "$1"; then dropdb --force "$1"; log "RESTORE FAILED. The live data was not touched."; exit 1; fi
}
count() { psql -At -F ' ' -d "$1" -c "select table_name, (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from public.%I', table_name), false, true, '')))[1]::text from information_schema.tables where table_schema = 'public' and table_name not in ('session', 'backup_log') order by 1"; }

case "${1:-daily}" in
  daily)
    trap 'exit 0' TERM INT
    while :; do
      if [ "$(date +%H)" -ge 2 ] && ! ls "$DIR/samiti-$(date +%F)"-*.dump.age >/dev/null 2>&1; then make || true; fi
      sleep 600 & wait $!
    done ;;
  now) make ;;
  check)
    load samiti_check "${2:-}"
    count samiti_check > /tmp/backup; count samiti > /tmp/live
    echo; printf '%-20s %10s %10s\n' table backup now
    awk 'NR==FNR{b[$1]=$2;next}{printf "%-20s %10s %10s\n",$1,($1 in b)?b[$1]:"-",$2}' /tmp/backup /tmp/live
    dropdb --force samiti_check; echo; log "This backup opens and restores correctly." ;;
  restore)
    load samiti_new "${2:-}"
    old="samiti_before_$(date +%Y%m%d_%H%M%S)"
    psql -q -v ON_ERROR_STOP=1 -d postgres -c "alter database samiti allow_connections false" -c "select pg_terminate_backend(pid) from pg_stat_activity where datname in ('samiti', 'samiti_new')" \
      -c "begin; alter database samiti rename to $old; alter database samiti_new rename to samiti; commit" -c "alter database $old allow_connections true" >/dev/null
    log "Restored. The data from before is kept as $old." ;;
  *) echo "use: daily, now, check or restore"; exit 2 ;;
esac
