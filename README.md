# nettune

Network tuning for OpenWrt routers, with LuCI pages under **Network → Network Tuning**: CPU governor, packet steering (RPS/XPS/RFS) and irqbalance.

It started as `r6s-tune` for the NanoPi R6S. From 2.0.0 nothing in it is specific to that board: ports, CPU count and available governors are detected, and what gets set is chosen in `/etc/config/nettune`.

## What it sets

| Setting | Default | Meaning |
|---|---|---|
| CPU governor | `performance` | Any governor the device offers, or leave it alone. Skipped on devices without CPU frequency scaling. |
| RPS/XPS | Automatic | Software packet steering on every physical Ethernet port, except ports whose driver does it in hardware (RSS). Can also be forced on for every port, or off. |
| CPU mask | all CPUs | Hex mask of the CPUs to steer to. |
| RSS drivers | `r8125 igb igc ixgbe i40e ice atlantic` | Drivers treated as hardware RSS when a port has more than one receive queue. |
| RFS flows per queue | 128 | Receive Flow Steering table size; 0 turns it off. |
| OpenWrt packet steering | turned off | The built-in packet steering rewrites the masks on network events, so it is switched off while this is applied. |
| irqbalance | Automatic | On when a port uses hardware RSS, off otherwise. Can be forced on or off, or left alone. Ignored if irqbalance is not installed. |

Physical Ethernet ports are the network devices that have a driver and no device type, which leaves out wireless, DSA switch ports, bridges and VLANs.

The first Apply saves the governor, packet steering and irqbalance state it found. Restore puts back the parts Apply changed and resets the queues.

## Pages

**Overview** shows whether the tuning is applied, whether it starts at boot, the governor, packet steering and irqbalance state, and a table of the ports (driver, link, RX queues, RPS/XPS masks).

| Control | Runs |
|---|---|
| Apply / Re-apply | `/etc/init.d/nettune start` |
| Restore | `/etc/init.d/nettune stop` |
| Enable / Disable at boot | `/etc/init.d/nettune enable` / `disable` |
| Refresh | re-reads the status |

Restore only lasts past a reboot if start at boot is disabled as well.

**Tuning** edits `/etc/config/nettune`. Save & Apply re-applies straight away while the tuning is applied; otherwise the settings are used at the next Apply or boot.

**Advanced** has the updater and the output of `/usr/sbin/nettune-status`, which also works over SSH.

Syslog gets one line per port and one summary line on `start`, and one line on `stop` (`logread -e nettune`).

## Updating

On the Advanced tab, **Check for updates** compares the installed version with the one on `main`. If `main` is newer, an **Update to x.y.z** button appears.

Update downloads `install.sh` from `main`, syntax-checks it and runs it, then reloads the page. It replaces the scripts and LuCI files only. Your settings and the tuning in effect are not touched: press Re-apply afterwards to run the new script.

Nothing contacts GitHub until you press one of those buttons.

## Install on a running router

```sh
wget -qO- https://raw.githubusercontent.com/choppyc79/nettune/main/install.sh | sh
```

Then reload the LuCI page (Ctrl+F5 if the menu entry does not show).

The script copies the files into place, adds them to `/etc/sysupgrade.conf` so they survive a sysupgrade, clears the LuCI cache and reloads rpcd. An existing `/etc/config/nettune` is never overwritten. It does not start or enable `nettune`: use Apply and the boot button on the Overview tab.

**Coming from r6s-tune:** the same command takes over. It keeps the saved pre-tune state and the boot setting, re-applies if the tuning was live, and removes the `r6s-tune` files.

To remove (runs `stop` and `disable` first, so the pre-tune settings are put back):

```sh
wget -qO- https://raw.githubusercontent.com/choppyc79/nettune/main/install.sh | sh -s remove
```

## Build into firmware

Buildroot, as a feed (needs the `luci` feed, the Makefile includes `feeds/luci/luci.mk`):

```sh
echo 'src-git nettune https://github.com/choppyc79/nettune.git' >>feeds.conf.default
./scripts/feeds update nettune
./scripts/feeds install luci-app-nettune
```

Then select **LuCI → Applications → luci-app-nettune** in `make menuconfig`.

Installed as a package, the init script is enabled by the standard package postinst, so it runs at boot unless you disable it. `/etc/config/nettune` is a conffile. The Update button still works there: it writes the newer files over the packaged ones.

Image Builder: copy `luci-app-nettune/htdocs/*` to `files/www/` and `luci-app-nettune/root/*` to `files/`. Add an `/etc/rc.d/S99nettune` symlink to `../init.d/nettune` if it should run at first boot.

## Layout

```
install.sh                                  installer for a running router, also run by Update
luci-app-nettune/
  Makefile                                  luci.mk package, version read from the version file
  htdocs/luci-static/resources/view/nettune/
    overview.js                             Overview tab
    tuning.js                               Tuning tab
    advanced.js                             Advanced tab
  root/etc/config/nettune                   settings
  root/etc/init.d/nettune                   init script (procd, reloads on config change)
  root/usr/sbin/nettune-status              text status
  root/usr/libexec/nettune-call             JSON backend: status, check, update
  root/usr/share/nettune/version            version, compared by the updater
  root/lib/upgrade/keep.d/nettune           keeps the saved state across sysupgrade
  root/usr/share/luci/menu.d/luci-app-nettune.json
  root/usr/share/rpcd/acl.d/luci-app-nettune.json
```

## Releasing

Work is done on `dev` and merged to `main` by pull request.

Routers only see an update when `luci-app-nettune/root/usr/share/nettune/version` on `main` goes up, so bump it in any pull request that changes `luci-app-nettune/` or `install.sh`. The `lint` check fails the pull request if you forget.

## Licence

GPL-2.0-only, the same licence as OpenWrt. See `LICENSE`.
