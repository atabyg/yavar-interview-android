#!/usr/bin/env bash
# Final Android patch (runs after patch-v13.sh; idempotent). Version numbers stay owned by patch-v13.sh.
#  1) camera permission (rear/front camera for the face scan; frames never leave the phone)
#  2) YavarFiles plugin: saves PDFs / backups straight into the phone's  Download/Yavar  folder (visible in the Files app)
#  3) STABLE signing key: new APKs install OVER the previous one (before, every CI build had a new random debug key,
#     which forced "uninstall first" and made install / uninstall error-prone). Real secrets, when present, take priority.
set -euo pipefail
MANIFEST=android/app/src/main/AndroidManifest.xml
GRADLE=android/app/build.gradle
MAIN=$(find android/app/src/main/java -name MainActivity.java | head -n1)
test -n "$MAIN" || { echo "::error::MainActivity.java not found"; exit 1; }
PKG=$(grep -m1 '^package ' "$MAIN" | sed 's/package \(.*\);/\1/')
DIR=$(dirname "$MAIN")

# 1) camera permission
grep -q 'android.permission.CAMERA' "$MANIFEST" || sed -i '/<manifest /a\    <uses-permission android:name="android.permission.CAMERA" />' "$MANIFEST"
grep -q 'android.hardware.camera"' "$MANIFEST" || sed -i '/<manifest /a\    <uses-feature android:name="android.hardware.camera" android:required="false" />' "$MANIFEST"
grep -q 'android.hardware.camera.front' "$MANIFEST" || sed -i '/<manifest /a\    <uses-feature android:name="android.hardware.camera.front" android:required="false" />' "$MANIFEST"
grep -q 'android.permission.CAMERA' "$MANIFEST" || { echo "::error::CAMERA permission missing"; exit 1; }

# 2) YavarFiles plugin (Download/Yavar via MediaStore on Android 10+, app-specific folder fallback on very old phones)
cat > "$DIR/YavarFilesPlugin.java" <<'JAVA'
package __PKG__;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "YavarFiles")
public class YavarFilesPlugin extends Plugin {
    private final ExecutorService worker = Executors.newSingleThreadExecutor();

    @PluginMethod
    public void saveFile(final PluginCall call) {
        final String name = clean(call.getString("name", "file"));
        final String folder = clean(call.getString("folder", ""));
        final String mime = call.getString("mimeType", "application/octet-stream");
        final String b64 = call.getString("base64");
        if (b64 == null || b64.isEmpty()) { call.reject("محتوای فایل خالی است."); return; }
        worker.execute(() -> {
            try {
                final byte[] data = Base64.decode(b64, Base64.DEFAULT);
                final String rel = "Yavar" + (folder.isEmpty() ? "" : "/" + folder);
                String shown;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentResolver cr = getContext().getContentResolver();
                    Uri collection = MediaStore.Downloads.EXTERNAL_CONTENT_URI;
                    String relPath = Environment.DIRECTORY_DOWNLOADS + "/" + rel + "/";
                    try { cr.delete(collection, MediaStore.MediaColumns.DISPLAY_NAME + "=? AND " + MediaStore.MediaColumns.RELATIVE_PATH + "=?", new String[] { name, relPath }); } catch (Exception ignored) { }
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                    values.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    values.put(MediaStore.MediaColumns.RELATIVE_PATH, relPath);
                    values.put(MediaStore.MediaColumns.IS_PENDING, 1);
                    Uri uri = cr.insert(collection, values);
                    if (uri == null) throw new IOException("ساخت فایل در پوشهٔ Download ممکن نشد.");
                    try (OutputStream os = cr.openOutputStream(uri)) {
                        if (os == null) throw new IOException("نوشتن فایل ممکن نشد.");
                        os.write(data);
                    }
                    ContentValues done = new ContentValues();
                    done.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    cr.update(uri, done, null, null);
                    shown = relPath + name;
                } else {
                    File out = null;
                    try {
                        File dir = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), rel);
                        if (dir.exists() || dir.mkdirs()) {
                            File f = new File(dir, name);
                            try (FileOutputStream fos = new FileOutputStream(f)) { fos.write(data); }
                            out = f;
                        }
                    } catch (Exception ignored) { out = null; }
                    if (out == null) {
                        File dir = new File(getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS), rel);
                        dir.mkdirs();
                        File f = new File(dir, name);
                        try (FileOutputStream fos = new FileOutputStream(f)) { fos.write(data); }
                        out = f;
                    }
                    shown = out.getAbsolutePath();
                }
                final JSObject ret = new JSObject();
                ret.put("path", shown);
                getActivity().runOnUiThread(() -> call.resolve(ret));
            } catch (Exception error) {
                final String msg = String.valueOf(error.getMessage());
                getActivity().runOnUiThread(() -> call.reject("ذخیره در گوشی ناموفق بود: " + msg, error));
            }
        });
    }

    private static String clean(String s) {
        if (s == null) return "";
        return s.replaceAll("[\\\\:*?\"<>|]", "-").replaceAll("\\.\\.+", ".").trim();
    }

    @Override
    protected void handleOnDestroy() {
        worker.shutdown();
        super.handleOnDestroy();
    }
}
JAVA
sed -i "s/__PKG__/$PKG/" "$DIR/YavarFilesPlugin.java"
grep -q 'registerPlugin(YavarFilesPlugin.class);' "$MAIN" || sed -i 's#registerPlugin(SharedInboxPlugin.class);#registerPlugin(SharedInboxPlugin.class);\n        registerPlugin(YavarFilesPlugin.class);#' "$MAIN"
grep -q 'registerPlugin(YavarFilesPlugin.class);' "$MAIN" || { echo "::error::YavarFiles plugin registration missing"; exit 1; }

# 3) stable signing fallback (only when the repository secrets are NOT used)
if grep -q 'signingConfigs.yavar' "$GRADLE"; then
  echo "Signing: repository secrets in use."
else
  test -s signing/yavar-stable.p12.b64 || { echo "::error::signing/yavar-stable.p12.b64 missing"; exit 1; }
  base64 -d signing/yavar-stable.p12.b64 > android/app/yavar-stable.p12
  test -s android/app/yavar-stable.p12
  python3 - "$GRADLE" <<'PY'
import re, sys
p = sys.argv[1]
t = open(p, encoding="utf-8").read()
if 'signingConfigs.yavar' not in t:
    sign = '''    signingConfigs {
        yavar {
            storeFile file("yavar-stable.p12")
            storeType "pkcs12"
            storePassword "yavar-stable-v1"
            keyAlias "yavar"
            keyPassword "yavar-stable-v1"
        }
    }
'''
    t = re.sub(r'(?m)^android\s*\{', lambda m: m.group(0) + '\n' + sign, t, count=1)
    if re.search(r'(?m)^\s*debug\s*\{', t) is None:
        t = re.sub(r'(?m)^(\s*)buildTypes\s*\{', lambda m: m.group(0) + '\n' + m.group(1) + '    debug { signingConfig signingConfigs.yavar }', t, count=1)
open(p, 'w', encoding="utf-8").write(t)
PY
  grep -q 'signingConfigs.yavar' "$GRADLE" || { echo "::error::stable signing config not applied"; exit 1; }
  echo "Signing: stable repository key applied (new builds install over old ones)."
fi
echo "Final Android patch complete (camera permission, YavarFiles plugin, stable signing)."
