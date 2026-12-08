// Helpical media type script for Zabbix. Version 1.0.0, contract v1.
// Zabbix webhook script: ES5 only (Duktape).
// The middleware URL is fixed. helpical_url is the customer's complete HTTPS URL.
//
// Script-only parameters (never sent in the JSON body):
// helpical_url, helpical_secret, http_proxy.
//
// All zbx_ parameters are forwarded, except zbx_event_value, which is
// normalized to zbx_event_action. The middleware validates the hostname
// against a registered config filename and Helpical validates x-api-key.

var SCRIPT_VERSION = '1.0.0';
var CONTRACT_VERSION = 1;
var ENDPOINT_URL = 'https://helpicalhub.ir/monitoring/zabbix/';
var TICKET_TAG = '__zbx_helpical_ticket';
var LINK_TAG = '__zbx_helpical_url';

function clean(v) {
    if (v === undefined || v === null) {
        return '';
    }
    v = String(v);
    if (v === '*UNKNOWN*' || /^\{[^{}]*\}$/.test(v)) {
        return '';
    }
    return v;
}

function fail(message) {
    throw 'Helpical: ' + message;
}

var params = JSON.parse(value);

// 1. Read and validate admin settings.
var helpicalUrl = clean(params.helpical_url).replace(/\/+$/, '');
var apiKey = clean(params.helpical_secret);

if (helpicalUrl === '') {
    fail('parameter helpical_url is empty. Enter https://your-helpical-hostname.');
}
if (!/^https:\/\/[a-zA-Z0-9.-]+$/i.test(helpicalUrl) ||
    helpicalUrl.indexOf('..') !== -1) {
    fail('helpical_url must be an HTTPS root URL, e.g. https://demo.helpical.ir (no path or port).');
}
if (apiKey === '') {
    fail('parameter helpical_secret is empty. Check that {$HELPICAL_SECRET} exists.');
}

// 2. Required event parameters.
var source = clean(params.zbx_source);
var eventId = clean(params.zbx_event_id);
var eventValue = clean(params.zbx_event_value);

if (source === '') {
    fail('parameter zbx_source is empty.');
}
if (eventId === '') {
    fail('parameter zbx_event_id is empty.');
}

// 3. Normalize event value.
// Zabbix EVENT.VALUE: 1 = problem; 0 = recovery.
// The words create/update are also accepted for manual testing.
// Note: acknowledgements, comments and escalation messages also arrive with
// EVENT.VALUE=1. They are recognised in step 4 by the existing ticket tag.
var kind;
var recovered = 'false';

if (eventValue === '1' || eventValue === 'create') {
    kind = 'create';
} else if (eventValue === '0' || eventValue === 'update') {
    kind = 'update';
    if (eventValue === '0') {
        recovered = 'true';
    }
} else {
    fail('parameter zbx_event_value must be 1, 0, create or update; received "' + eventValue + '".');
}

// 4. Build the middleware request.
var body = {
    contract_version: CONTRACT_VERSION,
    script_version: SCRIPT_VERSION,
    helpical_url: helpicalUrl
};

for (var name in params) {
    if (params.hasOwnProperty(name) && name.indexOf('zbx_') === 0) {
        body[name] = clean(params[name]);
    }
}

if (body.zbx_close_ticket_on_recovery === undefined ||
    body.zbx_close_ticket_on_recovery === '') {
    body.zbx_close_ticket_on_recovery = 'false';
}

// A problem message (EVENT.VALUE=1) for an event that already carries our
// ticket tag is an update (acknowledgement, comment, escalation), not a new
// problem: the tag is only set after a create succeeded. Add it as a reply.
if (kind === 'create' && eventValue === '1' && clean(body.zbx_ticket_id) !== '') {
    kind = 'update';
}

body.zbx_event_action = kind;
body.zbx_recovered = recovered;
delete body.zbx_event_value;

// 5. Updates without a ticket tag cannot be processed.
if (kind === 'update' && clean(body.zbx_ticket_id) === '') {
    Zabbix.log(3, 'Helpical: no ticket ID tag on event ' + eventId + ', update skipped.');
    return JSON.stringify({tags: {}});
}

// 6. Send request to fixed middleware endpoint.
var request = new HttpRequest();
request.addHeader('Content-Type: application/json');
request.addHeader('x-api-key: ' + apiKey);

var proxy = clean(params.http_proxy);
if (proxy !== '') {
    request.setProxy(proxy);
}

var response = request.post(ENDPOINT_URL, JSON.stringify(body));
var status = request.getStatus();

if (status < 200 || status > 299) {
    fail('HTTP ' + status + ' from middleware: ' + String(response).substr(0, 300));
}

// 7. Save ticket ID and link after successful create (including duplicate retry).
var tags = {};
if (kind === 'create') {
    var data = null;
    try {
        data = JSON.parse(response);
    } catch (e) {
        data = null;
    }

    if (data === null || data.ticket_id === undefined ||
        data.ticket_id === null || String(data.ticket_id) === '') {
        fail('Create response has no ticket_id: ' + String(response).substr(0, 300));
    }

    tags[TICKET_TAG] = String(data.ticket_id);
    tags[LINK_TAG] = helpicalUrl + '/tickets/' + String(data.ticket_id);
}

return JSON.stringify({tags: tags});
