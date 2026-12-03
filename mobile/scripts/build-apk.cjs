// Genera un APK instalable SIN servidores de Expo: prebuild + Gradle (Windows).
//   npm run apk:local                      -> solo arm64-v8a (casi todos los teléfonos), compila más rápido
//   set APK_ARCH=arm64-v8a,armeabi-v7a,x86_64 && npm run apk:local   -> más arquitecturas
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const androidDir = path.join(root, 'android');
const fail = (msg) => { console.error(`\n✖ ${msg}\n`); process.exit(1); };
const run = (cmd, args, cwd) => spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: true });

// 1) Java 17 o superior
const java = spawnSync('java', ['-version'], { encoding: 'utf8', shell: true });
const major = Number(/version "(\d+)/.exec(`${java.stderr}${java.stdout}`)?.[1]);
if (!major) fail('No encuentro Java. Instala un JDK 17 o superior (p. ej. `winget install EclipseAdoptium.Temurin.17.JDK`) y define JAVA_HOME.');
if (major < 17) fail(`Tienes Java ${major}; se necesita 17 o superior.`);
console.log(`✔ Java ${major}`);

// 2) Android SDK
const sdkCandidates = [process.env.ANDROID_HOME, process.env.ANDROID_SDK_ROOT, path.join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk')];
const sdk = sdkCandidates.find((p) => p && fs.existsSync(p));
if (!sdk) fail('No encuentro el Android SDK. Instala Android Studio (`winget install Google.AndroidStudio`), ábrelo una vez para que descargue el SDK y define ANDROID_HOME (normalmente C:/Users/<tu usuario>/AppData/Local/Android/Sdk).');
console.log(`✔ Android SDK: ${sdk}`);

// 3) URL del backend
const envFile = path.join(root, '.env');
if (!fs.existsSync(envFile) || !/^EXPO_PUBLIC_API_URL=\S+/m.test(fs.readFileSync(envFile, 'utf8'))) {
  console.warn('⚠ Falta EXPO_PUBLIC_API_URL en mobile/.env: el APK arrancará en modo local; la URL del backend FastAPI se puede escribir luego en Simulador IoT → «Conexión del backend».');
} else {
  console.log(`✔ ${/^EXPO_PUBLIC_API_URL=(\S+)/m.exec(fs.readFileSync(envFile, 'utf8'))[1]}`);
}

// 4) Proyecto nativo (android/ está en .gitignore). `expo prebuild` reescribe los scripts android/ios de
//    package.json; se restauran para no ensuciar el repositorio.
if (!fs.existsSync(androidDir) || process.argv.includes('--clean')) {
  const pkgPath = path.join(root, 'package.json');
  const pkgBefore = fs.readFileSync(pkgPath, 'utf8');
  const r = run('npx', ['expo', 'prebuild', '--platform', 'android', '--no-install', ...(process.argv.includes('--clean') ? ['--clean'] : [])], root);
  if (fs.readFileSync(pkgPath, 'utf8') !== pkgBefore) fs.writeFileSync(pkgPath, pkgBefore);
  if (r.status !== 0) fail('Falló `expo prebuild`.');
}
const localProps = path.join(androidDir, 'local.properties');
if (!fs.existsSync(localProps)) fs.writeFileSync(localProps, `sdk.dir=${sdk.split(path.sep).join('/')}\n`);

// 5) Gradle
const arch = process.env.APK_ARCH || 'arm64-v8a';
console.log(`\n▶ Compilando (arquitectura: ${arch}). La primera vez descarga Gradle, NDK y dependencias: puede tardar 15-30 min.\n`);
const g = run('gradlew.bat', ['assembleRelease', `-PreactNativeArchitectures=${arch}`], androidDir);
if (g.status !== 0) fail('Gradle falló. Revisa el error de arriba (licencias del SDK: `sdkmanager --licenses`).');

const apk = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
if (!fs.existsSync(apk)) fail('Gradle terminó pero no encuentro app-release.apk.');
console.log(`\n✔ APK listo (${(fs.statSync(apk).size / 1048576).toFixed(1)} MB):\n  ${apk}\n`);
