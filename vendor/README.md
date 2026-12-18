# Vendored libraries

Copied in so the game has no build step and loads nothing from other sites.

| File | Library | Version | License | Source |
|---|---|---|---|---|
| `mqtt.esm.js` | MQTT.js | 5.18.0 | MIT (see `mqtt.LICENSE.md`) | https://github.com/mqttjs/MQTT.js |
| `qrcode.mjs` | qrcode-generator | 2.0.4 | MIT | https://github.com/kazuhikoarase/qrcode-generator |

To update: `npm pack mqtt qrcode-generator`, unpack, and copy `dist/mqtt.esm.js` and `dist/qrcode.mjs` here.
