'use strict';
'require view';
'require dom';
'require fs';
'require ui';

const INIT = '/etc/init.d/nettune';
const CALL = '/usr/libexec/nettune-call';
const ro = !L.hasViewPermission() || null;
const STEER = { '': _('Not set'), '0': _('Off') };

function row(name, value) {
	return E('tr', { 'class': 'tr' }, [
		E('td', { 'class': 'td left', 'width': '33%' }, name),
		E('td', { 'class': 'td left' }, value)
	]);
}

function label(ok, yes, no) {
	return E('span', { 'class': 'label ' + (ok ? 'success' : 'warning') }, ok ? yes : no);
}

function ports(list) {
	const head = [ _('Port'), _('Driver'), _('Link'), _('RX queues'), _('RPS mask'), _('XPS mask') ];

	return E('table', { 'class': 'table' }, [
		E('tr', { 'class': 'tr table-titles' }, head.map(t => E('th', { 'class': 'th' }, t)))
	].concat(list.map(p => E('tr', { 'class': 'tr' }, [
		p.name,
		p.driver,
		p.link == 'up' ? _('%s Mb/s').format(p.speed) : _('Down'),
		String(p.rxq),
		p.rps || '-',
		p.xps || '-'
	].map((c, i) => E('td', { 'class': 'td', 'data-title': head[i] }, c))))));
}

return view.extend({
	load() {
		return L.resolveDefault(fs.exec(CALL, [ 'status' ]).then(res => JSON.parse(res.stdout)), null);
	},

	refresh() {
		return this.load().then(L.bind(function(st) {
			dom.content(document.getElementById('nettune'), this.body(st));
		}, this));
	},

	handleAction(action) {
		return fs.exec(INIT, [ action ]).then(function(res) {
			if (res.code)
				throw new Error((res.stderr || '').trim() || _('exit code %d').format(res.code));
		}).catch(function(e) {
			ui.addNotification(null, E('p', _('"%s %s" failed: %s').format(INIT, action, e.message)), 'error');
		}).then(L.bind(this.refresh, this));
	},

	button(text, style, action) {
		return E('button', {
			'class': 'btn cbi-button cbi-button-' + style,
			'click': ui.createHandlerFn(this, action ? 'handleAction' : 'refresh', action),
			'disabled': action ? ro : null
		}, text);
	},

	body(st) {
		if (!st)
			return E('div', { 'class': 'alert-message warning' },
				_('Could not read the status from %s.').format(CALL));

		return [
			E('div', { 'class': 'cbi-section' }, [
				E('h3', _('Tuning')),
				E('table', { 'class': 'table' }, [
					row(_('State'), label(st.applied, _('Applied'), _('Not applied'))),
					row(_('Start at boot'), label(st.boot, _('Enabled'), _('Disabled'))),
					row(_('CPU governor'), st.governor || _('Not available')),
					row(_('Packet steering'), STEER[st.packet_steering] || _('On')),
					row(_('irqbalance'), st.irqbalance)
				]),
				E('div', { 'style': 'margin-top:1em' }, [
					this.button(st.applied ? _('Re-apply') : _('Apply'), 'apply', 'start'), ' ',
					this.button(_('Restore'), 'reset', 'stop'), ' ',
					st.boot
						? this.button(_('Disable at boot'), 'negative', 'disable')
						: this.button(_('Enable at boot'), 'positive', 'enable'), ' ',
					this.button(_('Refresh'), 'action')
				])
			]),
			E('div', { 'class': 'cbi-section' }, [
				E('h3', _('Ports')),
				st.ports.length ? ports(st.ports) : E('em', _('No physical Ethernet ports found.'))
			])
		];
	},

	render(st) {
		return E([], [
			E('h2', _('Network Tuning')),
			E('div', { 'class': 'cbi-map-descr' },
				_('CPU governor, packet steering (RPS/XPS/RFS) and irqbalance tuning. What Apply sets is chosen on the Tuning tab. Restore puts the settings saved before the first Apply back; disable start at boot as well if they should stay that way after a reboot.')),
			E('div', { 'id': 'nettune' }, this.body(st))
		]);
	},

	handleSave: null,
	handleSaveApply: null,
	handleReset: null
});
