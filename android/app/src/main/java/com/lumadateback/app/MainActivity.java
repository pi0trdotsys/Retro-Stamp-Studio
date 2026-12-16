package com.lumadateback.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Wtyczki lokalne trzeba zarejestrować PRZED super.onCreate().
        registerPlugin(GallerySavePlugin.class);
        super.onCreate(savedInstanceState);
    }
}
