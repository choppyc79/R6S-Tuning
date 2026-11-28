# R6S-Tuning

The `r6s-tune` init script and `luci-app-r6s-tune`, its LuCI page (**System → R6S Tune**): CPU governor, packet steering, RPS/XPS and irqbalance tuning for the NanoPi R6S.

The init script ships inside the package at `luci-app-r6s-tune/root/etc/init.d/r6s-tune`.

## What the page does

| Control | Runs |
|---|---|
| Apply | `/etc/init.d/r6s-tune start` |
| Restore | `/etc/init.d/r6s-tune stop` |
| Enabled / Disabled at boot | `/etc/init.d/r6s-tune disable` / `enable` |
| Refresh | re-reads status |

Below the buttons it shows the output of `/usr/sbin/r6s-status`.

Syslog gets one line per port and one summary line on `start`, and one line on `stop` (`logread -e r6s-tune`).

Restore only lasts past a reboot if boot is disabled as well.

## Install on a running router

```sh
wget -qO- https://raw.githubusercontent.com/choppyc79/R6S-Tuning/main/install.sh | sh
```

Then log out of LuCI and back in, so the session picks up the new ACL.

The script copies the init script and the three LuCI files into place, adds them to `/etc/sysupgrade.conf` so they survive a sysupgrade, clears the LuCI cache and reloads rpcd. It does not start or enable `r6s-tune`: use Apply and the boot toggle on the page.

To remove (runs `stop` and `disable` first, so the pre-tune settings are put back):

```sh
wget -qO- https://raw.githubusercontent.com/choppyc79/R6S-Tuning/main/install.sh | sh -s remove
```

## Build into firmware

Buildroot, as a feed (needs the `luci` feed, the Makefile includes `feeds/luci/luci.mk`):

```sh
echo 'src-git r6stune https://github.com/choppyc79/R6S-Tuning.git' >>feeds.conf.default
./scripts/feeds update r6stune
./scripts/feeds install luci-app-r6s-tune
```

Then select **LuCI → Applications → luci-app-r6s-tune** in `make menuconfig`.

Installed as a package, the init script is enabled by the standard package postinst, so it runs at boot unless you disable it.

Image Builder: copy `luci-app-r6s-tune/htdocs/*` to `files/www/` and `luci-app-r6s-tune/root/*` to `files/`. Add an `/etc/rc.d/S99r6s-tune` symlink to `../init.d/r6s-tune` if it should run at first boot.

## Layout

```
install.sh                                  installer for a running router
luci-app-r6s-tune/
  Makefile                                  luci.mk package
  htdocs/luci-static/resources/view/r6s-tune.js
  root/etc/init.d/r6s-tune                  init script
  root/usr/share/luci/menu.d/luci-app-r6s-tune.json
  root/usr/share/rpcd/acl.d/luci-app-r6s-tune.json
```

## Branches

Work is done on `dev` and merged to `main` by pull request.

## Licence

GPL-2.0-only, the same licence as OpenWrt. See `LICENSE`.
