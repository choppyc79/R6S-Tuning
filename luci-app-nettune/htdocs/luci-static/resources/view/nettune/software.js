'use strict';
'require view';
'require dom';
'require fs';
'require ui';

const CALL = '/usr/libexec/nettune-call';
const ro = !L.hasViewPermission() || null;

// what each optional package is used for
const USE = {
	'irqbalance': _('Spreads hardware interrupts over the CPUs. Used by the Automatic and irqbalance choices on the Tuning tab, under Interrupts.'),
	'ethtool': _('Reads and sets port features. Needed for Port features on the Tuning tab.'),
	'luci-app-irqbalance': _('A LuCI page for irqbalance\'s own settings. Optional; reload the page after installing to see it in the menu.')
};

return view.extend({
	load() {
		return L.resolveDefault(fs.exec(CALL, [ 'packages' ]).then(res => JSON.parse(res.stdout)), {});
	},

	handleInstall(name) {
		return fs.exec_direct(CALL, [ 'install', name ], 'json').then(function(r) {
			if (r.error)
				throw new Error(r.error);

			ui.addNotification(null, E('p', _('%s is installed.').format(name)), 'info');
		}).catch(function(e) {
			ui.addNotification(null, E('div', [
				E('p', _('Installing %s failed:').format(name)),
				E('pre', {}, e.message)
			]), 'error');
		}).then(L.bind(this.load, this)).then(L.bind(function(d) {
			dom.content(document.getElementById('nettune-packages'), this.table(d));
		}, this));
	},

	table(d) {
		const head = [ _('Package'), _('Used for'), _('Status'), '' ];

		return E('table', { 'class': 'table' }, [
			E('tr', { 'class': 'tr table-titles' }, head.map(t => E('th', { 'class': 'th' }, t)))
		].concat((d.packages || []).map(p => E('tr', { 'class': 'tr' }, [
			p.name,
			USE[p.name] || '',
			E('span', { 'class': 'label ' + (p.installed ? 'success' : 'warning') },
				p.installed ? _('Installed') : _('Not installed')),
			p.installed ? '' : E('button', {
				'class': 'btn cbi-button cbi-button-apply',
				'click': ui.createHandlerFn(this, 'handleInstall', p.name),
				'disabled': ro
			}, _('Install'))
		].map((c, i) => E('td', { 'class': 'td', 'data-title': head[i] }, c))))));
	},

	render(d) {
		return E([], [
			E('h2', 'nettune'),
			E('div', { 'class': 'cbi-section' }, [
				E('h3', _('Optional packages')),
				E('div', { 'class': 'cbi-section-descr' },
					_('nettune works without these, but some of its settings need them. Install fetches the package with this router\'s package manager (%s), so the router needs internet access; it can take a minute.').format(d.manager || '-')),
				E('div', { 'id': 'nettune-packages' },
					d.packages ? this.table(d) : E('em', _('Could not read the package list from %s.').format(CALL)))
			])
		]);
	},

	handleSave: null,
	handleSaveApply: null,
	handleReset: null
});
