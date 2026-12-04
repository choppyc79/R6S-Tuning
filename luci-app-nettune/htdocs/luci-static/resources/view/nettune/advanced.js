'use strict';
'require view';
'require dom';
'require fs';
'require ui';

const CALL = '/usr/libexec/nettune-call';
const REPO = 'https://github.com/choppyc79/nettune';
const ro = !L.hasViewPermission() || null;

function row(name, value) {
	return E('tr', { 'class': 'tr' }, [
		E('td', { 'class': 'td left', 'width': '33%' }, name),
		E('td', { 'class': 'td left' }, value)
	]);
}

function call(cmd) {
	return fs.exec(CALL, [ cmd ]).then(res => JSON.parse(res.stdout));
}

function fail(what, e) {
	ui.addNotification(null, E('p', '%s: %s'.format(what, e.message)), 'error');
}

return view.extend({
	load() {
		return Promise.all([
			L.resolveDefault(call('status'), {}),
			L.resolveDefault(fs.exec('/usr/sbin/nettune-status'), {})
		]);
	},

	// u: reply of "check", null before the first check
	update(installed, u) {
		const rows = [ row(_('Installed version'), installed || _('unknown')) ];
		const btns = [ E('button', {
			'class': 'btn cbi-button cbi-button-action',
			'click': ui.createHandlerFn(this, 'handleCheck')
		}, _('Check for updates')) ];

		if (u) {
			rows.push(row(_('Latest version'), u.latest));
			rows.push(row(_('Status'), E('span', {
				'class': 'label ' + (u.available ? 'warning' : 'success')
			}, u.available ? _('Update available') : _('Up to date'))));

			if (u.available)
				btns.push(' ', E('button', {
					'class': 'btn cbi-button cbi-button-apply',
					'click': ui.createHandlerFn(this, 'handleUpdate'),
					'disabled': ro
				}, _('Update to %s').format(u.latest)));
		}

		rows.push(row(_('Source'), E('a', { 'href': REPO, 'target': '_blank', 'rel': 'noreferrer' }, REPO)));

		return [ E('table', { 'class': 'table' }, rows), E('div', { 'style': 'margin-top:1em' }, btns) ];
	},

	show(installed, u) {
		dom.content(document.getElementById('nettune-update'), this.update(installed, u));
	},

	handleCheck() {
		return call('check').then(L.bind(function(u) {
			if (u.error)
				throw new Error(u.error);

			this.show(u.installed, u);
		}, this)).catch(fail.bind(null, _('Update check failed')));
	},

	handleUpdate() {
		return fs.exec_direct(CALL, [ 'update' ], 'json').then(L.bind(function(u) {
			if (u.error)
				throw new Error(u.error);

			if (!u.updated)
				return this.show(u.installed, { latest: u.latest, available: false });

			ui.addNotification(null, E('p', _('Updated to %s. Reloading the page...').format(u.installed)), 'info');

			// refresh the browser's cached copies of the views before reloading
			const v = L.env.resource_version ? '?v=' + L.env.resource_version : '';

			return Promise.all([ 'overview', 'tuning', 'software', 'advanced' ].map(n =>
				fetch('%s/view/nettune/%s.js%s'.format(L.env.base_url, n, v), { cache: 'reload' }).catch(() => null)
			)).then(() => window.setTimeout(() => window.location.reload(), 1500));
		}, this)).catch(fail.bind(null, _('Update failed')));
	},

	render(data) {
		const status = (data[1].stdout || '').trim();

		return E([], [
			E('h2', 'nettune'),
			E('div', { 'class': 'cbi-section' }, [
				E('h3', _('Update')),
				E('div', { 'class': 'cbi-section-descr' },
					_('Updates come from the main branch on GitHub and replace the scripts and these pages. Your settings and the tuning in effect are not touched: press Re-apply on the Overview tab afterwards to run the new script.')),
				E('div', { 'id': 'nettune-update' }, this.update(data[0].version, null))
			]),
			E('div', { 'class': 'cbi-section' }, [
				E('h3', _('Details')),
				E('pre', {}, status || _('Could not run /usr/sbin/nettune-status.'))
			])
		]);
	},

	handleSave: null,
	handleSaveApply: null,
	handleReset: null
});
