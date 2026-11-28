# R6S-Tuning

`luci-app-r6s-tune`: LuCI page (**System → R6S Tune**) for the `r6s-tune` init script: CPU governor, packet steering, RPS/XPS and irqbalance tuning for the NanoPi R6S.

The page needs `/etc/init.d/r6s-tune` on the router. The init script is not in this repo, and the menu entry stays hidden until it is installed and executable.

## What the page does

| Control | Runs |
|---|---|
| Apply | `/etc/init.d/r6s-tune start` |
| Restore | `/etc/init.d/r6s-tune stop` |
| Enabled / Disabled at boot | `/etc/init.d/r6s-tune disable` / `enable` |
| Refresh | re-reads status and log |

Below the buttons it shows the output of `/usr/sbin/r6s-status` and the last 20 lines of `logread -e r6s-tune`.

Restore only lasts past a reboot if boot is disabled as well.

## Install on a running router

```sh
wget -qO- https://raw.githubusercontent.com/choppyc79/R6S-Tuning/main/install.sh | sh
```

Then log out of LuCI and back in, so the session picks up the new ACL.

The script copies the three files into place, adds them to `/etc/sysupgrade.conf` so they survive a sysupgrade, clears the LuCI cache and reloads rpcd. To remove:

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

Image Builder: copy `luci-app-r6s-tune/htdocs/*` to `files/www/` and `luci-app-r6s-tune/root/*` to `files/`.

## Layout

```
install.sh                                  installer for a running router
luci-app-r6s-tune/
  Makefile                                  luci.mk package
  htdocs/luci-static/resources/view/r6s-tune.js
  root/usr/share/luci/menu.d/luci-app-r6s-tune.json
  root/usr/share/rpcd/acl.d/luci-app-r6s-tune.json
```

## Branches

Work is done on `dev` and merged to `main` by pull request.
