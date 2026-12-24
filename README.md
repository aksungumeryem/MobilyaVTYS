# Mobilya Sipariş ve Üretim Yönetim Sistemi (VTYS II Projesi)

Özel ölçü kapı, pencere, gardırop ve mutfak dolabı üretimi yapan mobilya atölyeleri için geliştirilmiş **3NF ilişkisel SQL Server veritabanı**, **ASP.NET Core Web API** ve **3B Sanal Showroom** destekli sipariş/üretim yönetim uygulamasıdır.

- **Hazırlayanlar:** Meryem Aksüngü · Efkar Özlük
- **Ders:** Veri Tabanı Yönetim Sistemleri II
- **Teknolojiler:** Microsoft SQL Server (T-SQL), C# (.NET 9), ASP.NET Core Web API, HTML5 / CSS3 / JavaScript (3B Canvas Showroom)
- **Canlı Web Önizleme (GitHub Pages):** [https://aksungumeryem.github.io/MobilyaVTYS/](https://aksungumeryem.github.io/MobilyaVTYS/) *(Tarayıcı üzerinden kurulumsuz çalışır; tam SQL Server sürümü için aşağıdaki adımları izleyin.)*

---

## Özellikler

- **Genel Yönetim Paneli:** Anlık müşteri, aktif sipariş, ürün modeli, stok toplamı, toplam ciro kartları, kategori bazlı aylık satış grafiği ve kritik stok uyarıları.
- **Müşteri ve Sipariş Yönetimi:** Bireysel/kurumsal müşteri CRUD işlemleri, sipariş fişi oluşturma, stok kontrollü sipariş onayı (`COMMIT`/`ROLLBACK` Transaction) ve sıralı üretim aşaması takibi (*Onay Bekliyor → Üretimde → Hazır → Teslim Edildi*).
- **Özel Ölçü & Etkileşimli 3B Showroom:** Seçilen kategoriye (Kapı, Dolap, Mutfak Dolabı, Pencere) ve girilen `En × Boy × Derinlik` ölçülerine göre 360° döndürülebilir 3B model önizlemesi ve veritabanı Stored Procedure'ü ile anlık birim fiyat teklifi.
- **Ürünler, Reçeteler ve Depo Stok Takibi:** Ürün bazlı hammadde reçeteleri, kritik stok eşiği bildirimleri ve fiyat değişimlerinde otomatik tetiklenen fiyat geçmişi günlüğü.
- **Yerinde Keşif Randevuları:** Aynı tarih ve saate çift aktif randevu açılmasını engelleyen veritabanı kısıtı ile randevu planlama.
- **Raporlar & Analiz:** Kategori bazlı ciro dağılımı, aktif siparişler için eksik hammadde analizi ve müşteri sadakat raporu.
- **Rol Bazlı Kullanım:** Sol menüden *Yönetici*, *Üretim Personeli (Usta)* ve *Müşteri* rolleri arasında geçiş yapılabilir.

---

## Kurulum ve Çalıştırma

### 1. Veritabanını SSMS (SQL Server Management Studio) ile Kurma
1. **SQL Server Management Studio (SSMS)** uygulamasını açın ve yerel SQL Server örneğinize bağlanın (ör. `.\SQLEXPRESS` veya `localhost`).
2. `MobilyaVTYS/Database/MobilyaVTYS_Setup.sql` dosyasını SSMS içinde açın (**File → Open → File...**).
3. **Execute (`F5`)** butonuna basın. Script otomatik olarak:
   - `MobilyaVTYS` veritabanını ve **9 adet 3NF tabloyu** (`MUSTERILER`, `KATEGORILER`, `URUNLER`, `MALZEMELER`, `MODEL_MALZEMELERI`, `SIPARISLER`, `SIPARIS_DETAY`, `KESIF_RANDEVULARI`, `FIYAT_GECMISI`),
   - **3 View**, **2 Trigger**, **3 Stored Procedure** ve indeks/kısıtları,
   - Hazır örnek (seed) verilerini oluşturur.
4. İsteğe bağlı olarak `MobilyaVTYS/Database/Rapor_ve_Test_Sorgulari.sql` dosyasını da SSMS'te açıp `View`, `GROUP BY`, `HAVING`, `Alt Sorgu`, `Trigger` ve `Transaction` testlerini doğrudan çalıştırabilirsiniz.

### 2. Visual Studio 2022 ile Uygulamayı Çalıştırma
1. `MobilyaVTYS.sln` dosyasını **Visual Studio 2022** ile açın.
2. SQL Server örneğiniz `.\SQLEXPRESS` dışında bir isimdeyse `MobilyaVTYS/appsettings.json` içindeki `DefaultConnection` satırında `Server=` değerini kendi sunucu adınıza göre güncelleyin:
   ```json
   "DefaultConnection": "Server=.\\SQLEXPRESS;Database=MobilyaVTYS;Trusted_Connection=True;TrustServerCertificate=True;"
   ```
3. Üst menüden **`http`** profilini seçip **Başlat (`F5`)** tuşuna basın. Tarayıcı otomatik olarak `http://localhost:5180` adresini açacaktır.

---

## Veritabanı Mimarisi Özeti

- **Tablolar (3NF):** `MUSTERILER`, `KATEGORILER`, `URUNLER`, `MALZEMELER`, `MODEL_MALZEMELERI`, `SIPARISLER`, `SIPARIS_DETAY`, `KESIF_RANDEVULARI`, `FIYAT_GECMISI`
- **View Yapıları:** `vw_SiparisOzetRapor`, `vw_KritikStokMalzemeler`, `vw_KategoriCiroAnalizi`
- **Stored Procedure'ler:** `sp_OzelOlcuBirimFiyatHesapla`, `sp_SiparisOnaylaVeStokDus`, `sp_SiparisDurumGuncelle`
- **Trigger'lar:** `trg_MalzemeFiyatGecmisi`, `trg_SiparisDetayToplamGuncelle`
- **11. Hafta NoSQL Değerlendirmesi:** `MobilyaVTYS/Database/NoSQL_Karsilastirma.md` ve `MobilyaVTYS/Database/NoSQL_Ornek_Dokuman.json`
