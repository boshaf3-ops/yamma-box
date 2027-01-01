# ربط الجوال كيد تحكم

- `host.js` تنضاف للعبة، و`index.html` صفحة اليد اللي تنفتح على الجوال.
- اللعبة تشوف الجوال يد تحكم عادية عن طريق `navigator.getGamepads`.
- التعارف بين الجهازين عن طريق خدمة PeerJS العامة، وبعدها الاتصال مباشر (WebRTC).

## مكتبات
- PeerJS 1.5.5 — MIT — https://peerjs.com
- qrcode-generator 1.4.4 — Kazuhiko Arase — MIT
- QR Code علامة مسجلة لشركة DENSO WAVE.
