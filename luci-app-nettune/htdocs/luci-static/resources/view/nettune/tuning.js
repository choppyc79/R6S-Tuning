'use strict';
'require view';
'require form';
'require fs';

return view.extend({
	load() {
		return L.resolveDefault(fs.exec('/usr/libexec/nettune-call', [ 'status' ]).then(res => JSON.parse(res.stdout)), {});
	},

	render(st) {
		const all = (st.cpus >= 32) ? 'ffffffff' : ((1 << (st.cpus || 1)) - 1).toString(16);
		let m, s, o;

		m = new form.Map('nettune', _('Network Tuning'),
			_('What Apply sets. Save & Apply re-applies straight away while the tuning is applied; otherwise the settings are used at the next Apply or boot.'));

		s = m.section(form.NamedSection, 'main', 'nettune');

		o = s.option(form.ListValue, 'governor', _('CPU governor'),
			st.governors ? _('Currently %s.').format(st.governor) : _('This device has no CPU frequency scaling, so there is nothing to set.'));
		(st.governors || '').split(/\s+/).filter(g => g).forEach(g => o.value(g));
		o.value('keep', _('Do not change'));
		o.default = 'performance';

		o = s.option(form.ListValue, 'steering', _('RPS/XPS'),
			_('Software steering spreads receive and transmit work over the CPUs. Automatic leaves it off on ports whose driver already does this in hardware (RSS).'));
		o.value('auto', _('Automatic (by driver)'));
		o.value('on', _('On for every port'));
		o.value('off', _('Off'));
		o.default = 'auto';

		o = s.option(form.Value, 'mask', _('CPU mask'),
			_('Hex mask of the CPUs to steer to. Empty uses all %d CPUs (%s).').format(st.cpus || 1, all));
		o.optional = true;
		o.placeholder = all;
		o.depends('steering', 'auto');
		o.depends('steering', 'on');
		o.validate = function(section_id, value) {
			return !value || /^[0-9a-fA-F]+(,[0-9a-fA-F]+)*$/.test(value) || _('Expecting a hex CPU mask such as %s').format(all);
		};

		o = s.option(form.DynamicList, 'rss_drivers', _('RSS drivers'),
			_('Drivers treated as hardware RSS when a port has more than one receive queue. The driver of each port is shown on the Overview tab.'));
		o.depends('steering', 'auto');

		o = s.option(form.Value, 'rfs_flows', _('RFS flows per queue'),
			_('Receive Flow Steering table size for each receive queue; 0 turns it off. It only helps traffic that ends on the router itself, not traffic it forwards.'));
		o.datatype = 'uinteger';
		o.default = '128';
		o.depends('steering', 'auto');
		o.depends('steering', 'on');

		o = s.option(form.ListValue, 'packet_steering', _('OpenWrt packet steering'),
			_('The built-in packet steering writes its own masks on network events, so it should be off while RPS/XPS is set here.'));
		o.value('off', _('Turn off (recommended)'));
		o.value('keep', _('Do not change'));
		o.default = 'off';

		o = s.option(form.ListValue, 'irqbalance', _('irqbalance'),
			st.irqbalance == 'not installed'
				? _('irqbalance is not installed, so this setting has no effect.')
				: _('Automatic turns it on when a port uses hardware RSS, and off otherwise.'));
		o.value('auto', _('Automatic'));
		o.value('on', _('On'));
		o.value('off', _('Off'));
		o.value('keep', _('Do not change'));
		o.default = 'auto';

		return m.render();
	}
});
