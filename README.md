<p align="center">
  <img src="https://raw.githubusercontent.com/HosseinKhashaypour85/ad_blocker_flutter/main/assets/logo.svg" width="180" alt="PayamBan logo">
</p>

# 🛡️ پیام‌بان (PayamBan)

**اپلیکیشن اندروید برای مسدود کردن کامل پیامک‌های تبلیغاتی و اسپم** — بدون نوتیف، بدون ویبره، حتی در کنترل‌سنتر نمایش داده نمی‌شود.

![Platform](https://img.shields.io/badge/platform-Android-green)
![Version](https://img.shields.io/badge/version-2.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

---

## ✨ ویژگی‌های اصلی

| ویژگی | توضیح |
|----------|---------|
| 🛡️ **سپر زنده** | مسدود کردن اعلان پیامک در سطح سیستم (NotificationListenerService) |
| 🔕 **بدون هیچ اثر** | پیامک بلاک‌شده: نوتیف ندارد، ویبره ندارد، در شید کنترل‌سنتر نمی‌آید |
| 📱 **اسکن هوشمند** | بررسی پیامک‌های اخیر و شناسایی خودکار سرشماره‌های تبلیغاتی/اسپم |
| 🌐 **فهرست سراسری** | اشتراک‌سازی سرشماره‌های گزارش‌شده بین تمام کاربران |
| ⚙️ **پشتیبانی MIUI/Xiaomi** | تشخیص خودکار گوشی‌های شیائومی/ردمی/پوکو و راهنمای فعال‌سازی Autostart |
| 🇮🇷 **بهینه برای ایران** | نرمال‌سازیشماره‌های ایرانی (`+989...`، `989...`، `09...`) |

---

## 📥 نصب

1. **دانلود**: [نسخه آخر از GitHub Releases](https://github.com/HosseinKhashaypour85/payamban/releases/latest)
2. **نصب**: فایل `app-release.apk` را روی گوشی اندروید نصب کنید
3. **اجازه نصب از منابع ناشناس** را در صورت نیاز فعال کنید

---

## 🚀 راه‌اندازی سریع

### ۱. فعال‌سازی سپر محافظت
برنامه را باز کنید → کارت «سپر محافظت زنده پیام‌بان» را بزنید → **تأیید و ادامه**

### ۲. تأیید مجوزها (همه الزامی هستند)
| مجوز | دلیل | مسیر تنظیمات |
|--------|------|-------------|
| **دسترسی به پیامک‌ها** | اسکن پیامک‌های اخیر برای یافتن تبلیغات | تنظیمات → برنامه‌ها → پیام‌بان → مجوزها → پیامک‌ها |
| **دسترسی به اعلان‌ها** | مسدود کردن اعلان در سطح سیستم | تنظیمات → برنامه‌ها → دسترسی ویژه → دسترسی به اعلان‌ها → پیام‌بان |
| **اجرای خودکار (Autostart)** | فقط روی شیائومی/ردمی/پوکو — برای کارکرد سرویس در پس‌زمینه | برنامه امنیت → مجوزها → اجرا در پس‌زمینه → پیام‌بان |

> ⚠️ **نکته مهم**: روی گوشی‌های **شیائومی/ردمی/پوکو** حتماً «اجرا در پس‌زمینه» را فعال کنید، وگرنه سرویس مسدودکننده کار نمی‌کند.

### ۳. تمام!
اکنون هر پیامک تبلیغاتی که از سرشماره‌های بلاک-лиست بیاید، **کاملاً نادیده گرفته می‌شود** — هیچ نوتوفی، هیچ ویبره، هیچ ردی در کنترل‌سنتر.

---

## 🔧 چطور کار می‌کند؟

```
┌─────────────────────────────────────────────────────────┐
│  پیامک ورودی از شبکه مخابراتی                           │
└─────────────────────┬───────────────────────────────────┘
                      ▼
┌─────────────────────────────────────────────────────────┐
│  Google Messages / سامانه پیامک پیش‌فرض                  │
│  (سازماندهی اعلان با Conversation/Message ID)           │
└─────────────────────┬───────────────────────────────────┘
                      ▼
┌─────────────────────────────────────────────────────────┐
│  NotificationListenerService (پیش‌زمینه)                 │
│  • استخراج شماره فرستنده از ۱۳ استراتژی مختلف          │
│  • نرمال‌سازی: +989xxxxxxxxx → 09xxxxxxxxx              │
│  • مقایسه با بلاک‌لیست محلی (SharedPreferences)        │
└─────────────────────┬───────────────────────────────────┘
                      ▼
        ┌─────────────┴─────────────┐
        ▼                           ▼
   ✅ در بلاک‌لیست            ❌ در بلاک‌لیست نیست
        ▼                           ▼
   cancelNotification()      اجازه نمایش اعلان
   (بدون اثر روی کاربر)
```

### استراتژی‌های استخراج شماره (اولویت‌دار)
1. `participant_normalized_destination` (Google Messages)
2. `conversation_id` → `android.messages` → `EXTRA_TEXT` regex
3. `people.list` → `messagingUser` → `resolvedSender`
4. `EXTRA_SUB_TEXT` / `EXTRA_TITLE` / `EXTRA_TEXT` (fallback)

---

## 📂 ساختار پروژه (Flutter)

```
lib/
├── core/
│   ├── services/
│   │   ├── sms_notification_access.dart   # MethodChannel به Android
│   │   ├── sms_promotion_scanner.dart     # اسکن هوشمند پیامک‌ها
│   │   └── api_client.dart                # ارتباط با سرور بلاک‌لیست سراسری
│   └── theme/                             # تم، رنگ، تایپوگرافی
├── presentation/
│   ├── bloc/                              # BLoC state management
│   │   ├── blocklist/                     # مدیریت لیست مسدود
│   │   └── shield/                        # حالت سپر محافظت
│   ├── widgets/
│   │   └── shield_hero_card.dart          # کارت فعال‌سازی سپر
│   └── screens/
└── main.dart
```

**Native Android (Kotlin):**
```
android/app/src/main/kotlin/com/payamban/adblocker/
├── MainActivity.kt                        # MethodChannel handlers
└── BlockedSmsNotificationListener.kt      # سرویس مسدودکننده اصلی
```

---

## 🛠️ بیلد از سورس

### پیش‌نیازها
- Flutter SDK ≥ 3.24
- Android SDK ≥ 34
- JDK 17+
- Git

### مراحل
```bash
# کلون مخزن Flutter (نسخه کامل اپلیکیشن)
git clone https://github.com/HosseinKhashaypour85/ad_blocker_flutter.git
cd ad_blocker_flutter

# نصب وابستگی‌ها
flutter pub get

# بیلد نسخه انتشار
flutter build apk --release

# خروجی: build/app/outputs/flutter-apk/app-release.apk
```

---

## 📦 Release Notes v2.0.0

- ✅ رفع باگ نرمال‌سازی شماره: `+989123456789` → `09123456789`
- ✅ ۱۳ استراتژی استخراج شماره فرستنده از اعلان
- ✅ پشتیبانی کامل Google Messages (`participant_normalized_destination`, `conversation_id`)
- ✅ تشخیص و راهنمای MIUI Autostart در UI
- ✅ لاگ‌های دیباگ کامل برای عیب‌یابی
- ✅ بهینه‌سازی عملکرد و ثبات سرویس پس‌زمینه

---

## 🤝 مشارکت

1. Fork کنید
2. Branch بسازید: `git checkout -b feature/amazing-feature`
3. Commit: `git commit -m 'Add amazing feature'`
4. Push: `git push origin feature/amazing-feature`
5. Pull Request باز کنید

---

## 📄 لایسنس

MIT License — آزاد برای استفاده، تغییر و توزیع.

---

## 🔗 لینک‌های مفید

- **مخزن اصلی اپلیکیشن (Flutter)**: [ad_blocker_flutter](https://github.com/HosseinKhashaypour85/ad_blocker_flutter)
- **ریلیزها**: [Releases](https://github.com/HosseinKhashaypour85/payamban/releases)
- **گزارش باگ**: [Issues](https://github.com/HosseinKhashaypour85/payamban/issues)

---

<p align="center">
  با ❤️ ساخته شده برای کاربران ایرانی
</p>
