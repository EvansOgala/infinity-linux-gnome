#!/usr/bin/env bash
set -euo pipefail

# Only act if root is btrfs and fstab is missing subvol= options
if findmnt -n -o FSTYPE / | grep -q '^btrfs$' && ! grep -q 'subvol=' /etc/fstab; then
    genfstab -U / > /etc/fstab
    echo "tmpfs /tmp tmpfs defaults,noatime,mode=1777 0 0" >> /etc/fstab
fi
