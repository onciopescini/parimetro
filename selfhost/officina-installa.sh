#!/usr/bin/env bash
# Prepara un server Debian 13 come officina di Parimetro: utente di lavoro, SSH solo con chiave, firewall,
# aggiornamenti di sicurezza automatici, Postgres 17 con PostGIS che ascolta solo in locale.
# Si puo' rilanciare: ogni passo controlla se e' gia' fatto.
#
#   ssh root@SERVER 'bash -s' < officina-installa.sh           installa (root resta raggiungibile)
#   ssh parimetro@SERVER 'sudo bash -s chiudi' < officina-installa.sh
#        chiude l'accesso di root. Solo DOPO aver provato che "ssh parimetro@SERVER sudo true" funziona.
#
# Il database non e' mai esposto su Internet: si raggiunge con un tunnel SSH (docs/operazioni.md).
set -euo pipefail
UTENTE=parimetro
export DEBIAN_FRONTEND=noninteractive

if [ "${1:-}" = "chiudi" ]; then
  [ "${SUDO_USER:-}" = "$UTENTE" ] || { echo "✗ da lanciare come $UTENTE con sudo: prova che l'accesso funziona"; exit 1; }
  # 00-: sshd tiene il primo valore letto, quindi questo file deve venire prima di quelli di cloud-init
  printf 'PermitRootLogin no\nPasswordAuthentication no\nKbdInteractiveAuthentication no\nX11Forwarding no\n' \
    > /etc/ssh/sshd_config.d/00-parimetro.conf
  sshd -t && systemctl reload ssh
  sshd -T | grep -E '^(permitrootlogin|passwordauthentication|kbdinteractiveauthentication) '
  exit 0
fi

apt-get update -q
apt-get -yq upgrade
apt-get install -yq sudo ufw unattended-upgrades postgresql-17 postgresql-17-postgis-3 \
  git python3-venv tmux curl ca-certificates

# Utente di lavoro: entra con le stesse chiavi di root
id "$UTENTE" >/dev/null 2>&1 || adduser --disabled-password --gecos "" "$UTENTE"
install -d -m 700 -o "$UTENTE" -g "$UTENTE" "/home/$UTENTE/.ssh"
install -m 600 -o "$UTENTE" -g "$UTENTE" /root/.ssh/authorized_keys "/home/$UTENTE/.ssh/authorized_keys"
echo "$UTENTE ALL=(ALL) NOPASSWD:ALL" > /etc/sudoers.d/90-parimetro
chmod 440 /etc/sudoers.d/90-parimetro
visudo -cq

# Firewall: entra solo SSH
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw --force enable

# Correzioni di sicurezza ogni giorno
printf 'APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";\n' \
  > /etc/apt/apt.conf.d/20auto-upgrades

# 2 GB di swap: un import grosso rallenta invece di essere ucciso
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# Postgres su misura per 4 GB di RAM, solo in locale. Fuso orario come le date dei dati.
cat > /etc/postgresql/17/main/conf.d/parimetro.conf <<'CONF'
listen_addresses = 'localhost'
shared_buffers = 1GB
effective_cache_size = 2500MB
maintenance_work_mem = 256MB
work_mem = 32MB
max_wal_size = 2GB
random_page_cost = 1.1
CONF
timedatectl set-timezone Europe/Rome
systemctl restart postgresql@17-main

# L'utente di lavoro entra nel database senza password, dal socket locale (peer)
cd /
sudo -u postgres psql -Atc "select 1 from pg_roles where rolname='$UTENTE'" | grep -q 1 \
  || sudo -u postgres createuser --superuser "$UTENTE"
install -d -m 750 -o "$UTENTE" -g "$UTENTE" "/home/$UTENTE/backup"

echo "✔ officina pronta"
sudo -u postgres psql -Atc "select version()"
ufw status | head -8
