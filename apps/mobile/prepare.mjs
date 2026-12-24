// Creates the iPhone or Android project around the built game: node prepare.mjs ios|android
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
const target = process.argv[2], here = new URL('.', import.meta.url).pathname, version = JSON.parse(readFileSync(here + '../../package.json', 'utf8')).version, build = version.split('.').reduce((n, p) => n * 100 + parseInt(p, 10), 0);
if (!['ios', 'android'].includes(target)) throw new Error('Say ios or android');
/** Edits a file and stops if the expected text is not there, so a changed template never slips through. */
const edit = (file, ...pairs) => { let s = readFileSync(here + file, 'utf8'); for (const [a, b] of pairs) { if (typeof a === 'string' ? !s.includes(a) : !a.test(s)) throw new Error(`${file}: could not find ${a}`); s = b === null ? s.replace(a, (_, head, pad) => `${head}${pad}application.isIdleTimerDisabled = true\n${pad}return true`) : s.replace(a, () => b); } writeFileSync(here + file, s); };
const icon = (size) => sharp(here + 'icon.png').resize(size, size), night = (w, h) => sharp({ create: { width: w, height: h, channels: 3, background: '#04060b' } }).png();
rmSync(here + target, { recursive: true, force: true }); rmSync(here + 'www', { recursive: true, force: true }); cpSync(here + '../../dist', here + 'www', { recursive: true });
execFileSync(process.execPath, [here + 'node_modules/@capacitor/cli/bin/capacitor', 'add', target], { cwd: here, stdio: 'inherit' });
if (target === 'ios') {
  const plist = 'ios/App/App/Info.plist', land = '<string>UIInterfaceOrientationLandscapeLeft</string>\n\t\t<string>UIInterfaceOrientationLandscapeRight</string>';
  edit(plist, [/<key>UISupportedInterfaceOrientations<\/key>\s*<array>[\s\S]*?<\/array>/, `<key>UISupportedInterfaceOrientations</key>\n\t<array>\n\t\t${land}\n\t</array>`], [/<key>UISupportedInterfaceOrientations~ipad<\/key>\s*<array>[\s\S]*?<\/array>/, `<key>UISupportedInterfaceOrientations~ipad</key>\n\t<array>\n\t\t${land}\n\t</array>\n\t<key>UIRequiresFullScreen</key>\n\t<true/>\n\t<key>UIStatusBarHidden</key>\n\t<true/>\n\t<key>CADisableMinimumFrameDurationOnPhone</key>\n\t<true/>`], [/<key>UIViewControllerBasedStatusBarAppearance<\/key>\s*<true\/>/, '<key>UIViewControllerBasedStatusBarAppearance</key>\n\t<false/>'], ['<string>armv7</string>', '<string>arm64</string>']);
  // Keep the screen on while the game is open.
  edit('ios/App/App/AppDelegate.swift', [/(didFinishLaunchingWithOptions[^{]*\{\s*\n)(\s*)return true/, null]);
  edit('ios/App/App.xcodeproj/project.pbxproj', [/MARKETING_VERSION = 1\.0;/g, `MARKETING_VERSION = ${version};`], [/CURRENT_PROJECT_VERSION = 1;/g, `CURRENT_PROJECT_VERSION = ${build};`]);
  await icon(1024).flatten().removeAlpha().png().toFile(here + 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'); for (const s of ['', '-1', '-2']) await night(2732, 2732).toFile(here + `ios/App/App/Assets.xcassets/Splash.imageset/splash-2732x2732${s}.png`);
} else {
  const app = 'android/app/', res = here + app + 'src/main/res/';
  edit(app + 'src/main/AndroidManifest.xml', ['android:name=".MainActivity"', 'android:name=".MainActivity"\n            android:screenOrientation="sensorLandscape"']);
  // A fixed signing key lets a new version install over the old one and keep its saves. For sideloading only.
  edit(app + 'build.gradle', ['versionCode 1', `versionCode ${build}`], ['versionName "1.0"', `versionName "${version}"`], ['    buildTypes {', "    signingConfigs {\n        debug {\n            storeFile file('../../sideload.keystore')\n            storePassword 'android'\n            keyAlias 'androiddebugkey'\n            keyPassword 'android'\n        }\n    }\n    buildTypes {"]);
  edit(app + 'src/main/java/com/hawk/eclipse/MainActivity.java', ['import com.getcapacitor.BridgeActivity;', 'import android.view.WindowManager;\nimport androidx.core.view.WindowCompat;\nimport androidx.core.view.WindowInsetsCompat;\nimport androidx.core.view.WindowInsetsControllerCompat;\nimport com.getcapacitor.BridgeActivity;'], [/EdgeToEdge\.enable\(this\);\s*\}/, `EdgeToEdge.enable(this);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideBars();
    }

    /** Swiping from the edge shows the system bars for a moment, then they leave again. */
    private void hideBars() {
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.systemBars());
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }`]);
  const D = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, k] of Object.entries(D)) { const n = Math.round(48 * k), f = Math.round(108 * k), round = Buffer.from(`<svg width="${n}" height="${n}"><circle cx="${n / 2}" cy="${n / 2}" r="${n / 2}"/></svg>`); await icon(n).png().toFile(`${res}mipmap-${d}/ic_launcher.png`); await icon(n).composite([{ input: round, blend: 'dest-in' }]).png().toFile(`${res}mipmap-${d}/ic_launcher_round.png`); await icon(f).png().toFile(`${res}mipmap-${d}/ic_launcher_foreground.png`); for (const [o, w, h] of [['land', 480, 320], ['port', 320, 480]]) await night(w * k, h * k).toFile(`${res}drawable-${o}-${d}/splash.png`); } await night(480, 320).toFile(`${res}drawable/splash.png`);
}
console.log(`${target} project ready, version ${version} (${build})`);
