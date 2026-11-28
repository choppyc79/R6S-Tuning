#!/bin/sh
# install.sh [remove] - put r6s-tune and its LuCI app on a running router without building a package

URL=https://raw.githubusercontent.com/choppyc79/R6S-Tuning/main/luci-app-r6s-tune
KEEP=/etc/sysupgrade.conf
INIT=/etc/init.d/r6s-tune
# version goes last, so a failed run never claims the new version
SRC="root/etc/init.d/r6s-tune
root/usr/libexec/r6s-tune-call
htdocs/luci-static/resources/view/r6s-tune/overview.js
htdocs/luci-static/resources/view/r6s-tune/advanced.js
root/usr/share/luci/menu.d/luci-app-r6s-tune.json
root/usr/share/rpcd/acl.d/luci-app-r6s-tune.json
root/usr/share/r6s-tune/version"
# files from earlier versions
OLD="/www/luci-static/resources/view/r6s-tune.js"

# put the pre-tune settings back before the script goes
[ "$1" = remove ] && [ -x "$INIT" ] && { "$INIT" stop; "$INIT" disable; }

for s in $SRC; do
	case "$s" in
		htdocs/*) d=/www/${s#htdocs/} ;;
		*)        d=/${s#root/} ;;
	esac
	case "$d" in
		/etc/init.d/*|/usr/libexec/*) m=755 ;;
		*)                            m=644 ;;
	esac

	if [ "$1" = remove ]; then
		rm -f "$d"
		case "${d%/*}" in */r6s-tune) rmdir "${d%/*}" 2>/dev/null ;; esac
		continue
	fi

	# download beside the target and rename, so a file in use is never half-written
	mkdir -p "${d%/*}"
	if wget -qO "$d.tmp" "$URL/$s" && [ -s "$d.tmp" ]; then
		chmod "$m" "$d.tmp" && mv "$d.tmp" "$d"
	else
		rm -f "$d.tmp"
		echo "failed: $URL/$s" >&2
		exit 1
	fi
	grep -qxF "$d" "$KEEP" 2>/dev/null || echo "$d" >>"$KEEP"
done

for d in $OLD; do
	rm -f "$d"
	[ -f "$KEEP" ] && sed -i "\|^$d\$|d" "$KEEP"
done
[ "$1" = remove ] && [ -f "$KEEP" ] && sed -i '/r6s-tune/d' "$KEEP"

rm -f /tmp/luci-indexcache.*
rm -rf /tmp/luci-modulecache/
/etc/init.d/rpcd reload
