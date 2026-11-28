include $(TOPDIR)/rules.mk

LUCI_TITLE:=LuCI support for r6s-tune (NanoPi R6S CPU/RPS tuning)
LUCI_DEPENDS:=+luci-base
LUCI_PKGARCH:=all

PKG_VERSION:=$(strip $(shell cat $(CURDIR)/root/usr/share/r6s-tune/version))
PKG_RELEASE:=1
PKG_LICENSE:=GPL-2.0-only

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
