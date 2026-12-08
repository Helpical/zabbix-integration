# Helpical and Zabbix Integration Guide

Setup guide for customers who run Zabbix

## About Helpical Service Desk

Helpical Service Desk is a platform where requests and incidents are recorded as tickets, routed to a department and followed until they are closed. Helpical can notify people about ticket events by SMS, email, Telegram, Bale, browser notification and webhook, and the webhook lets it pass those events on to other services as well.

Zabbix detects problems and notifies people, but a notification is only a message: it has no owner, SLA or history outside Zabbix. Sending problems to Helpical gives you:

- **A ticket for every incident.** Each problem is recorded with its importance, department and details, sits next to your other support requests, and is followed until it is resolved.
- **SLA tracking.** Helpical measures first response time and resolution time for each ticket. The SLA that applies is matched by department, working shift, ticket category and importance, so a Disaster can have a faster target than a Warning. Reminders can be defined for both times, and SLA reports show how well they are met.
- **Skill-based assignment.** Rules assign tickets to the staff of a department by skill.
- **Notifications where your team is.** Ticket events and reminders reach people by SMS, email, Telegram, Bale or browser notification, and other services through webhooks.
- **One place for the whole story.** Acknowledgements, comments and the recovery of the problem are added to the same ticket as replies, and a repeated delivery of the same problem does not create a second ticket.

**Availability:** this feature is available only in the Enterprise plan of Helpical Cloud licenses and in Helpical On-Premise licenses.

## 1. What this does

Once set up, Zabbix sends its problem messages to Helpical and Helpical turns them into tickets:

- **A problem starts:** a new ticket is created, in the department and category you choose, with the Zabbix problem message in the ticket.
- **Someone acknowledges the problem, adds a comment, changes its severity or closes it in Zabbix:** the update message is added to the ticket as a reply.
- **The problem is resolved:** a reply is added to the ticket ("Problem has been resolved at ..."). The ticket can also be closed automatically, if you ask for that.
- **The same Zabbix event is delivered twice** (for example when Zabbix retries after a network error): no second ticket is created.
- **The same trigger fires again later:** a new ticket is created, because it is a new problem.

In Zabbix, the ticket is linked to the problem. Click the problem name in Zabbix and choose **Helpical Ticket** to open the ticket.

## 2. What you need

- A Helpical license that includes this feature: the Enterprise plan of Helpical Cloud, or a Helpical On-Premise license.
- A running Zabbix server with the web frontend. The media type file is in the Zabbix 7.0 export format, so use Zabbix 7.0 or later.
- The Zabbix server (or the Zabbix proxy that sends the alerts) must be able to reach `https://helpicalhub.ir` over HTTPS. If it must use a web proxy, see the `http_proxy` setting in section 5.
- A Helpical administrator account, to create the user, custom fields and API key.
- A Zabbix administrator account (Super admin), to import the media type, create a user and an action.
- The media type file `helpical_zabbix_media_type_1.0.0.yaml`, provided by Helpical.

## 3. Step 1: Prepare Helpical

The Helpical support team is with you through this setup. They help you find the IDs you need and prepare the configuration, so ask them whenever a step is unclear.

Until the Zabbix add-on is released, the IDs in Steps 1 and 2 are collected and entered by hand. After the add-on is released, the API key, the fields and the routing are all set up in its pages (Settings > General Settings > Addons), with no IDs and no coding.

### 3.1 Create a dedicated user

Create a Helpical user that will own the Zabbix tickets, for example "Zabbix Alerts". Note its **user ID**.

### 3.2 Get an API key

Create the Helpical **API key** that the integration will use. Today you can create it in **Settings > General Settings > Security**. When the Zabbix add-on is released, the key will be created on its own page in **Settings > General Settings > Addons**. Keep it secret: anyone who has it can create tickets.

### 3.3 Create the ticket custom fields

Create these custom fields on tickets, all as **plain text** fields, and write down the **ID** of each one.

