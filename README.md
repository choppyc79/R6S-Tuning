# R6S-Tuning

The `r6s-tune` init script and `luci-app-r6s-tune`, its LuCI pages (**System → R6S Tune**): CPU governor, packet steering, RPS/XPS and irqbalance tuning for the NanoPi R6S.

The init script ships inside the package at `luci-app-r6s-tune/root/etc/init.d/r6s-tune`.

## Pages

**Overview** shows whether the tuning is applied, whether it starts at boot, the governor, packet steering and irqbalance state, and a table of the `eth` ports (driver, link, RX queues, RPS/XPS masks).

| Control | Runs |
|---|---|
| Apply / Re-apply | `/etc/init.d/r6s-tune start` |
| Restore | `/etc/init.d/r6s-tune stop` |
| Enable / Disable at boot | `/etc/init.d/r6s-tune enable` / `disable` |
| Refresh | re-reads the status |

Restore only lasts past a reboot if start at boot is disabled as well.

**Advanced** has the updater and the raw `/usr/sbin/r6s-status` output.

Syslog gets one line per port and one summary line on `start`, and one line on `stop` (`logread -e r6s-tune`).

## Updating

On the Advanced tab, **Check for updates** compares the installed version with the one on `main`. If `main` is newer, an **Update to x.y.z** button appears.

Update downloads `install.sh` from `main`, syntax-checks it and runs it, then reloads the page. It replaces the scripts and LuCI files only. The tuning in effect is not touched: press Apply afterwards to run the new script.

Nothing contacts GitHub until you press one of those buttons.

## Install on a running router

```sh
wget -qO- https://raw.githubusercontent.com/choppyc79/R6S-Tuning/main/install.sh | sh
```

Then reload the LuCI page (Ctrl+F5 if the menu entry does not show).

The script copies the init script, the helper and the LuCI files into place, adds them to `/etc/sysupgrade.conf` so they survive a sysupgrade, clears the LuCI cache and reloads rpcd. It does not start or enable `r6s-tune`: use Apply and the boot button on the Overview tab.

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

Installed as a package, the init script is enabled by the standard package postinst, so it runs at boot unless you disable it. The Update button still works there: it writes the newer files over the packaged ones.

Image Builder: copy `luci-app-r6s-tune/htdocs/*` to `files/www/` and `luci-app-r6s-tune/root/*` to `files/`. Add an `/etc/rc.d/S99r6s-tune` symlink to `../init.d/r6s-tune` if it should run at first boot.

## Layout

```
install.sh                                  installer for a running router, also run by Update
luci-app-r6s-tune/
  Makefile                                  luci.mk package, version read from the version file
  htdocs/luci-static/resources/view/r6s-tune/
    overview.js                             Overview tab
    advanced.js                             Advanced tab
  root/etc/init.d/r6s-tune                  init script
  root/usr/libexec/r6s-tune-call            JSON backend: status, check, update
  root/usr/share/r6s-tune/version           version, compared by the updater
  root/usr/share/luci/menu.d/luci-app-r6s-tune.json
  root/usr/share/rpcd/acl.d/luci-app-r6s-tune.json
```

## Releasing

Work is done on `dev` and merged to `main` by pull request.

Routers only see an update when `luci-app-r6s-tune/root/usr/share/r6s-tune/version` on `main` goes up, so bump it in any pull request that changes `luci-app-r6s-tune/` or `install.sh`. The `lint` check fails the pull request if you forget.

## Licence

GPL-2.0-only, the same licence as OpenWrt. See `LICENSE`.
