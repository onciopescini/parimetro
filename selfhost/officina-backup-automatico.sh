#!/usr/bin/env bash
# Sull'officina: un dump ogni domenica alle 03:30 e subito dopo la prova di ripristino.
#   ./officina-backup-automatico.sh          installa (o aggiorna) il timer
#   systemctl list-timers parimetro-backup.timer      quando gira
#   journalctl -u parimetro-backup.service -n 40      com'e' andata
# I dump restano in ~/backup (ultimi 3). La copia fuori da Hetzner si fa con backup.sh --carica (R2).
set -euo pipefail
QUI="$(cd "$(dirname "$0")" && pwd)"

sudo tee /etc/systemd/system/parimetro-backup.service >/dev/null <<UNIT
[Unit]
Description=Dump del database di Parimetro e prova di ripristino
After=postgresql@17-main.service

[Service]
Type=oneshot
User=$(id -un)
Environment=PGPORT=5432
Environment="PG_DUMP_CMD=pg_dump -Fc mappabilanci"
ExecStart=$QUI/backup.sh --solo-locale
ExecStart=$QUI/prova-ripristino.sh
UNIT

sudo tee /etc/systemd/system/parimetro-backup.timer >/dev/null <<'UNIT'
[Unit]
Description=Backup settimanale di Parimetro

[Timer]
OnCalendar=Sun 03:30
Persistent=true

[Install]
WantedBy=timers.target
UNIT

sudo systemctl daemon-reload
sudo systemctl enable --now parimetro-backup.timer
systemctl list-timers parimetro-backup.timer --no-pager
