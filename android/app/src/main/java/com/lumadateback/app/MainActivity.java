package com.lumadateback.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;
import com.lumadateback.app.update.AppUpdatePlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Wtyczki lokalne trzeba zarejestrować PRZED super.onCreate().
        registerPlugin(GallerySavePlugin.class);
        registerPlugin(AppUpdatePlugin.class);
        AppSplash.show(this);
        super.onCreate(savedInstanceState);
    }
}
