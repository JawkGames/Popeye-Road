# Popeye Road

Jawk · Dikey Android arcade · com.jawk.popeyeroad

Popeye sahil yolundan limana doğru ilerler. İleri atlamak için ekrana dokun, yön değiştirmek için kaydır. Ekrandaki oklar her cihazda kullanılabilir. Tarayıcıda ok tuşları, WASD ve boşluk hareketi, P duraklatmayı, O tam ekranı yönetir. Android geri tuşu açık paneli kapatır veya turu duraklatır.

## Oyun

- 24 metrelik etaplar, beş liman paleti ve 15 şerit dizilimi var. İlk etapta yaya geçitleri, taksiler, kamyonlar ve kütükler bulunur. İleride trenler ve motorlu kuryeler devreye girer. Hız kademeli artar.
- İlk kez geçilen her metre 10 puan ve 1 altın getirir. 0,93 saniye içinde ilerledikçe çarpan 5'e çıkar. En yüksek çarpanda metre başına 2 altın kazanılır. Her yeni liman 100 puan ve 30 altın getirir.
- Bir altın toplamak 10 puan ve 4 altın, bir ıspanak 25 puan, 8 altın ve tek kullanımlık kalkan verir. Kalkan suya düştüğünde de kısa bir kurtulma süresi tanır.
- En yüksek puan, en uzun mesafe, altın, seçili eşyalar, reklam ilerlemesi, dil, ses ve görevler cihazda saklanır. Günlük sayaçlar yerel takvim günü değişince yenilenir.
- Gardıropta altı kostüm, varsayılan dahil sekiz renk seçimi, dört zıplama ve beş iz seçimi bulunur. Bir kostüm, bir zıplama ve bir iz ayrı ayrı üçer ödüllü reklamla açılır.

## Teknik yapı

Phaser 4.0.0 sahne ve zaman döngüsünü, Three.js r170 ise üç boyutlu çizimi yönetir. Oyun kuralları src/run.js içinde saniyede 90 sabit adımda işlenir. src/harbor.js şeritleri ve araçları, src/sailor.js eklemli gövdeyi, şapkaları ve kafa bağlantısını, src/view.js kamerayı ve parçacıkları yönetir. Model geometrileri önbellekte paylaşılır. Ana menü, oyun ve gardırop aynı karakteri kullanır.

Kaynak dosyaları ve tüm çalışma zamanı bağımlılıkları depodadır. Web denemesi için depoyu bir yerel HTTP sunucusundan aç. Node 22 ve JDK 21 ile `npm install`, `npm run check` ve `npm run android` komutları mobil projeyi hazırlar. Oluşturulan android klasörü geçicidir. Kalıcı Android düzenlemeleri native ve tools/android.mjs içindedir. Sürüm package.json içinde tutulur.

GitHub Actions ana dalın oyun kodu değiştiğinde yalnızca cihaz APK’sını derler. Telefona kurulum için Android işinin Popeye-Road-apk arşivindeki app-debug.apk kullanılır. İmzalı AAB ve APK, geliştiricinin onayından sonra elle seçilen release işindedir. Kuruluş kasasında UPLOAD_KEYSTORE_BASE64 ve UPLOAD_KEY_PASSWORD kullanılır. Anahtar takma adı upload. R8 ve kaynak küçültme release için açıktır.

## AdMob

Üretim kimlikleri native/ads.json içindedir. Android tarafı UMP izin akışından sonra tam ekran reklamlarını hazırlar. Ana menü banner’ı beşinci tur sonrasında, yalnızca native/ads.json içindeki banner alanı gerçek bir Android birim kimliği içeriyorsa açılır.

AdMob teklif eşlemesi için Unity Game ID 800571815. Banner BP_Banner_Android, geçiş BP_Interstitial_Android, ödüllü BP_Rewarded_Android. Ödüllü geçiş yalnızca kendi AdMob birimiyle çalışır. Tarayıcı ödül vermez. Reklam ekranından dönerken ödül yalnızca SDK kazanım olayına bağlıdır.

- Normal geçiş için ilk iki oyun serbesttir. Son geçişten veya açılıştan itibaren en az 115 saniye, son isteğe bağlı reklamdan itibaren en az 65 saniye geçmelidir.
- Ödüllü geçiş etap başına döndürür veya 15 saniye mıknatıs verir. Teklif ekranında vazgeçilebilir.
- Ödüllü reklam bulunulan kareden devam, bu etabın kalanında mıknatıs, tur kazancını veya günlük ödülü ikiye katlama ve özel eşya ilerlemesi sağlar. Devam sonrası aynı kazanç ikinci kez katlanamaz.
- Yayıncı kaydı https://cemrebaou.github.io/app-ads.txt adresi için pub-7983529419004158 olarak kontrol edildi. Gizlilik politikası https://cemrebaou.github.io/privacy.html adresindedir.
- Google Play hedef yaş grupları 13–15, 16–17 ve 18+. Reklamlar ve reklam kimliği kullanımı işaretlenir. [16 dilde mağaza metinleri](Popeye-Road-Store.md)

## Görseller ve lisanslar

Popeye kafa ve pipo modeli Jawk oyun arşivindeki popeye-kafa.glb dosyasıdır. Gövde, giysiler, hareketler, araçlar ve çevre bu oyun için kodla üretildi. Kapak ve şeffaf karakter ikonu Popeye Road için ChatGPT ile üretildi. Lilita One yazı tipinin OFL 1.1 metni ve Three.js ile Phaser MIT lisansları vendor/LICENSES.txt dosyasındadır.

## Ses kaynakları

Jawk’ın Popeye Mania proje arşivindeki iki özgün OGG kaydı bu oyunda da kullanılır. gull.ogg ana menüde ve çift numaralı limanlarda, coral.ogg tek numaralı limanlarda çalar. İki kayıt da Jawk projesine ait özgün beste ve kayıttır. Projedeki enstrüman kaynağı GeneralUser GS’dir. Müzik kayıtlarına CC0 atfedilmez.

Efektler Jawk arşivindeki OGG klipleridir. Aşağıda anılan kaynak seslerin tamamı [Wyzowl SFX Kit](https://github.com/wyzowl/sfx-kit) CC0 1.0 kapsamındadır. splash ve check içindeki ek ses katmanları Jawk projesine aittir. Klipler assets/sounds.bin içinde ad ve bayt konumuna göre tutulur.

| Klip | Kaynak dosya veya katman |
| --- | --- |
| jump | swipe-fast-soft, pop-small-out |
| land | impact-light-soft |
| pop | pop-large-bubble, appear-poof |
| stomp | move-bounce, impact-light-firm |
| heal | notification-success-warm |
| gold | digital-power-up, shimmer-medium-sparkle |
| full | tone-ding-mid, shimmer-short-bright |
| spring | move-spring |
| check | notification-success-chime ve Jawk gürültü katmanı |
| splash | props-splash ve Jawk su katmanı |
| warn | notification-alert-soft |
| click | click-button-medium |
| buy | money-register, notification-success-sparkle |
| deny | digital-denied |
| open | pop-small-in |
| blub | pop-medium-bubble |
| dizzy | move-spin |
| lit | shimmer-short-soft |
| swish | whoosh-medium-medium |
