#!/bin/sh
# install.sh [remove] - put r6s-tune and its LuCI app on a running router without building a package

URL=https://raw.githubusercontent.com/choppyc79/R6S-Tuning/main/luci-app-r6s-tune
KEEP=/etc/sysupgrade.conf
INIT=/etc/init.d/r6s-tune
SRC="root/etc/init.d/r6s-tune
htdocs/luci-static/resources/view/r6s-tune.js
root/usr/share/luci/menu.d/luci-app-r6s-tune.json
root/usr/share/rpcd/acl.d/luci-app-r6s-tune.json"

# put the pre-tune settings back before the script goes
[ "$1" = remove ] && [ -x "$INIT" ] && { "$INIT" stop; "$INIT" disable; }

for s in $SRC; do
	case "$s" in
		htdocs/*) d=/www/${s#htdocs/} ;;
		*)        d=/${s#root/} ;;
	esac

	[ "$1" = remove ] && { rm -f "$d"; continue; }

	mkdir -p "${d%/*}"
	if wget -qO "$d.tmp" "$URL/$s" && [ -s "$d.tmp" ]; then
		mv "$d.tmp" "$d"
	else
		rm -f "$d.tmp"
		echo "failed: $URL/$s" >&2
		exit 1
	fi
	grep -qxF "$d" "$KEEP" 2>/dev/null || echo "$d" >>"$KEEP"
done

if [ "$1" = remove ]; then
	[ -f "$KEEP" ] && sed -i '/r6s-tune/d' "$KEEP"
else
	chmod 755 "$INIT"
fi

rm -f /tmp/luci-indexcache.*
rm -rf /tmp/luci-modulecache/
/etc/init.d/rpcd reload
