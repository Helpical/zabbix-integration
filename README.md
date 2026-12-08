# Helpical Zabbix Integration

Integrate Zabbix monitoring with Helpical Service Desk. The integration sends Zabbix problem events to Helpical as tickets and adds subsequent acknowledgements, updates, and recovery events to the corresponding ticket.

## Current release

**Version:** 1.0.0  
**Contract version:** 1

- [Download the latest release](https://github.com/Helpical/zabbix-integration/releases/latest/download/helpical-zabbix-integration.zip)
- [Installation and configuration guide](docs/installation-guide.md)
- [Changelog](CHANGELOG.md)

## What is included

| File | Purpose |
|---|---|
| `media-type/helpical_zabbix_media_type_1.0.0.yaml` | Zabbix media type export. Import this file into Zabbix. |
| `media-type/helpical_zabbix_media_type_1.0.0.js` | Standalone copy of the webhook script embedded in the media type YAML. |
| `docs/installation-guide.md` | Customer setup, configuration, testing, and troubleshooting guide. |

**Important:** Import the YAML file into Zabbix. The separate JavaScript file is provided for inspection and source reference; it is not a separate installation step.

## Requirements

- Zabbix 7.0 or later. The media type file uses the Zabbix 7.0 export format.
- Helpical Cloud Enterprise plan or a Helpical On-Premise license with this integration feature.
- HTTPS connectivity from the Zabbix server (or the sending proxy) to `helpicalhub.ir`.
- A Helpical API key and the Helpical-side configuration described in the installation guide.

## Installation

1. Download the [latest ZIP release](https://github.com/YOUR-ORG/zabbix-helpical-integration/releases/latest/download/helpical-zabbix-integration.zip).
2. Extract the archive.
3. In Zabbix, go to **Alerts → Media types → Import**.
4. Import `media-type/helpical_zabbix_media_type_1.0.0.yaml`.
5. Follow the [installation and configuration guide](docs/installation-guide.md) to configure Helpical, macros, the dedicated Zabbix user, and trigger actions.

The integration's middleware endpoint is hosted by Helpical and is configured in the media type script. Customers do not need to install or host the middleware.

## Licensing and scope

The files distributed in this public repository are licensed under the MIT License. You may use, modify, and redistribute those files, subject to the license terms and retention of the copyright and permission notice.

The Helpical-hosted middleware service, its server-side source code, and Helpical Service Desk itself are not included in this repository and are not granted under this repository's MIT license. Access to the hosted middleware remains subject to Helpical's service terms and applicable license requirements.

## Support

For help with installation or integration errors, contact **support@helpical.com**. Do not send API keys or other secrets in support requests.

## Compatibility and changes

See [CHANGELOG.md](CHANGELOG.md) for release history. Always review the installation guide for version-specific requirements and configuration notes.
