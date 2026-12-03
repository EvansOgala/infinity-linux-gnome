#!/bin/bash

MARKER="$HOME/.config/infinity/.firstboot_done"

if [ ! -f "$MARKER" ]; then
    mkdir -p "$(dirname "$MARKER")"

    xdg-user-dirs-update --force
    if [ "$USER" = "live" ]; then
        pkexec calamares -d &
    fi

    touch "$MARKER"
fi