| Field name (suggested) | Needed? | What it holds |
| --- | --- | --- |
| Zabbix Source | **Required** | The name of your Zabbix installation |
| Zabbix Event ID | **Required** | The Zabbix event ID of the problem |
| Zabbix Severity | Recommended | The severity of the problem, for example "High" |
| Zabbix Host Name | Recommended | The host the problem belongs to |
| Zabbix Host Groups | Recommended | The host groups of the host |
| Zabbix Host IP | Optional | The IP address of the host |
| Zabbix Operational Data | Optional | The operational data of the trigger |
| Zabbix Event URL | Optional | A link to the problem in Zabbix |

The first two are how Helpical recognises a repeated delivery of the same problem, so they must exist. Without them, no tickets are created.

### 3.4 Decide where tickets go

Note the **department ID** (and, if you use them, the **category ID**) for each kind of problem. You can send different problems to different departments, based on these values of the problem:

- the **host group**, for example hosts in `Databases` go to the Database department;
- the **severity**, for example Disaster goes to a senior department;
- the **host name** or **host IP address**;
- the **trigger name**;
- the **Zabbix source name**, if you run more than one Zabbix.

Values are compared exactly (capitals matter, there are no wildcards). If a host is in several groups, a rule that lists one of them matches. A default department catches everything else.

## 4. Step 2: Send the setup details to Helpical

Until the add-on is released, the Helpical support team works with you on this step. They help you collect the IDs and prepare the configuration on the Helpical side, which is done once per customer. Collect these details, or go through them together with support:

| Item | Example |
| --- | --- |
| Your Helpical hostname | `yourcompany.helpical.ir` |
| Owner user ID | 47 |
| Custom field IDs | Source: 21, Event ID: 34, Severity: 73, Host Name: 68, Host Groups: 85, Host IP: 86, Operational Data: 87, Event URL: 91 |
| Routing rules | host group `Databases` to department 3, category 7; severity 5 (Disaster) to department 2; default: department 1 |
| Severity to importance | Use the default table in section 8, or tell the team what you want |

Do not send the API key by email or chat. Keep it for Step 3.

Wait for the Helpical team to confirm that your hostname is registered.

Whether a resolved problem also closes its ticket is not set on the Helpical side. You choose it in Zabbix, in Step 3.

## 5. Step 3: Configure Zabbix

Do these in order. You need the Super admin role in Zabbix.

### 5.1 Create the two macros

Go to **Administration > Macros** and add:

| Macro | Value | Type |
| --- | --- | --- |
| `{$HELPICAL_SECRET}` | the Helpical API key from Step 1 | **Secret text** |
| `{$ZABBIX.URL}` | the address of your Zabbix web frontend, for example `https://zabbix.yourcompany.com` (no slash at the end) | Text |

`{$ZABBIX.URL}` is used to put a link to the problem in the ticket. Use **Secret text** for the key, so Zabbix hides it after you save.

### 5.2 Import the media type

Go to **Alerts > Media types**, click **Import**, choose the file `helpical_zabbix_media_type_1.0.0.yaml` and import it. A media type named **Helpical Service Desk** appears.

Open it and check its parameters:

| Parameter | What to enter |
| --- | --- |
| `helpical_url` | Your Helpical address, for example `https://yourcompany.helpical.ir`. It must start with `https://`, with no slash at the end, no path and no port. The example value in the file (`https://demo.helpical.ir`) must be replaced. |
| `helpical_secret` | Leave as it is: `{$HELPICAL_SECRET}` |
| `zbx_close_ticket_on_recovery` | `true` to close the ticket when the problem is resolved, `false` (default) to only add a reply |
| `zbx_source` | The name of this Zabbix installation. The default `Zabbix Server` is fine for one Zabbix. **Do not change it later**, because it is part of how repeated deliveries are recognised. If several Zabbix installations send to the same Helpical, give each one its own name. |
| `http_proxy` | Only if the Zabbix server must use a web proxy, for example `http://proxy.yourcompany.com:3128`. Otherwise leave it empty. |

Leave all other parameters (the ones starting with `zbx_`) unchanged. The address that receives the data is built into the media type, so you do not enter it.

