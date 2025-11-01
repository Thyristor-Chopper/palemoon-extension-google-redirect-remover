const Cc = Components.classes, Ci = Components.interfaces, Cu = Components.utils, Cr = Components.results;
Cu.import("resource://gre/modules/Services.jsm");

function parseQueryString(qs) {
	qs = qs.slice(qs.indexOf('?') + 1);
	const ret = {};
	for(var item of qs.split('&')) {
		const sp = item.split('=');
		if(!sp[0]) continue;
		ret[sp[0]] = decodeURIComponent(sp[1] || '');
	}
	return ret;
}

function getDest(url) {
	if(!/^http(s|)[:]\/\/(.*[.]|)google[.][a-z]+\/url[?]/.test(url)) return false;
	return parseQueryString(url)['url'] || null;
}

const observers = {
	httpModifyRequest: {
		observe(subject, topic, data) {
			const channel = subject.QueryInterface(Ci.nsIHttpChannel);
			if(channel.requestMethod != 'GET') return;
			var dest = getDest(subject.URI.spec);
			if(!dest) return;
			channel.redirectTo(Services.io.newURI(dest, null, null));
		},
		register() {
			Services.obs.addObserver(this, 'http-on-modify-request', false);
		},
		unregister() {
			Services.obs.removeObserver(this, 'http-on-modify-request');
		},
	},
	contentCreated: {
		observe(subject, topic, data) {
			if(!(subject instanceof Ci.nsIDOMWindow)) return;
			if(!subject.location) return;
			if(!/^(www[.]|)google[.].*/.test(subject.location.hostname)) return;
			if(subject.location.pathname != '/search') return;
			subject.wrappedJSObject.addEventListener('mousedown', event => {
				var link = event.target;
				while(link && link.localName != 'a')
					link = link.parentElement;
				if(!link) return;
				var dest = getDest(link.href);
				if(dest) {
					link.href = dest;
				} else {
					link.removeAttribute('data-sb');
				}
			});
			
		},
		register() {
			Services.obs.addObserver(this, 'content-document-global-created', false);
		},
		unregister() {
			Services.obs.removeObserver(this, 'content-document-global-created');
		},
	},
};

function startup(data, reason) {
	observers.httpModifyRequest.register();
	observers.contentCreated.register();
}

function shutdown(data, reason) {
	observers.httpModifyRequest.unregister();
	observers.contentCreated.unregister();
}

function install() {}

function uninstall() {}
