# تثبيت Claude Kiwi V6 على Android باستخدام Termux

> تعليمات V6. هذه تعليمات تثبيت النسخة التجريبية `v6.0.0-beta.1`.

## متطلبات الهاتف

- Kiwi Browser يدعم تثبيت الإضافات.
- Termux من مصدر موثوق وحديث.
- اتصال إنترنت أثناء التنزيل والتثبيت.
- مساحة فارغة لتنزيل المشروع وتثبيت حزم Node.js.

## تثبيت بأمر واحد

لتثبيت V6 Beta 1، افتح Termux والصق:

```bash
curl -fsSL https://raw.githubusercontent.com/yasrkazy5-lang/Cloud-controls-my-Kiwi-mobile-browser-/v6.0.0-beta.1/scripts/install-termux.sh | bash
```

سيُنشأ المشروع في `~/claude-kiwi-v6`، ويُثبّت Node.js LTS عند الحاجة وحزم Bridge. لا يحذف المثبّت مجلد `~/claude-kiwi` القديم، ويرفض الكتابة فوق مجلد V6 موجود.

## تشغيل الخدمات

```bash
cd ~/claude-kiwi-v6
bash scripts/start.sh
```

يشغّل الملف:
- Bridge على `127.0.0.1:8765`
- MCP HTTP على `127.0.0.1:8787/mcp`
- Cloudflare Quick Tunnel ويعرض رابط MCP الحالي

انسخ رابط MCP الذي يظهر في Termux إلى إعداد اتصال Claude. رابط Quick Tunnel مؤقت وقد يتغير بعد إعادة التشغيل.

## إيقاف الخدمات

```bash
cd ~/claude-kiwi-v6
bash scripts/stop.sh
```

## تثبيت الإضافة في Kiwi

1. فك ضغط ملف `Claude-Kiwi-V6.zip`.
2. افتح `kiwi://extensions`.
3. فعّل وضع المطوّر إذا كان مطلوبًا.
4. اختر تحميل إضافة غير مضغوطة وحدد مجلد `extension/`.
5. افتح تبويب موقع عادي، ثم افحص حالة الاتصال من نافذة الإضافة.

## التحقق من Bridge

```bash
curl -fsS http://127.0.0.1:8765/status
```

إذا ظهر `waitingBrowsers: 1` أو أكثر، فهناك صفحة إضافة تنتظر أوامر Bridge. قيمة صفر تعني عدم وجود طلب long-poll نشط في تلك اللحظة.

## السجلات

- `logs/bridge.log`
- `logs/mcp.log`
- `logs/cloudflared.log`

لا تشارك روابط الأنفاق أو رموز الاتصال أو كلمات المرور علنًا. لا تستخدم المتصفح لتنفيذ دفع أو حذف أو إرسال بيانات حساسة دون مراجعة وموافقة يدوية.
