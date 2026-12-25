package com.aoyt.harborvr;

import android.app.AlertDialog;
import android.content.pm.ActivityInfo;
import android.net.Uri;
import android.os.Bundle;
import android.util.Log;

import com.meta.horizon.platform.ovr.Core;
import com.meta.horizon.platform.ovr.Error;
import com.meta.horizon.platform.ovr.enums.PlatformInitializeResult;
import com.meta.horizon.platform.ovr.requests.Entitlements;
import com.meta.horizon.platform.ovr.requests.Users;

/**
 * Окно запуска. Сначала спрашивает магазин Meta, куплена ли игра, и берёт одноразовое
 * подтверждение личности. Сервер проверяет его ещё раз и только тогда отдаёт игру.
 */
public class LauncherActivity extends com.meta.androidbrowserhelper.trusted.LauncherActivity {
    private static final String TAG = "HarborVR";
    private String user = "", proof = "";
    private boolean done = false;

    @Override
    protected boolean shouldLaunchImmediately() {
        return false;
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);
        String app = getString(R.string.questAppId);
        if (app.isEmpty()) { // пробная сборка без магазина
            open();
            return;
        }
        try {
            Core.asyncInitialize(app, getApplicationContext())
                .onSuccess(r -> {
                    if (r.getResult() == PlatformInitializeResult.NotEntitled) deny(); else entitled();
                })
                .onError(this::fail);
        } catch (RuntimeException e) {
            Log.e(TAG, "init", e);
            deny();
        }
    }

    @SuppressWarnings("unchecked")
    private void entitled() {
        Entitlements.getIsViewerEntitled()
            .onSuccess(x -> who())
            .onError(e -> fail((Error) e));
    }

    private void who() {
        Users.getLoggedInUser()
            .onSuccess(u -> {
                user = Long.toString(u.getID());
                Users.getUserProof()
                    .onSuccess(p -> { proof = p.getValue(); open(); })
                    .onError(this::fail);
            })
            .onError(this::fail);
    }

    private void fail(Error e) {
        Log.e(TAG, e == null ? "error" : e.getMessage());
        deny();
    }

    private synchronized void open() {
        if (done) return;
        done = true;
        runOnUiThread(this::launchTwa);
    }

    private synchronized void deny() {
        if (done) return;
        done = true;
        runOnUiThread(() -> new AlertDialog.Builder(this)
            .setTitle(R.string.appName)
            .setMessage("Couldn't confirm your purchase. Check that you're signed in with the account that bought Rusty Harbor VR and that Wi-Fi is on, then start the game again.")
            .setCancelable(false)
            .setPositiveButton("OK", (d, w) -> finish())
            .show());
    }

    @Override
    protected Uri getLaunchingUrl() {
        Uri uri = super.getLaunchingUrl();
        if (proof.isEmpty()) return uri;
        return uri.buildUpon().appendQueryParameter("u", user).appendQueryParameter("n", proof).build();
    }
}
