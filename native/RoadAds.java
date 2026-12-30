package com.jawk.popeyeroad;

import android.view.Gravity;
import android.view.View;
import android.widget.FrameLayout;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAd;
import com.google.android.gms.ads.rewardedinterstitial.RewardedInterstitialAdLoadCallback;
import com.google.android.ump.ConsentInformation;
import com.google.android.ump.ConsentRequestParameters;
import com.google.android.ump.UserMessagingPlatform;

@CapacitorPlugin(name = "RoadAds")
public class RoadAds extends Plugin {
    private static final int BREAK = 0, SHORT = 1, FULL = 2;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Object[] ready = new Object[3];
    private final boolean[] loading = new boolean[3];
    private final long[] loadedAt = new long[3];
    private final int[] retries = new int[3];
    private ConsentInformation consent;
    private boolean started, initialized, busy, closed;

    private boolean menuVisible;
    private AdView banner;
    private FrameLayout content;

    @PluginMethod public void menuBanner(PluginCall call) {
        main.post(() -> {
            menuVisible = call.getBoolean("visible", false);
            updateBanner();
            call.resolve();
        });
    }

    private void clearBanner() {
        if (banner == null) return;
        AdView old = banner;
        banner = null;
        content.removeView(old);
        if (reserved != null) {
            FrameLayout.LayoutParams layout = (FrameLayout.LayoutParams)reserved.getLayoutParams();
            layout.bottomMargin = originalMargin;
            reserved.setLayoutParams(layout);
            reserved = null;
        }
        old.destroy();
    }

    private void updateBanner() {
        if (!menuVisible || closed || !initialized || busy || !consent.canRequestAds()) {
            clearBanner();
            return;
        }
        String unit = getContext().getString(R.string.road_banner);
        if (unit.isEmpty() || banner != null) return;
        content = getActivity().findViewById(android.R.id.content);
        final int width = AdSize.BANNER.getWidthInPixels(getActivity());
        final int height = AdSize.BANNER.getHeightInPixels(getActivity());
        if (content.getWidth() < width) return;
        AdView item = new AdView(getActivity());
        banner = item;
        item.setAdUnitId(unit);
        item.setAdSize(AdSize.BANNER);
        item.setAdListener(new AdListener() {
            @Override public void onAdLoaded() {
                if (banner != item) return;
                if (!consent.canRequestAds()) { clearBanner(); return; }
                if (item.getParent() != null) return;
                // Reserve space on the game root, never overlay controls.
                View game = content.getChildAt(0);
                if (game == null || !(game.getLayoutParams() instanceof FrameLayout.LayoutParams)) {
                    clearBanner();
                    return;
                }
                FrameLayout.LayoutParams layout = (FrameLayout.LayoutParams)game.getLayoutParams();
                originalMargin = layout.bottomMargin;
                layout.bottomMargin += height + Math.round(12 * content.getResources().getDisplayMetrics().density);
                game.setLayoutParams(layout);
                reserved = game;
                content.addView(item,new FrameLayout.LayoutParams(width,height,Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL));
            }
            @Override public void onAdFailedToLoad(LoadAdError error) {
                if (banner == item) clearBanner();
            }
        });
        item.loadAd(new AdRequest.Builder().build());
    }
    private View reserved;
    private int originalMargin;

    @Override protected void handleOnPause() { if (banner != null) banner.pause(); }
    @Override protected void handleOnResume() { if (banner != null) banner.resume(); }

