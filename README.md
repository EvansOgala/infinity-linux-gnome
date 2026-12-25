# Infinity Linux

[![Download infinity-linux](https://img.shields.io/sourceforge/dt/infinity-linux.svg)](https://sourceforge.net/projects/infinity-linux/files/latest/download)

<h2><b>Infinity Linux</b> is a lightweight Arch Linux-based distribution based on Ezarcher, built for <b>performance, freedom, and control.</b></h2><br />
<h3>The future is open.</h3>

[![Download infinity-linux](https://a.fsdn.com/con/app/sf-download-button)](https://sourceforge.net/projects/infinity-linux/files/latest/download)

<img src="https://raw.githubusercontent.com/EvansOgala/infinity-linux-gnome/refs/heads/main/screenshots/gnome.png"></img>
<h4> Features: </h4>
<li>GNOME desktop environment</li>
<li>Calamares installer</li>
<li>NetworkManager networking</li>
<li>PipeWire audio stack</li>
<li>Flatpak support</li>
<li>Plasma Vault integration</li>
<li>BIOS and UEFI boot modes</li>

<h5> Please Note: getty was used in the autologin process. DON'T TAMPER WITH IT UNLESS YOU KNOW WHAT YOU ARE DOING.</h5>

## Repository Layout
<li>etc/            ---- System configuration</li>
<li>usr/            ---- Wallpapers, icons, launchers, branding</li>
<li>grub/           ---- GRUB bootloader configuration</li>
<li>syslinux/       ---- BIOS bootloader configuration</li>
<li>efiboot/        ---- UEFI bootloader configuration</li>
<li>opt/ezrepo/     ---- Local package repository</li>
<li>packages.x86_64 ---- Package list</li>
<li>profiledef.sh   ---- ArchISO profile configuration</li>
<li>steps.sh        ---- Automated build script</li>

<h2>WARNING: XZ compression is used here for the airootfs, so if ur processor can't handle xz, please switch to zstd.</h2>

## Requirements

### Build host:

- Arch Linux
- Root access
- archiso
- mkinitcpio-archiso

### Required packages:
```bash
sudo pacman -S archiso mkinitcpio-archiso
```

### Building

Clone the repository:
```bash
git clone https://github.com/EvansOgala/infinity-linux.git
cd infinity-linux
```
Run the build script:
```bash
sudo ./steps.sh
```
<b>The generated ISO will appear in:</b>

out/
<p>Make sure to run this command before copying out of the folder:</p>
```bash
sudo chown -R $USER out/
```
### Boot Support

<b>Supported:</b>

- Legacy BIOS
- UEFI

### Desktop Environment

<b>Default desktop:</b>

- KDE Plasma
- GNOME (quarterly release, it's best u use Plasma instead)

<b>Display manager:</b>

- SDDM
- GDM (for GNOME)

### Verification

Generate checksums:
```bash
sha256sum *.iso > SHA256SUMS
```
<b>Verify:</b>
```bash
sha256sum -c SHA256SUMS
```
See LICENSE file for details.

<b>Send any bugs found to ripgoku831@gmail.com</b>

### Status

<b>Current status:</b>

**Stable release.**
>>>>>>> 2fe81a8 (Stable Infinity Linux release)
