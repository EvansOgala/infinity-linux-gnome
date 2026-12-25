[[ -f ~/.bashrc ]] && . ~/.bashrc

if [[ -z $DISPLAY && -z $WAYLAND_DISPLAY ]] && [[ $(tty) == /dev/tty1 ]]; then
    export XDG_SESSION_TYPE=wayland
    export XDG_CURRENT_DESKTOP=GNOME

    # Wait 60 seconds for gnome-shell Wayland socket to initialize, then launch Calamares
    (sleep 60 && sudo -E calamares) &

    exec gnome-shell --wayland
fi
