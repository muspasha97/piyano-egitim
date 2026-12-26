# Piyano

Sıfırdan piyano ve nota okuma dersleri. Tablet kabloyla dijital piyanoya bağlanır, program çaldığın notayı dinler.

11 ünite, 97 ders: klavyeyi tanımaktan iki elle nota sayfası çalmaya kadar. Kendi hızında ve metronomla çalışma, nota kartları, ilk kez görülen parça üreteci, ayrı hesaplar.

## Kullanım

- Chrome ya da Edge gerekir (Web MIDI). Android tablette Chrome ile aç, menüden "Ana ekrana ekle".
- Piyano USB MIDI ile bağlanır. Yamaha PSR-E373 düşünülerek yazıldı; 61 tuş yeter.
- Hesaplar ve ilerleme yalnızca o cihazda saklanır. Ayarlardan yedek alınıp başka cihaza taşınabilir.

## Geliştirme

Derleme adımı yok.

    npm start            # http://localhost:4173
    npm test
    npm run dosyalar     # dosya ekleyip çıkarınca çevrimdışı listeyi yeniler

Dersler `icerik/uniteler/` içinde. Nota yazımı `js/muzik.js` başında açıklı. Testler, öğretilmemiş bir işaretin derste kullanılmasına izin vermez.

Parçalar telif süresi dolmuş ya da anonim ezgilerdir. `kutuphane/`: VexFlow (MIT), Bravura ve Familjen Grotesk (SIL OFL).