    @PluginMethod public void start(PluginCall call) {
        main.post(() -> {
            consent = UserMessagingPlatform.getConsentInformation(getActivity());
            ConsentRequestParameters params = new ConsentRequestParameters.Builder().build();
            consent.requestConsentInfoUpdate(getActivity(), params, () ->
                UserMessagingPlatform.loadAndShowConsentFormIfRequired(getActivity(), error -> completeConsent(call)),
                error -> completeConsent(call));
        });
    }
    private void completeConsent(PluginCall call) {
        JSObject response = new JSObject();
        response.put("privacy", consent.getPrivacyOptionsRequirementStatus() == ConsentInformation.PrivacyOptionsRequirementStatus.REQUIRED);
        call.resolve(response);
        if (closed || !consent.canRequestAds()) return;
        if (initialized) {
            updateBanner();
            for (int i=0; i<3; i++) preload(i);
        } else if (!started) {
            started = true;
            MobileAds.initialize(getContext(), status -> main.post(() -> {
                initialized = true;
                updateBanner();
                for (int i=0; i<3; i++) preload(i);
            }));
        }
    }
    @PluginMethod public void privacy(PluginCall call) {
        main.post(() -> {
            if (consent == null || busy) { call.reject("unavailable"); return; }
            clearBanner();
            UserMessagingPlatform.showPrivacyOptionsForm(getActivity(), error -> {
                for (int i=0; i<3; i++) ready[i] = null;
                completeConsent(call);
            });
        });
    }
    private void received(int slot, Object ad) {
        loading[slot] = false;
        if (closed || !consent.canRequestAds()) return;
        ready[slot] = ad;
        loadedAt[slot] = SystemClock.elapsedRealtime();
        retries[slot] = 0;
        main.postDelayed(() -> {
            if (ready[slot] != null && SystemClock.elapsedRealtime()-loadedAt[slot] >= 3300000L) { ready[slot] = null; preload(slot); }
        }, 3300000L);
    }
    private void failed(int slot) {
        loading[slot] = false;
        long delay = 15000L << Math.min(4, retries[slot]++);
        main.postDelayed(() -> preload(slot), delay);
    }
    private void preload(int slot) {
        if (closed || !initialized || !consent.canRequestAds() || loading[slot] || ready[slot] != null) return;
        loading[slot] = true;
        AdRequest request = new AdRequest.Builder().build();
        if (slot == BREAK) {
            InterstitialAd.load(getContext(), getContext().getString(R.string.road_interstitial), request, new InterstitialAdLoadCallback() {
                @Override public void onAdLoaded(InterstitialAd ad) { received(BREAK, ad); }
                @Override public void onAdFailedToLoad(LoadAdError error) { failed(BREAK); }
            });
        } else if (slot == SHORT) {
            RewardedInterstitialAd.load(getContext(), getContext().getString(R.string.road_rewardedinterstitial), request, new RewardedInterstitialAdLoadCallback() {
                @Override public void onAdLoaded(RewardedInterstitialAd ad) { received(SHORT, ad); }
                @Override public void onAdFailedToLoad(LoadAdError error) { failed(SHORT); }
            });
        } else {
            RewardedAd.load(getContext(), getContext().getString(R.string.road_rewarded), request, new RewardedAdLoadCallback() {
                @Override public void onAdLoaded(RewardedAd ad) { received(FULL, ad); }
                @Override public void onAdFailedToLoad(LoadAdError error) { failed(FULL); }
            });
        }
    }
    @PluginMethod public void show(PluginCall call) {
        main.post(() -> {
            int slot = call.getInt("slot", -1);
            if (slot < 0 || slot >= ready.length || busy || closed || !initialized || !consent.canRequestAds()) {
                call.reject("unavailable");
                return;
            }
            Object ad = ready[slot];
            ready[slot] = null;
            if (ad == null || SystemClock.elapsedRealtime()-loadedAt[slot] >= 3300000L) {
                preload(slot);
                call.reject("unavailable");
                return;
            }
            busy = true;
            clearBanner();
            class Result extends FullScreenContentCallback {
                boolean earned, done;
                void finish(boolean shown) {
                    if (done) return;
                    done = true;
                    busy = false;
                    updateBanner();
                    JSObject result = new JSObject();
                    result.put("shown", shown);
                    result.put("reward", earned);
                    call.resolve(result);
                    preload(slot);
                }
                @Override public void onAdDismissedFullScreenContent() { finish(true); }
                @Override public void onAdFailedToShowFullScreenContent(AdError error) { finish(false); }
            }
            Result cb = new Result();
            try {
                if (slot == BREAK) {
                    InterstitialAd item = (InterstitialAd) ad;
                    item.setFullScreenContentCallback(cb);
                    item.show(getActivity());
                } else if (slot == SHORT) {
                    RewardedInterstitialAd item = (RewardedInterstitialAd) ad;
                    item.setFullScreenContentCallback(cb);
                    item.show(getActivity(), reward -> cb.earned = true);
                } else {
                    RewardedAd item = (RewardedAd) ad;
                    item.setFullScreenContentCallback(cb);
                    item.show(getActivity(), reward -> cb.earned = true);
                }
            } catch (RuntimeException error) { cb.finish(false); }
        });
    }
    @Override protected void handleOnDestroy() {
        closed = true;
        clearBanner();
        main.removeCallbacksAndMessages(null);
        for (int i=0; i<3; i++) ready[i] = null;
    }
}
