# 🚀 AURA.AI Release Portal (v1.0.0)

Welcome to the **Stable Production Release** of AURA.AI. This document provides official access to the platform across Windows, Android, and Web environments.

---

## 📦 Official Build Downloads

| Platform | Format | Deployment Status | Link |
|----------|---------|-------------------|------|
| **🌍 Web Version** | `.zip` | **READY** | [Download aura-ai-web-v1.0.0.zip](./aura-ai-web-v1.0.0.zip) |
| **🪟 Windows Desktop** | `.exe` | *Pre-Packaged* | See [Desktop Build Instructions](#-desktop-deployment-windows) |
| **📱 Android Mobile** | `.apk` | *Pre-Project* | See [Mobile Build Instructions](#-mobile-deployment-android) |

---

## 🛠️ Deployment Hub

### 🌍 Web Deployment (Instant)
1. Download the `aura-ai-web-v1.0.0.zip` file above.
2. Extract the contents.
3. Upload to any static host (Netlify, Vercel, or your own server).
4. Point your domain to `index.html`.

### 🖥️ Desktop Deployment (Windows)
To generate your own standalone installer:
1. Ensure **Developer Mode** is ON in Windows Settings.
2. Open terminal in the project root.
3. Run: `npm run build:win`
4. Find your installer in `dist-desktop/AURA.AI.exe`.

### 📱 Mobile Deployment (Android)
We have prepared the **Capacitor 8.0** native project for you.
1. Download [Android Studio](https://developer.android.com/studio).
2. Open the `/android` folder in this repository using Android Studio.
3. Go to **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
4. Your `.apk` will be ready for installation on any device.

---

## 🌟 Release Notes (v1.0.0)
- **🎙️ SER-Net Integration**: Real-time acoustic emotion recognition.
- **👁️ FaceScan Live**: Multimodal landmark tracking.
- **🧠 Fusion Hub**: Real-time logic for combining facial and vocal data.
- **🎨 Premium UX**: Complete brand integration with the new AURA.AI logo.

---

*AURA.AI &bull; Multimodal Emotional Intelligence &bull; 2026*
