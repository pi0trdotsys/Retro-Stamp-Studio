package com.lumadateback.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;

/**
 * Zapisuje gotowy PNG (leżący w cache aplikacji) do galerii urządzenia przez
 * MediaStore — bez żadnych uprawnień i bez Share Sheet, który na części
 * telefonów (MIUI/HyperOS) bywa odrzucany przez system.
 *
 * Scoped storage (MediaStore + RELATIVE_PATH) działa od Androida 10 (API 29).
 * Na starszych wersjach odrzucamy wywołanie kodem "UNSUPPORTED", a JS wraca
 * wtedy do Share Sheet.
 */
@CapacitorPlugin(name = "GallerySave")
public class GallerySavePlugin extends Plugin {

    private static final String DEFAULT_ALBUM = "LUMA dateback";

    @PluginMethod
    public void savePng(PluginCall call) {
        String path = call.getString("path");
        String fileName = call.getString("fileName", "stamped.png");
        String album = call.getString("album", DEFAULT_ALBUM);

        if (path == null || path.isEmpty()) {
            call.reject("path is required");
            return;
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            call.reject("Saving to the gallery needs Android 10+", "UNSUPPORTED");
            return;
        }

        File source;
        try {
            source = resolveCacheFile(path);
        } catch (IOException | SecurityException e) {
            call.reject(e.getMessage(), "BAD_PATH");
            return;
        }

        ContentResolver resolver = getContext().getContentResolver();
        ContentValues values = new ContentValues();
        values.put(MediaStore.Images.Media.DISPLAY_NAME, sanitize(fileName));
        values.put(MediaStore.Images.Media.MIME_TYPE, "image/png");
        values.put(
            MediaStore.Images.Media.RELATIVE_PATH,
            Environment.DIRECTORY_PICTURES + "/" + sanitize(album)
        );
        // Plik jest niewidoczny dla innych aplikacji, dopóki go w całości nie zapiszemy.
        values.put(MediaStore.Images.Media.IS_PENDING, 1);

        Uri target = resolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
        if (target == null) {
            call.reject("MediaStore refused to create the file", "INSERT_FAILED");
            return;
        }

        try (InputStream in = new FileInputStream(source);
             OutputStream out = resolver.openOutputStream(target)) {
            if (out == null) throw new IOException("Could not open the gallery file for writing");
            byte[] buffer = new byte[64 * 1024];
            int read;
            while ((read = in.read(buffer)) != -1) {
                out.write(buffer, 0, read);
            }
        } catch (IOException e) {
            // Nie zostawiamy w galerii połówek pliku.
            resolver.delete(target, null, null);
            call.reject("Failed to write the image: " + e.getMessage(), "WRITE_FAILED");
            return;
        }

        ContentValues done = new ContentValues();
        done.put(MediaStore.Images.Media.IS_PENDING, 0);
        resolver.update(target, done, null, null);

        JSObject result = new JSObject();
        result.put("uri", target.toString());
        result.put("album", sanitize(album));
        call.resolve(result);
    }

    /**
     * Przyjmuje `file://…` albo ścieżkę bezwzględną, ale tylko z cache aplikacji —
     * wtyczka nie ma służyć do kopiowania dowolnych plików do galerii.
     */
    private File resolveCacheFile(String path) throws IOException {
        String raw = path.startsWith("file://") ? Uri.parse(path).getPath() : path;
        if (raw == null) throw new IOException("Invalid path");
        File file = new File(raw).getCanonicalFile();
        File cacheDir = getContext().getCacheDir().getCanonicalFile();
        if (!file.getPath().startsWith(cacheDir.getPath() + File.separator)) {
            throw new SecurityException("Only files from the app cache can be saved");
        }
        if (!file.isFile()) throw new IOException("File does not exist");
        return file;
    }

    private static String sanitize(String name) {
        return name.replaceAll("[\\\\/:*?\"<>|]", "_");
    }
}
