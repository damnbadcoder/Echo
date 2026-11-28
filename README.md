# Echo

Echo is a decentralized, off-grid peer-to-peer messaging application for Android. It operates directly device-to-device over Bluetooth Low Energy (BLE) without internet access, cellular networks, Wi-Fi infrastructure, or centralized servers.

---

## Preview

<p align="center">
  <img src="assets/screenshots/discover.png" width="300" alt="Discover Screen" />
  &nbsp;&nbsp;&nbsp;&nbsp;
  <img src="assets/screenshots/chat.png" width="300" alt="Chat Screen" />
</p>

---

## Current Features

- **Off-Grid BLE Transport:** Communicates directly between Android devices using custom GATT server and client native modules.
- **Real-Time Peer Discovery:** Scans and lists nearby Echo nodes with signal strength (RSSI) indicators:
  - Strong (>= -60 dBm)
  - Good (>= -75 dBm)
  - Fair (>= -90 dBm)
  - Weak (< -90 dBm)
- **Channels & Direct Messages:**
  - Default global broadcast room (`global_mesh_room`).
  - Custom topic channels (such as `#general` or `#rescue`).
  - Direct 1-on-1 private messaging to discovered peer nodes.
- **Cryptographic Identities:** On-device identity generation using Ed25519 and X25519 keypairs, persisted locally in secure hardware storage via Expo SecureStore.
- **Packet Framing & Chunking:** Custom binary wire protocol framing with automated chunking and reassembly to reliably transmit payloads across BLE MTU limits.
- **Local Persistence:** Encrypted local message and room history stored on-device using SQLite (`expo-sqlite`).
- **Anti-Tracking Advertising Tags:** Rotates advertising tags to prevent persistent physical hardware tracking.

---

## System Requirements

- **Target OS:** Android 8.0 (API level 26) through Android 13+ (API level 33+)
- **Hardware:** Bluetooth 4.2+ with BLE Peripheral and Central support
- **Development Environment:**
  - Node.js: v18.0.0 or higher
  - Java Development Kit: OpenJDK 17
  - Android SDK: Platform API 34 or 35, Build-Tools 35.0.0+

---

## Environment Setup by Operating System

### Linux (Ubuntu / Debian)

1. Update packages and install OpenJDK 17 and dependencies:
   ```bash
   sudo apt update
   sudo apt install -y openjdk-17-jdk git curl unzip
   ```