You can change the texts in the **Message templates** tab. The ticket text is the problem message, so whatever the template contains is what your agents read. The link to the problem in Zabbix is added automatically if the template does not contain it.

### 5.3 Create a dedicated Zabbix user

Create a user only for this integration, for example `helpical`, in **Users > Users**.

1. Give it a role that can receive notifications (a plain **User role** is enough) and add it to a user group that has at least **Read** permission on the host groups whose problems should become tickets. Zabbix only sends a user the problems of hosts the user may see.
2. In the **Media** tab, add media: type **Helpical Service Desk**, **Send to** any text (for example `helpical`, Zabbix requires a value), **When active** all the time (`1-7,00:00-24:00`), **Use if severity** all severities selected, status **Enabled**.

### 5.4 Create the action

Go to **Alerts > Actions > Trigger actions** and create an action, for example "Send problems to Helpical".

- **Conditions (optional):** use them to limit which problems become tickets, for example only host groups you chose, or only severity Average and above. With no condition, every problem is sent.
- **Operations** (problem started): add **Send message**: Send to users `helpical`, Send only to **Helpical Service Desk**. Keep one step only (step 1 to 1).
- **Recovery operations:** add **Send message** with the same user and media type.
- **Update operations:** add **Send message** with the same user and media type. This sends acknowledgements, comments and other updates as replies. Add it as a named user, because "Notify all involved" does not include the `helpical` user.

Leave the message fields on the default. Then enable the action.

**Important:** do not add more steps that send the problem message again, for example repeating the message every 30 minutes. Each repeat would be added to the ticket as a new reply.

Problems that started before the action was enabled have no ticket. Their later updates are skipped. Only new problems get tickets.

## 6. Step 4: Make your triggers ticket-friendly

Tickets are only as useful as the problems behind them. For each trigger:

- **Trigger name:** it becomes the end of the ticket title. The title is `[Zabbix]`, the host name and the trigger name, cut to 60 characters, so put the important words first and do not repeat the host name in the trigger name. The full text stays in the ticket.
- **Severity:** sets the ticket's importance (see section 8). Use the Zabbix severities on purpose, because they decide the ticket's priority and its SLA.
- **Operational data:** shown in the ticket text and saved in its field. Add the value that explains the problem, for example `{ITEM.LASTVALUE}`.
- **Host groups:** can be used to choose the department, so keep them organised (for example one group per team).
- Use sensible trigger expressions with a recovery condition or a time window, so short blips do not create tickets.

### Links back to Zabbix

The ticket contains a link to the problem. It is built from the `{$ZABBIX.URL}` macro, so make sure it is the address your agents can open from their own computers, not an internal name.

## 7. Step 5: Test it

You can first check the connection from the media type, then test with a real problem.

**Check from the media type:** in **Alerts > Media types**, click **Test** next to Helpical Service Desk. Fill in sample values: `zbx_event_value` = `1`, a number in `zbx_event_id` that you have not used before, a `zbx_event_name`, `zbx_host_name`, `zbx_host_groups`, `zbx_event_nseverity` (for example `3`) and a `zbx_message`. This creates a **real ticket** in Helpical, so close it afterwards. A success shows the ticket ID.

**Test with a real problem:**

1. Pick a test host and a harmless trigger, for example one on a test item that you can push above its threshold.
2. Make the trigger fire. Within a minute, a new ticket appears in Helpical, in the right department, with the host, severity and details filled in.
3. In Zabbix, click the problem name. The menu has a **Helpical Ticket** link that opens the ticket.
4. Acknowledge the problem with a message. The message appears as a reply in the ticket.
5. Make the problem go away. The ticket gets a reply that the problem has been resolved (and is closed, if you set `zbx_close_ticket_on_recovery` to `true`).
6. Make the trigger fire again. A **new** ticket is created.

If something fails, see **Reports > Action log** in Zabbix (section 9).

## 8. How problems become tickets

