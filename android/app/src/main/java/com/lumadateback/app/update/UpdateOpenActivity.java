package com.lumadateback.app.update;

import android.app.Activity;
import android.content.Intent;
import android.os.Bundle;

/**
 * Where the notification leads. It has no screen of its own: it notes what the user pressed and opens the app the same
 * way its icon does, so the app needs no code for this, however its main screen handles being opened again.
 */
public final class UpdateOpenActivity extends Activity {
    static final String INSTALL = "install";

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        UpdateNotice.clear(this);
        AppUpdater.openFromNotice(this, getIntent().getBooleanExtra(INSTALL, false));
        Intent app = getPackageManager().getLaunchIntentForPackage(getPackageName());
        if (app != null) startActivity(app);
        finish();
    }
}
