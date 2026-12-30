import { existsSync, readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';

const json = file => JSON.parse(readFileSync(file, 'utf8'));
const { appId } = json('capacitor.config.json');
const { version } = json('package.json');
const [major, minor, patch] = version.split('.').map(Number);
const ids = json('native/ads.json');
if (!/^ca-app-pub-7983529419004158~\d{10}$/.test(ids.app)) throw Error('Invalid AdMob app');
const units = ['interstitial', 'rewardedInterstitial', 'rewarded'].map(k => ids[k]);
if (ids.banner) units.push(ids.banner);
if (new Set(units).size !== units.length || units.some(id => !/^ca-app-pub-7983529419004158\/\d{10}$/.test(id))) {
  throw Error('Missing or invalid production unit');
}
const cap = command => execFileSync(process.execPath, ['node_modules/@capacitor/cli/bin/capacitor', command, 'android'], {stdio:'inherit'});
if (!existsSync('android/app')) cap('add');
cap('sync');

const main = 'android/app/src/main/';
const target = main + 'java/' + appId.replaceAll('.', '/') + '/';
mkdirSync(target, { recursive: true });
for (const file of ['MainActivity.java','RoadAds.java']) copyFileSync('native/' + file, target + file);
copyFileSync('native/proguard-rules.pro','android/app/proguard-rules.pro');
copyFileSync('native/build.gradle','android/app/build.gradle');
let manifest = readFileSync(main+'AndroidManifest.xml','utf8');
if (!manifest.includes('com.google.android.gms.ads.APPLICATION_ID')) {
  manifest = manifest.replace('<activity', `<meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="${ids.app}" />
        <activity android:screenOrientation="portrait" android:hardwareAccelerated="true"`)
    .replace('</manifest>', `<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE"/>
    <uses-permission android:name="com.google.android.gms.permission.AD_ID"/>
    <uses-feature android:name="android.hardware.touchscreen" android:required="false"/>
    <uses-feature android:name="android.hardware.screen.portrait" android:required="false"/>
    <uses-feature android:name="android.hardware.location" android:required="false"/>
    <uses-feature android:glEsVersion="0x00030000" android:required="false"/>
</manifest>`);
}
manifest = manifest.replace(/(APPLICATION_ID" android:value=")[^"]+/, '$1'+ids.app);
writeFileSync(main+'AndroidManifest.xml',manifest);
const xml = '<resources>\n'+Object.entries(ids).map(([key,value]) =>
  '  <string translatable="false" name="road_'+key.toLowerCase()+'">'+value+'</string>'
).join('\n')+'\n</resources>\n';
writeFileSync(main+'res/values/road_ads.xml',xml);
writeFileSync('android/app/version.properties','name='+version+'\ncode='+(major*10000+minor*100+patch)+'\n');
for (const [density,size] of Object.entries({mdpi:48,hdpi:72,xhdpi:96,xxhdpi:144,xxxhdpi:192})) {
  const dir = main+'res/mipmap-'+density+'/';
  mkdirSync(dir,{recursive:true});
  const icon = sharp('assets/icon.png');
  await icon.clone().resize(size,size,{fit:'contain',background:'#00000000'}).png().toFile(dir+'ic_launcher.png');
  copyFileSync(dir+'ic_launcher.png',dir+'ic_launcher_round.png');
  const edge = Math.round(size*2.25);
  const pad = Math.round(edge*0.19);
  await icon.clone().resize(edge-pad*2,edge-pad*2,{fit:'contain',background:'#00000000'})
    .extend({top:pad,bottom:pad,left:pad,right:pad,background:'#00000000'}).png().toFile(dir+'ic_launcher_foreground.png');
}
for (const name of ['ic_launcher','ic_launcher_round']) {
  writeFileSync(main+'res/mipmap-anydpi-v26/'+name+'.xml',`<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/road_sky"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
  </adaptive-icon>`);
}
writeFileSync(main+'res/values/road_colors.xml','<resources><color name="road_sky">#23A9DC</color></resources>');
// Suppress the stock Capacitor artwork while the WebView starts.
const styles = main+'res/values/styles.xml';
writeFileSync(styles,readFileSync(styles,'utf8').replaceAll('@drawable/splash','@color/road_sky'));