| Ticket part | Comes from |
| --- | --- |
| Title | `[Zabbix]`, the host name and the trigger name, shortened to 60 characters |
| Text | The problem message of the media type (by default: start time, problem name, host, severity, operational data, event ID, trigger URL, and the link to the event) |
| Importance | The Zabbix severity (table below) |
| Department and category | Your routing rules |
| Owner | The dedicated Helpical user |
| Custom fields | Source, event ID, severity name, host name, host groups, host IP, operational data, event link |

Zabbix severity and ticket importance (default; the Helpical team can change it for you):

| Zabbix severity | Ticket importance |
| --- | --- |
| Not classified | Low |
| Information | Low |
| Warning | Normal |
| Average | Normal |
| High | High |
| Disaster | Critical |

**Duplicates:** a ticket is identified by your Zabbix name (`zbx_source`) plus the Zabbix event ID. If the same event is delivered again, the existing ticket is used and nothing new is created.

**Updates:** after a ticket is created, Zabbix saves its number on the problem in two hidden tags (`__zbx_helpical_ticket` and `__zbx_helpical_url`). Acknowledgements, comments and the recovery use that number to find the ticket. Do not delete these tags.

## 9. Troubleshooting

Zabbix records every notification, with its status and the error text, in **Reports > Action log**. Look there first and filter by the Helpical Service Desk media type. Zabbix repeats a failed notification a few times by itself (the number of attempts is set in the media type), and this is safe: repeats never create a second ticket.

Messages that start with `Helpical:` come from the media type itself. For example, `parameter helpical_url is empty` or `helpical_secret is empty` mean the setting is missing; `HTTP 401 from middleware` and the lines below come from the Helpical side.

| Answer from Helpical | Meaning | What to do |
| --- | --- | --- |
| 401 | The API key is not accepted | Check the value of the `{$HELPICAL_SECRET}` macro (a left-over placeholder is a common cause) and that the key is still active in Helpical |
| 404 | Your hostname is not registered | Check `helpical_url` in the media type, and ask the Helpical team to confirm your registration |
| 403 | Your integration is switched off | Contact the Helpical team |
| 400 | The request is not valid, for example `helpical_url` has `http://`, a path or a port, or a required value such as the event ID is empty | Fix `helpical_url` as in section 5.2, and do not remove parameters from the media type |
| 413 | The request body is too large | Contact the Helpical team |
| 422 | No routing rule matched the problem and there is no default, or its severity has no importance set | Ask the Helpical team to add a default route or the missing rule |
| 409 | More than one ticket matches the same event | Contact the Helpical team |
| 500 | A setting on the Helpical side is wrong (for example a field ID) | Contact the Helpical team |
| 502 or 503 | Helpical could not answer or was busy | Usually temporary; Zabbix retries |

If a problem appears in Zabbix but nothing arrives in Helpical, check:

- Is the action enabled, and do its conditions match the problem?
- Does the `helpical` user have **Read** permission on the host's group, and is its media enabled for that severity and time?
- Is there a line for it in **Reports > Action log**? If not, the action did not send it. If there is, read its error text.
- Is the Zabbix server (or proxy) able to open `https://helpicalhub.ir`? If a web proxy is needed, set `http_proxy`.
- A message in the Zabbix server log saying `Helpical: no ticket ID tag on event ... update skipped` means the problem has no ticket, for example because it started before the integration was enabled. This is expected for old problems.

When you contact the Helpical team, send the error text and status from **Reports > Action log**, your hostname, and the time. Never send the API key.

## 10. Good practice

- Use the dedicated `helpical` user only for this integration, and keep its action to one send step.
- Keep `zbx_source` fixed and unique for each Zabbix installation.
- Limit the action to the problems that deserve a ticket (host groups, severity from Average up, or trigger tags), so your service desk is not flooded.
- Use trigger dependencies and sensible recovery conditions, so one outage does not become hundreds of tickets.
- Rate limits will be applied to Helpical API calls. Requests above the limit may be refused, and Zabbix retries failed notifications, so a focused action keeps you well below it.
- Keep the API key only in the secret macro, never in the media type or in notes, and rotate it if it is ever exposed.
- Review the severities, host groups and routing now and then, so important problems reach the right team.