2. Install Node.js (LTS):
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt install -y nodejs
   ```

3. Install Android Command Line Tools or Android Studio:
   Download Android Studio from the official website or install the command line tools.
   Export the environment variables in your `~/.bashrc` or `~/.zshrc`:
   ```bash
   export ANDROID_HOME=$HOME/Android/Sdk
   export PATH=$PATH:$ANDROID_HOME/emulator
   export PATH=$PATH:$ANDROID_HOME/platform-tools
   export PATH=$PATH:$ANDROID_HOME/cmdline-tools/latest/bin
   ```
   Apply changes:
   ```bash
   source ~/.bashrc
   ```

### Linux (Arch Linux)

1. Install JDK 17, Node.js, and Android platform tools:
   ```bash
   sudo pacman -S jdk17-openjdk nodejs npm android-tools
   ```

2. Set default Java version:
   ```bash
   sudo archlinux-java set java-17-openjdk
   ```

3. Configure environment variables in `~/.bashrc` or `~/.zshrc`:
   ```bash
   export ANDROID_HOME=$HOME/Android/Sdk
   export PATH=$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin
   ```

### macOS

1. Install Homebrew if not already installed, then install OpenJDK 17 and Node.js:
   ```bash
   brew install openjdk@17 node android-platform-tools
   ```

2. Symlink OpenJDK for the system Java wrapper:
   ```bash
   sudo ln -sfn $(brew --prefix)/opt/openjdk@17/libexec/openjdk.jdk /Library/Java/JavaVirtualMachines/openjdk-17.jdk
   ```

3. Install Android Studio via Homebrew or manually:
   ```bash
   brew install --cask android-studio
   ```

4. Configure environment variables in `~/.zshrc`:
   ```bash
   export JAVA_HOME=$(/usr/libexec/java_home -v 17)
   export ANDROID_HOME=$HOME/Library/Android/sdk
   export PATH=$PATH:$ANDROID_HOME/emulator
   export PATH=$PATH:$ANDROID_HOME/platform-tools
   export PATH=$PATH:$ANDROID_HOME/cmdline-tools/latest/bin
   ```
   Apply changes:
   ```bash
   source ~/.zshrc
   ```

### Windows

1. Install OpenJDK 17, Node.js LTS, and Android Studio using Windows Package Manager (`winget` in PowerShell as Administrator):
   ```powershell
   winget install Microsoft.OpenJDK.17
   winget install OpenJS.NodeJS.LTS
   winget install Google.AndroidStudio
   ```

2. Configure System Environment Variables:
   - Set `JAVA_HOME` to your JDK directory (typically `C:\Program Files\Microsoft\jdk-17...`).
   - Set `ANDROID_HOME` to `C:\Users\<YourUsername>\AppData\Local\Android\Sdk`.
   - Add the following paths to your system `Path` variable:
     - `%ANDROID_HOME%\platform-tools`
     - `%ANDROID_HOME%\cmdline-tools\latest\bin`
     - `%JAVA_HOME%\bin`

3. Open a new PowerShell terminal to verify:
   ```powershell
   java -version
   node -v
   adb --version
   ```

---

## Build and Run Instructions

### 1. Clone and Install Dependencies

```bash
git clone https://github.com/damnbadcoder/Echo.git
cd Echo
npm install
```

### 2. Run Automated Tests

Run the test suite to verify cryptographic operations, binary wire protocol framing, chunking pipelines, and dispatcher queues:

```bash
npx vitest run
```

### 3. Start Development Server

To start Metro and the Expo development server:

```bash
npx expo start
```

To run directly on a connected Android device with development client:

```bash
npx expo run:android
```

For frontend layout and styling inspection in a browser:

```bash
npx expo start --web
```

A lightweight web fallback (`store.web.ts`) is provided solely for browser UI previewing. Full BLE mesh routing requires an Android device.

### 4. Build Standalone Android APK

#### Linux / macOS
```bash
cd android
./gradlew assembleRelease
cd ..
```

#### Windows (PowerShell / Command Prompt)
```powershell
cd android
.\gradlew.bat assembleRelease
cd ..
```

The compiled release APK will be generated at:
```text
android/app/build/outputs/apk/release/app-release.apk
```

To build a debug APK instead, replace `assembleRelease` with `assembleDebug`.

### 5. Install APK via ADB

Ensure your Android device is connected via USB and recognized:

```bash
adb devices
```

Install the APK:

```bash
adb install -r android/app/build/outputs/apk/release/app-release.apk
```

---

## Sideloading, Play Protect, and Developer Setup

### 1. Enabling Developer Mode and USB Debugging

To install the APK directly from your computer over USB, your phone must have Developer Mode and USB Debugging enabled:

1. Open **Settings** on your Android device.
2. Navigate to **About Phone** (or **Software Information** on Samsung devices).
3. Tap **Build Number** repeatedly seven (7) times until a prompt announces "You are now a developer!".
4. Go back to **Settings** -> **System** -> **Developer Options** (or **Additional Settings** on Xiaomi/MIUI).
5. Toggle **USB Debugging** to ON.
6. Connect the phone to your computer with a USB cable.
7. When the prompt **"Allow USB debugging?"** appears on your device screen, check **"Always allow from this computer"** and tap **Allow**.

### 2. Resolving Google Play Protect Warnings

Because Echo is built locally or downloaded outside of the Google Play Store, it is signed with a local/custom certificate. Google Play Protect will flag sideloaded APKs with a security warning.

#### Common Play Protect Scenarios and Solutions:

- **"Unrecognized App / Blocked by Play Protect" dialog during manual install:**
  - Tap **More details** (small text below the warning).
  - Tap **Install anyway (unsafe)** to proceed with the installation.
- **Installation completely blocked by OS:**
  - Open the **Google Play Store** app.
  - Tap your profile icon in the top right corner.
  - Tap **Play Protect** -> tap the **Settings icon** (gear in the top right).
  - Temporarily toggle off **Scan apps with Play Protect**.
  - Re-install the APK, then re-enable the setting if desired.
- **ADB install blocked by Play Protect prompt:**
  - When running `adb install`, check your device screen. Play Protect may show a prompt asking whether to allow the installation from an unknown source. Tap **Install** or **Allow**.

### 3. Permissions and OEM Background Restrictions

For Echo to function properly off-grid, the following device settings must be configured:

- **Bluetooth and Nearby Devices Permissions:**
  - On Android 12 and 13+ (API 31+), Echo prompts for `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`, and `BLUETOOTH_ADVERTISE`. These must be set to "Allow".
- **Location Services (GPS Toggle):**
  - On Android 8.0 through Android 11, the Android OS requires system Location Services (GPS) to be switched **ON** in the notification quick settings panel in order to discover BLE advertisements, even though Echo does not access or store geographical GPS coordinates.
- **Battery Optimization and Background Killing:**
  - Aggressive battery managers on devices manufactured by Xiaomi (MIUI/HyperOS), Samsung (OneUI), Huawei, and OnePlus (OxygenOS) terminate background BLE GATT connections.
  - Navigate to **Settings** -> **Apps** -> **Echo** -> **Battery** and select **Unrestricted** (or "Don't optimize") to maintain continuous mesh node listening.

---

## Repository Structure

```text
Echo/
├── android/                  # Native Android project configuration and Gradle scripts
├── assets/                   # App icons, splash graphics, and tab drawables
├── modules/
│   └── ble-mesh/             # Native Android BLE GATT server and central manager module
├── src/
│   ├── app/
│   │   ├── _layout.tsx       # Root layout, theme setup, and permission gateway
│   │   ├── index.tsx         # Node discovery, RSSI signal display, and channel navigation
│   │   └── chat.tsx          # Real-time chat screen, message feed, and room controller
│   ├── components/
│   │   ├── RadioAccessGate.tsx # Runtime Bluetooth and Location permission controller
│   │   ├── animated-icon.tsx   # Startup splash animation overlay
│   │   └── app-tabs.tsx        # Bottom tab navigation bar
│   └── lib/
│       ├── MeshService.ts    # BLE lifecycle manager, GATT routing, and packet scheduler
│       ├── protocol.ts       # Binary wire protocol framing and serialization
│       ├── chunker.ts        # MTU packet chunker and reassembly buffer
│       ├── crypto-core.ts    # Ed25519, X25519, and XChaCha20-Poly1305 cryptographic engine
│       ├── store.ts          # SQLite message history and SecureStore identity persistence
│       ├── store.web.ts      # Web storage fallback for browser UI preview
│       ├── dispatcher.ts     # Internal packet event dispatcher
│       └── tag-manager.ts    # Anti-tracking rotating advertisement tag generator
├── package.json              # Project dependencies and operational scripts
└── tsconfig.json             # TypeScript compiler configuration
```

---

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
