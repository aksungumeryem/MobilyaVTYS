-- ============================================================================
-- Mobilya Siparis ve Uretim Yonetim Sistemi - SSMS Rapor ve Test Sorgulari
-- Not: Oncelikle MobilyaVTYS_Setup.sql dosyasini SSMS'te calistirin.
-- ============================================================================

USE MobilyaVTYS;
GO

-- 1. VIEW SORGULARI
SELECT * FROM dbo.vw_SiparisOzetRapor ORDER BY siparis_id DESC;
SELECT * FROM dbo.vw_KritikStokMalzemeler ORDER BY eksik_miktar DESC;
SELECT * FROM dbo.vw_KategoriCiroAnalizi ORDER BY toplam_ciro DESC;
GO

-- 2. KARMASIK RAPOR 1: Kategori Bazli Toplam Siparis ve Ciro (JOIN & GROUP BY)
SELECT K.kategori_adi,
       COUNT(DISTINCT S.siparis_id) AS toplam_siparis_sayisi,
       ISNULL(SUM(SD.adet), 0) AS toplam_urun_adedi,
       ISNULL(SUM(SD.adet * SD.birim_satis_fiyati), 0) AS toplam_ciro
FROM dbo.KATEGORILER K
JOIN dbo.URUNLER U ON K.kategori_id = U.kategori_id
JOIN dbo.SIPARIS_DETAY SD ON U.urun_id = SD.urun_id
JOIN dbo.SIPARISLER S ON SD.siparis_id = S.siparis_id
WHERE S.durum <> N'Iptal'
GROUP BY K.kategori_adi
ORDER BY toplam_ciro DESC;
GO

-- 3. KARMASIK RAPOR 2: Aktif Siparisler Icin Eksik Hammadde Ihtiyaci (HAVING)
SELECT M.malzeme_adi,
       M.birim,
       SUM(MM.kullanilan_miktar * SD.adet) AS gereken_toplam_miktar,
       M.stok_miktari AS mevcut_stok
FROM dbo.SIPARISLER S
JOIN dbo.SIPARIS_DETAY SD ON S.siparis_id = SD.siparis_id
JOIN dbo.MODEL_MALZEMELERI MM ON SD.urun_id = MM.urun_id
JOIN dbo.MALZEMELER M ON MM.malzeme_id = M.malzeme_id
WHERE S.durum IN (N'Onay Bekliyor', N'Malzeme Bekliyor', N'Uretimde')
GROUP BY M.malzeme_adi, M.birim, M.stok_miktari
HAVING SUM(MM.kullanilan_miktar * SD.adet) > M.stok_miktari;
GO

-- 4. KARMASIK RAPOR 3: Musteri Sadakat Analizi (Alt Sorgu & HAVING)
SELECT MS.ad_soyad,
       MS.telefon,
       MS.musteri_tipi,
       COUNT(S.siparis_id) AS siparis_sayisi,
       CAST(AVG(S.toplam_tutar) AS DECIMAL(12,2)) AS ortalama_siparis_tutari,
       SUM(S.toplam_tutar) AS toplam_harcama
FROM dbo.MUSTERILER MS
JOIN dbo.SIPARISLER S ON MS.musteri_id = S.musteri_id
WHERE S.durum <> N'Iptal'
GROUP BY MS.ad_soyad, MS.telefon, MS.musteri_tipi
HAVING AVG(S.toplam_tutar) > (
    SELECT AVG(toplam_tutar) FROM dbo.SIPARISLER WHERE durum <> N'Iptal'
)
ORDER BY toplam_harcama DESC;
GO

-- 5. STORED PROCEDURE TESTI: Ozel Olcu Fiyat Hesaplama
DECLARE @Teklif DECIMAL(10,2);
EXEC dbo.sp_OzelOlcuBirimFiyatHesapla
    @UrunID = 3,
    @MalzemeID = 1,
    @OzelEn = 240,
    @OzelBoy = 240,
    @OzelDerinlik = 60,
    @HesaplananFiyat = @Teklif OUTPUT;
SELECT @Teklif AS HesaplananBirimFiyat;
GO

-- 6. TRIGGER TESTI: Malzeme fiyat guncellemesi -> FIYAT_GECMISI otomatik logu
SELECT TOP 10 * FROM dbo.FIYAT_GECMISI ORDER BY log_id DESC;
GO

-- 7. TRANSACTION TESTI: Stok Kontrolu & Onay (Yeterli stokta COMMIT, yetersizde ROLLBACK)
-- Ornek: Siparis #8 onay testi
-- EXEC dbo.sp_SiparisOnaylaVeStokDus @SiparisID = 8;
-- SELECT siparis_id, durum, toplam_tutar FROM dbo.SIPARISLER WHERE siparis_id = 8;
GO
