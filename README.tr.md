# Study Planner

[English guide](README.md)

Study Planner, derslerini düzenlemek ve çalışma görevlerini takip etmek için kullanabileceğin Türkçe bir web uygulamasıdır. HTML, CSS ve JavaScript ile çalışır. Kurulum ve internet bağlantısı gerekmez.

## Nasıl açılır?

1. `study-planner` klasörünü aç ve `index.html` dosyasına çift tıkla.
2. **Dersler** bölümünde ders adını yaz ve **Ders ekle** düğmesine bas.
3. **Görevler** bölümünde dersi seç ve görev adını yaz. İstersen **Son tarih** ve **Öncelik** alanlarını doldur. Sonra **Görev ekle** düğmesine bas.

## Planını nasıl yönetirsin?

- Bir dersin veya görevin yanındaki **Düzenle** düğmesine bas. Değişiklikleri uygulamak için **Kaydet**, düzenlemeden çıkmak için **Vazgeç** düğmesini kullan.
- Bir görevin dersini, adını, son tarihini ve önceliğini değiştirebilirsin. Öncelik için düşük, orta ve yüksek seçenekleri vardır.
- Dersin adını değiştirdiğinde görevler o derse bağlı kalır. Görevi veya dersi kaldırmak için **Sil** düğmesine bas. Dersin görevleri varsa uygulama kaç görevin silineceğini gösterir ve onayını ister.
- Görevin yanındaki kutuyu işaretleyerek görevi tamamla. Gerekirse işareti kaldırabilirsin. Üstteki halka ve yüzde, tüm derslerde tamamlanan görevlerin oranını gösterir. Oran değiştiğinde ikisi de yaklaşık bir saniyede güncellenir. Tarayıcı, cihazının erişilebilirlik ayarları gibi bir kaynaktan hareketi azaltma tercihini algılarsa değerler doğrudan güncellenir.

## Kayıtlar nerede saklanır?

Yerel depolama kullanılabiliyorsa plan tarayıcıda saklanır. `index.html` dosyasını çift tıklayarak açtığında kayıtların saklanması kullandığın tarayıcıya ve ayarlarına bağlıdır. Kayıtlı planı açmak için aynı `index.html` dosyasını aynı tarayıcı ve profilde aç. Tarayıcıdaki site verilerini temizlersen plan silinebilir.

Önceki sürümde kayıtlı görevlerin bilgileri ve tamamlanma durumları korunur. Bu görevlere son tarih veya öncelik eklemek için **Düzenle** düğmesini kullan.

## Dosyalar ne işe yarar?

- `index.html` sayfayı, formları ve listeleri oluşturur.
- `styles.css` görünümü belirler ve yerleşimi dar ekranlara uyarlar.
- `script.js` düzenleme ve kayıt işlemlerini yapar, ilerlemeyi günceller.
