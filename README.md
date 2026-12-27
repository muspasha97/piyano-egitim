# Piyano

Sıfırdan piyano ve nota okuma dersleri. Tablet kabloyla dijital piyanoya bağlanır, program çaldığın notayı dinler.

11 ünite, 97 ders: klavyeyi tanımaktan iki elle nota sayfası çalmaya kadar. Kendi hızında ve metronomla çalışma, nota kartları, ilk kez görülen parça üreteci, ayrı hesaplar.

Etiketli şarkı kütüphanesi: listeler, beğeniler, karışık çalma, nota kâğıdı ya da akan notalar, bölüm döngüsü, kişiye göre görünüm.

## Kullanım

- Chrome ya da Edge gerekir (Web MIDI). Android tablette Chrome ile aç, menüden "Ana ekrana ekle".
- Piyano USB MIDI ile bağlanır. Yamaha PSR-E373 düşünülerek yazıldı; 61 tuş yeter.
- Hesaplar ve ilerleme yalnızca o cihazda saklanır. Ayarlardan yedek alınıp başka cihaza taşınabilir.

## Şarkı eklemek

- **Şarkı ekle** sayfasından MusicXML (`.mxl`, `.musicxml`, `.xml`) ya da MIDI (`.mid`) dosyası seçilir. En temiz sonuç MusicXML'den çıkar.
- Eklenen şarkılar cihazda kalır, bu depoya gelmez. Tek tek linkle gönderilebilir.
- **Ortak kitaplık** açılırsa şarkılar kişinin kendi özel (private) GitHub deposunda durur ve davet edilen cihazlarla eşitlenir. Yalnızca o depoya Contents okuma/yazma izni olan bir anahtar gerekir; anahtar cihazda saklanır.

## Geliştirme

Derleme adımı yok.

    npm start            # http://localhost:4173
    npm test
    npm run dosyalar     # dosya ekleyip çıkarınca çevrimdışı listeyi yeniler

Dersler `icerik/uniteler/`, hazır şarkılar `icerik/sarkilar.json` içinde. Nota yazımı `js/muzik.js` başında açıklı. Testler, öğretilmemiş bir işaretin derste kullanılmasına izin vermez.

Parçalar telif süresi dolmuş ya da anonim ezgilerdir. `kutuphane/`: VexFlow (MIT), Bravura ve Familjen Grotesk (SIL OFL).
