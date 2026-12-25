#!/usr/bin/env bash
set -euo pipefail

# Chaotic-AUR Setup
pacman-key --init
pacman-key --recv-key 3056513887B78AEB --keyserver keyserver.ubuntu.com
pacman-key --lsign-key 3056513887B78AEB
pacman -U --noconfirm 'https://cdn-mirror.chaotic.cx/chaotic-aur/chaotic-keyring.pkg.tar.zst'
pacman -U --noconfirm 'https://cdn-mirror.chaotic.cx/chaotic-aur/chaotic-mirrorlist.pkg.tar.zst'
cat >> /etc/pacman.conf <<EOF
[chaotic-aur]
Include = /etc/pacman.d/chaotic-mirrorlist
EOF
pacman -Syu --noconfirm

# Compile GSettings schemas for all pre-bundled GNOME extensions (set -e safe)
shopt -s nullglob
for schema_dir in /etc/skel/.local/share/gnome-shell/extensions/*/schemas; do
    glib-compile-schemas "$schema_dir"
done
shopt -u nullglob

# Ensure permissions allow GNOME Shell to read all bundled extensions cleanly
chmod -R a+rX /etc/skel/.local/share/gnome-shell/extensions/

# Restore +x on DING inside chroot (after mkarchiso file_permissions pass)
chmod +x /etc/skel/.local/share/gnome-shell/extensions/ding@rastersoft.com/app/ding.js


# User skeleton & services
cp -rT /etc/skel /home/live
chown -R 1010:1010 /home/live
systemctl enable bluetooth

# Flatpak Fixes
flatpak remote-delete --force flathub 2>/dev/null || true
flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
curl -fsSL https://dl.flathub.org/repo/flathub.gpg -o /tmp/flathub.gpg
flatpak remote-modify --gpg-import=/tmp/flathub.gpg flathub
rm -f /tmp/flathub.gpg

groupadd -rf autologin
usermod -aG autologin live

flatpak install -y flathub org.gtk.Gtk3theme.adw-gtk3 org.gtk.Gtk3theme.adw-gtk3-dark
plymouth-set-default-theme -R infinity-bgrt
dconf update

# BEGIN INFINITY STUDIO MANAGED SERVICES
# END INFINITY STUDIO MANAGED SERVICES
