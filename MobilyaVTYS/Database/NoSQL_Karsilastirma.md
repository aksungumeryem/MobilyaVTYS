# 11. Hafta: İlişkisel (SQL Server) vs. NoSQL Karşılaştırma Raporu

## 1. Projedeki Dağılım (Hibrit Yaklaşım)
- **İlişkisel Veritabanı (Microsoft SQL Server - 3NF):**  
  Müşteri kayıtları, siparişler, ürün reçeteleri (`MODEL_MALZEMELERI`), malzeme stok düşümü (`COMMIT/ROLLBACK` Transaction), fiyat geçmişi (`FIYAT_GECMISI` Trigger) ve finansal ciro raporları kesin veri bütünlüğü (ACID) gerektirdiği için SQL Server'da tutulmaktadır.
- **NoSQL (Belge Tabanlı JSON - Örn. MongoDB / SQL Server JSON sütunu):**  
  Her müşteriye göre değişebilen serbest biçimli özel tasarım notları, 3B sahne kamera/doku parametreleri ve ölçü revizyon geçmişi sabit sütunlara sığmadığı için JSON dokümanı olarak saklanmaya uygundur.

## 2. Karşılaştırma Tablosu

| Kriter | İlişkisel VTYS (SQL Server) | NoSQL (Belge Tabanlı / JSON) |
| :--- | :--- | :--- |
| **Şema Yapısı** | Sabit ve katı (3NF tablolar, PK/FK) | Esnek şema (her kayıtta farklı alanlar olabilir) |
| **Veri Bütünlüğü** | Güçlü ACID Transaction (`COMMIT`/`ROLLBACK`) | Genellikle nihai tutarlılık (Eventual Consistency) |
| **İlişkili Sorgular** | `JOIN`, `GROUP BY`, `HAVING` ile karmaşık raporlar | İç içe gömülü (embedded) doküman okuma |
| **Bu Projedeki Yeri** | Sipariş, Stok, Cari, Keşif Randevusu, Ciro Raporları | 3B sahne konfigürasyonu, revizyon logu, serbest tasarım notları |
