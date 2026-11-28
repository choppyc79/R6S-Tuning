include $(TOPDIR)/rules.mk

LUCI_TITLE:=Network Tuning: CPU governor, RPS/XPS/RFS and irqbalance, with LuCI pages
LUCI_DEPENDS:=+luci-base
LUCI_PKGARCH:=all

PKG_VERSION:=$(strip $(shell cat $(CURDIR)/root/usr/share/nettune/version))
PKG_RELEASE:=1
PKG_LICENSE:=GPL-2.0-only

define Package/luci-app-nettune/conffiles
/etc/config/nettune
endef

include $(TOPDIR)/feeds/luci/luci.mk

# call BuildPackage - OpenWrt buildroot signature
