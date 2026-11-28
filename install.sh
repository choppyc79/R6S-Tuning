#!/bin/sh
# install.sh [remove] - put luci-app-r6s-tune on a running router without building a package

URL=https://raw.githubusercontent.com/choppyc79/R6S-Tuning/main/luci-app-r6s-tune
KEEP=/etc/sysupgrade.conf
SRC="htdocs/luci-static/resources/view/r6s-tune.js
root/usr/share/luci/menu.d/luci-app-r6s-tune.json
root/usr/share/rpcd/acl.d/luci-app-r6s-tune.json"

for s in $SRC; do
	case "$s" in
		htdocs/*) d=/www/${s#htdocs/} ;;
		*)        d=/${s#root/} ;;
	esac

	if [ "$1" = remove ]; then
		rm -f "$d"
		[ -f "$KEEP" ] && sed -i "\|^$d\$|d" "$KEEP"
		continue
	fi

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

rm -f /tmp/luci-indexcache.*
rm -rf /tmp/luci-modulecache/
/etc/init.d/rpcd reload
