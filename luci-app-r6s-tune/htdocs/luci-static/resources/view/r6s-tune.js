'use strict';
'require view';
'require dom';
'require fs';
'require ui';

const INIT = '/etc/init.d/r6s-tune';
const ro = !L.hasViewPermission() || null;

return view.extend({
	load() {
		return Promise.all([
			L.resolveDefault(fs.exec(INIT, [ 'enabled' ]), {}),
			L.resolveDefault(fs.exec('/usr/sbin/r6s-status'), {}),
			L.resolveDefault(fs.exec('/sbin/logread', [ '-e', 'r6s-tune' ]), {})
		]);
	},

	refresh() {
		return this.load().then(L.bind(function(data) {
			dom.content(document.getElementById('r6s-tune'), this.body(data));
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

	button(label, style, action) {
		return E('button', {
			'class': 'btn cbi-button cbi-button-' + style,
			'click': ui.createHandlerFn(this, action ? 'handleAction' : 'refresh', action),
			'disabled': action ? ro : null
		}, label);
	},

	body(data) {
		const enabled = data[0].code === 0,
		      status = (data[1].stdout || '').trim(),
		      log = (data[2].stdout || '').trim().split('\n').slice(-100).join('\n');

		return [
			E('div', { 'class': 'cbi-section' }, [
				this.button(_('Apply'), 'apply', 'start'), ' ',
				this.button(_('Restore'), 'reset', 'stop'), ' ',
				enabled
					? this.button(_('Enabled at boot'), 'positive', 'disable')
					: this.button(_('Disabled at boot'), 'negative', 'enable'), ' ',
				this.button(_('Refresh'), 'action')
			]),
			E('div', { 'class': 'cbi-section' }, [
				E('h3', _('Status')),
				E('pre', {}, status || _('Not applied - r6s-status is created by Apply and removed by Restore.'))
			]),
			E('div', { 'class': 'cbi-section' }, [
				E('h3', _('Log')),
				E('pre', { 'style': 'max-height:30em;overflow:auto' }, log || _('No r6s-tune log entries.'))
			])
		];
	},

	render(data) {
		return E([], [
			E('h2', _('R6S Tune')),
			E('div', { 'class': 'cbi-map-descr' },
				_('CPU governor, packet steering, RPS/XPS and irqbalance tuning for the NanoPi R6S. Apply runs "start"; Restore runs "stop" and puts the saved settings back. Restore only lasts past a reboot if boot is disabled as well.')),
			E('div', { 'id': 'r6s-tune' }, this.body(data))
		]);
	},

	handleSave: null,
	handleSaveApply: null,
	handleReset: null
});
