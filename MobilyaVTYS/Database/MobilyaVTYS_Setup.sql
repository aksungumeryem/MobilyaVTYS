-- ============================================================================
-- Mobilya Siparis ve Uretim Yonetim Sistemi - Microsoft SQL Server (T-SQL)
-- 3NF Iliskisel Veritabani, View, Stored Procedure, Trigger, Transaction, Indeks
-- ============================================================================

IF DB_ID('MobilyaVTYS') IS NULL
BEGIN
    CREATE DATABASE MobilyaVTYS;
END
GO

USE MobilyaVTYS;
GO

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

-- Tekrar calistirilabilirlik icin mevcut nesneleri sirayla temizle
IF OBJECT_ID('dbo.trg_MalzemeFiyatGecmisi', 'TR') IS NOT NULL DROP TRIGGER dbo.trg_MalzemeFiyatGecmisi;
IF OBJECT_ID('dbo.trg_SiparisDetayToplamGuncelle', 'TR') IS NOT NULL DROP TRIGGER dbo.trg_SiparisDetayToplamGuncelle;
GO

IF OBJECT_ID('dbo.sp_OzelOlcuBirimFiyatHesapla', 'P') IS NOT NULL DROP PROCEDURE dbo.sp_OzelOlcuBirimFiyatHesapla;
IF OBJECT_ID('dbo.sp_SiparisOnaylaVeStokDus', 'P') IS NOT NULL DROP PROCEDURE dbo.sp_SiparisOnaylaVeStokDus;
IF OBJECT_ID('dbo.sp_SiparisDurumGuncelle', 'P') IS NOT NULL DROP PROCEDURE dbo.sp_SiparisDurumGuncelle;
GO

IF OBJECT_ID('dbo.vw_SiparisOzetRapor', 'V') IS NOT NULL DROP VIEW dbo.vw_SiparisOzetRapor;
IF OBJECT_ID('dbo.vw_KritikStokMalzemeler', 'V') IS NOT NULL DROP VIEW dbo.vw_KritikStokMalzemeler;
IF OBJECT_ID('dbo.vw_KategoriCiroAnalizi', 'V') IS NOT NULL DROP VIEW dbo.vw_KategoriCiroAnalizi;
GO

IF OBJECT_ID('dbo.FIYAT_GECMISI', 'U') IS NOT NULL DROP TABLE dbo.FIYAT_GECMISI;
IF OBJECT_ID('dbo.KESIF_RANDEVULARI', 'U') IS NOT NULL DROP TABLE dbo.KESIF_RANDEVULARI;
IF OBJECT_ID('dbo.SIPARIS_DETAY', 'U') IS NOT NULL DROP TABLE dbo.SIPARIS_DETAY;
IF OBJECT_ID('dbo.SIPARISLER', 'U') IS NOT NULL DROP TABLE dbo.SIPARISLER;
IF OBJECT_ID('dbo.MODEL_MALZEMELERI', 'U') IS NOT NULL DROP TABLE dbo.MODEL_MALZEMELERI;
IF OBJECT_ID('dbo.MALZEMELER', 'U') IS NOT NULL DROP TABLE dbo.MALZEMELER;
IF OBJECT_ID('dbo.URUNLER', 'U') IS NOT NULL DROP TABLE dbo.URUNLER;
IF OBJECT_ID('dbo.KATEGORILER', 'U') IS NOT NULL DROP TABLE dbo.KATEGORILER;
IF OBJECT_ID('dbo.MUSTERILER', 'U') IS NOT NULL DROP TABLE dbo.MUSTERILER;
GO

-- ============================================================================
-- 1. TABLOLAR (3NF)
-- ============================================================================

CREATE TABLE dbo.MUSTERILER (
    musteri_id   INT IDENTITY(1,1) PRIMARY KEY,
    ad_soyad     NVARCHAR(100) NOT NULL,
    telefon      VARCHAR(15)   NOT NULL,
    email        NVARCHAR(100) NULL UNIQUE,
    adres        NVARCHAR(250) NOT NULL,
    musteri_tipi NVARCHAR(20)  NOT NULL CONSTRAINT DF_Musteriler_Tipi DEFAULT N'Bireysel',
    CONSTRAINT CK_Musteriler_Tipi CHECK (musteri_tipi IN (N'Bireysel', N'Kurumsal'))
);

CREATE TABLE dbo.KATEGORILER (
    kategori_id  INT IDENTITY(1,1) PRIMARY KEY,
    kategori_adi NVARCHAR(50)  NOT NULL UNIQUE,
    aciklama     NVARCHAR(200) NULL
);

CREATE TABLE dbo.URUNLER (
    urun_id       INT IDENTITY(1,1) PRIMARY KEY,
    kategori_id   INT            NOT NULL,
    urun_adi      NVARCHAR(100)  NOT NULL,
    taban_fiyat   DECIMAL(10,2)  NOT NULL,
    varsayilan_en DECIMAL(6,2)   NULL,
    varsayilan_boy DECIMAL(6,2)  NULL,
    aktif_mi      BIT            NOT NULL CONSTRAINT DF_Urunler_Aktif DEFAULT 1,
    CONSTRAINT FK_Urunler_Kategoriler FOREIGN KEY (kategori_id) REFERENCES dbo.KATEGORILER(kategori_id),
    CONSTRAINT CK_Urunler_Fiyat CHECK (taban_fiyat >= 0)
);

CREATE TABLE dbo.MALZEMELER (
    malzeme_id   INT IDENTITY(1,1) PRIMARY KEY,
    malzeme_adi  NVARCHAR(100) NOT NULL,
    birim        NVARCHAR(20)  NOT NULL,
    birim_fiyat  DECIMAL(10,2) NOT NULL,
    stok_miktari DECIMAL(10,2) NOT NULL,
    kritik_stok  DECIMAL(10,2) NOT NULL,
    CONSTRAINT CK_Malzemeler_Birim CHECK (birim IN (N'm2', N'adet', N'litre')),
    CONSTRAINT CK_Malzemeler_Fiyat CHECK (birim_fiyat >= 0),
    CONSTRAINT CK_Malzemeler_Stok  CHECK (stok_miktari >= 0 AND kritik_stok >= 0)
);

CREATE TABLE dbo.MODEL_MALZEMELERI (
    model_malzeme_id  INT IDENTITY(1,1) PRIMARY KEY,
    urun_id           INT          NOT NULL,
    malzeme_id        INT          NOT NULL,
    kullanilan_miktar DECIMAL(8,2) NOT NULL,
    CONSTRAINT FK_ModelMalzeme_Urun    FOREIGN KEY (urun_id)    REFERENCES dbo.URUNLER(urun_id) ON DELETE CASCADE,
    CONSTRAINT FK_ModelMalzeme_Malzeme FOREIGN KEY (malzeme_id) REFERENCES dbo.MALZEMELER(malzeme_id),
    CONSTRAINT UQ_ModelMalzeme UNIQUE (urun_id, malzeme_id),
    CONSTRAINT CK_ModelMalzeme_Miktar CHECK (kullanilan_miktar > 0)
);

CREATE TABLE dbo.SIPARISLER (
    siparis_id     INT IDENTITY(1,1) PRIMARY KEY,
    musteri_id     INT           NOT NULL,
    siparis_tarihi DATETIME      NOT NULL CONSTRAINT DF_Siparisler_Tarih DEFAULT GETDATE(),
    teslim_tarihi  DATE          NULL,
    toplam_tutar   DECIMAL(12,2) NOT NULL CONSTRAINT DF_Siparisler_Tutar DEFAULT 0,
    durum          NVARCHAR(30)  NOT NULL CONSTRAINT DF_Siparisler_Durum DEFAULT N'Onay Bekliyor',
    CONSTRAINT FK_Siparisler_Musteriler FOREIGN KEY (musteri_id) REFERENCES dbo.MUSTERILER(musteri_id),
    CONSTRAINT CK_Siparisler_Tutar CHECK (toplam_tutar >= 0),
    CONSTRAINT CK_Siparisler_Durum CHECK (durum IN (N'Onay Bekliyor', N'Malzeme Bekliyor', N'Uretimde', N'Hazir', N'Teslim Edildi', N'Iptal'))
);

CREATE TABLE dbo.SIPARIS_DETAY (
    detay_id           INT IDENTITY(1,1) PRIMARY KEY,
    siparis_id         INT           NOT NULL,
    urun_id            INT           NOT NULL,
    malzeme_id         INT           NOT NULL,
    ozel_en            DECIMAL(6,2)  NOT NULL,
    ozel_boy           DECIMAL(6,2)  NOT NULL,
    ozel_derinlik      DECIMAL(6,2)  NULL,
    adet               INT           NOT NULL,
    birim_satis_fiyati DECIMAL(10,2) NOT NULL,
    ozel_not           NVARCHAR(250) NULL,
    CONSTRAINT FK_SiparisDetay_Siparis FOREIGN KEY (siparis_id) REFERENCES dbo.SIPARISLER(siparis_id) ON DELETE CASCADE,
    CONSTRAINT FK_SiparisDetay_Urun    FOREIGN KEY (urun_id)    REFERENCES dbo.URUNLER(urun_id),
    CONSTRAINT FK_SiparisDetay_Malzeme FOREIGN KEY (malzeme_id) REFERENCES dbo.MALZEMELER(malzeme_id),
    -- Is Kurali: Atolye makine kapasite sinirlari (En <= 400 cm, Boy <= 350 cm)
    CONSTRAINT CK_SiparisDetay_Olcu CHECK (ozel_en > 0 AND ozel_en <= 400 AND ozel_boy > 0 AND ozel_boy <= 350 AND (ozel_derinlik IS NULL OR (ozel_derinlik > 0 AND ozel_derinlik <= 150))),
    CONSTRAINT CK_SiparisDetay_Adet CHECK (adet > 0),
    CONSTRAINT CK_SiparisDetay_Fiyat CHECK (birim_satis_fiyati >= 0)
);

CREATE TABLE dbo.KESIF_RANDEVULARI (
    randevu_id     INT IDENTITY(1,1) PRIMARY KEY,
    musteri_id     INT           NOT NULL,
    randevu_tarihi DATETIME      NOT NULL,
    kesif_adresi   NVARCHAR(250) NOT NULL,
    durum          NVARCHAR(20)  NOT NULL CONSTRAINT DF_Kesif_Durum DEFAULT N'Planlandi',
    CONSTRAINT FK_Kesif_Musteriler FOREIGN KEY (musteri_id) REFERENCES dbo.MUSTERILER(musteri_id),
    CONSTRAINT CK_Kesif_Durum CHECK (durum IN (N'Planlandi', N'Tamamlandi', N'Iptal'))
);

CREATE TABLE dbo.FIYAT_GECMISI (
    log_id            INT IDENTITY(1,1) PRIMARY KEY,
    malzeme_id        INT           NOT NULL,
    eski_fiyat        DECIMAL(10,2) NOT NULL,
    yeni_fiyat        DECIMAL(10,2) NOT NULL,
    degisiklik_tarihi DATETIME      NOT NULL CONSTRAINT DF_FiyatGecmisi_Tarih DEFAULT GETDATE(),
    CONSTRAINT FK_FiyatGecmisi_Malzeme FOREIGN KEY (malzeme_id) REFERENCES dbo.MALZEMELER(malzeme_id)
);
GO

-- ============================================================================
-- 2. INDEKSLER (Performans ve Is Kurali Bütünlügü)
-- ============================================================================

CREATE INDEX IX_Urunler_KategoriID      ON dbo.URUNLER(kategori_id);
CREATE INDEX IX_Siparisler_MusteriID    ON dbo.SIPARISLER(musteri_id);
CREATE INDEX IX_Siparisler_Durum        ON dbo.SIPARISLER(durum);
CREATE INDEX IX_SiparisDetay_SiparisID  ON dbo.SIPARIS_DETAY(siparis_id);
CREATE INDEX IX_FiyatGecmisi_MalzemeID  ON dbo.FIYAT_GECMISI(malzeme_id);
-- Is Kurali: Ayni tarih ve saate birden fazla aktif kesif randevusu acilamaz
CREATE UNIQUE INDEX UX_Kesif_AktifTarih ON dbo.KESIF_RANDEVULARI(randevu_tarihi) WHERE durum = N'Planlandi';
GO

-- ============================================================================
-- 3. VIEW YAPILARI
-- ============================================================================

CREATE VIEW dbo.vw_SiparisOzetRapor AS
SELECT
    S.siparis_id,
    M.musteri_id,
    M.ad_soyad,
    M.telefon,
    M.musteri_tipi,
    S.siparis_tarihi,
    S.teslim_tarihi,
    S.toplam_tutar,
    S.durum,
    COUNT(SD.detay_id) AS kalem_sayisi,
    ISNULL(SUM(SD.adet), 0) AS toplam_urun_adedi
FROM dbo.SIPARISLER S
INNER JOIN dbo.MUSTERILER M ON S.musteri_id = M.musteri_id
LEFT JOIN dbo.SIPARIS_DETAY SD ON S.siparis_id = SD.siparis_id
GROUP BY
    S.siparis_id, M.musteri_id, M.ad_soyad, M.telefon, M.musteri_tipi,
    S.siparis_tarihi, S.teslim_tarihi, S.toplam_tutar, S.durum;
GO

CREATE VIEW dbo.vw_KritikStokMalzemeler AS
SELECT
    malzeme_id,
    malzeme_adi,
    birim,
    birim_fiyat,
    stok_miktari,
    kritik_stok,
    (kritik_stok - stok_miktari) AS eksik_miktar
FROM dbo.MALZEMELER
WHERE stok_miktari <= kritik_stok;
GO

CREATE VIEW dbo.vw_KategoriCiroAnalizi AS
SELECT
    K.kategori_id,
    K.kategori_adi,
    COUNT(DISTINCT S.siparis_id) AS toplam_siparis_sayisi,
    ISNULL(SUM(SD.adet), 0) AS toplam_urun_adedi,
    ISNULL(SUM(SD.adet * SD.birim_satis_fiyati), 0) AS toplam_ciro
FROM dbo.KATEGORILER K
LEFT JOIN dbo.URUNLER U ON K.kategori_id = U.kategori_id
LEFT JOIN dbo.SIPARIS_DETAY SD ON U.urun_id = SD.urun_id
LEFT JOIN dbo.SIPARISLER S ON SD.siparis_id = S.siparis_id AND S.durum <> N'Iptal'
GROUP BY K.kategori_id, K.kategori_adi;
GO

-- ============================================================================
-- 4. TRIGGER YAPILARI
-- ============================================================================

-- Malzeme birim_fiyati degistiginde eski/yeni fiyati FIYAT_GECMISI tablosuna loglar.
-- Mevcut onayli siparislerin tutarini degistirmez.
CREATE TRIGGER dbo.trg_MalzemeFiyatGecmisi
ON dbo.MALZEMELER
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;

    IF UPDATE(birim_fiyat)
    BEGIN
        INSERT INTO dbo.FIYAT_GECMISI (malzeme_id, eski_fiyat, yeni_fiyat, degisiklik_tarihi)
        SELECT
            i.malzeme_id,
            d.birim_fiyat,
            i.birim_fiyat,
            GETDATE()
        FROM INSERTED i
        INNER JOIN DELETED d ON i.malzeme_id = d.malzeme_id
        WHERE i.birim_fiyat <> d.birim_fiyat;
    END
END
GO

-- Siparis detayi eklendiginde/silindiginde SIPARISLER.toplam_tutar degerini gunceller.
-- Ayrica Uretimde/Hazir/Teslim Edildi durumundaki siparislerin olcu/malzeme degisikligini engeller.
CREATE TRIGGER dbo.trg_SiparisDetayToplamGuncelle
ON dbo.SIPARIS_DETAY
AFTER INSERT, UPDATE, DELETE
AS
BEGIN
    SET NOCOUNT ON;

    IF EXISTS (
        SELECT 1
        FROM dbo.SIPARISLER S
        WHERE S.siparis_id IN (
            SELECT siparis_id FROM INSERTED
            UNION
            SELECT siparis_id FROM DELETED
        )
        AND S.durum IN (N'Uretimde', N'Hazir', N'Teslim Edildi')
    )
    BEGIN
        RAISERROR(N'Uretimde veya tamamlanmis siparislerin tasarim/olcu detaylari degistirilemez.', 16, 1);
        ROLLBACK TRANSACTION;
        RETURN;
    END

    UPDATE S
    SET toplam_tutar = ISNULL((
        SELECT SUM(SD.adet * SD.birim_satis_fiyati)
        FROM dbo.SIPARIS_DETAY SD
        WHERE SD.siparis_id = S.siparis_id
    ), 0)
    FROM dbo.SIPARISLER S
    WHERE S.siparis_id IN (
        SELECT siparis_id FROM INSERTED
        UNION
        SELECT siparis_id FROM DELETED
    );
END
GO

-- ============================================================================
-- 5. STORED PROCEDURE YAPILARI (Parametreli + Transaction COMMIT/ROLLBACK)
-- ============================================================================

-- Ozel olcu ve malzeme secimine gore dinamik birim satis fiyati hesaplar
CREATE PROCEDURE dbo.sp_OzelOlcuBirimFiyatHesapla
    @UrunID          INT,
    @MalzemeID       INT,
    @OzelEn          DECIMAL(6,2),
    @OzelBoy         DECIMAL(6,2),
    @OzelDerinlik    DECIMAL(6,2) = NULL,
    @HesaplananFiyat DECIMAL(10,2) OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @TabanFiyat DECIMAL(10,2);
    DECLARE @MalzemeBirimFiyat DECIMAL(10,2);

    SELECT @TabanFiyat = taban_fiyat FROM dbo.URUNLER WHERE urun_id = @UrunID;
    SELECT @MalzemeBirimFiyat = birim_fiyat FROM dbo.MALZEMELER WHERE malzeme_id = @MalzemeID;

    IF @TabanFiyat IS NULL OR @MalzemeBirimFiyat IS NULL
    BEGIN
        RAISERROR(N'Gecersiz urun veya malzeme secimi.', 16, 1);
        RETURN;
    END

    DECLARE @AlanMetrekare DECIMAL(10,4) = (@OzelEn * @OzelBoy) / 10000.0;
    DECLARE @DerinlikCarpan DECIMAL(10,4) = 1.0 + (ISNULL(@OzelDerinlik, 0) / 200.0);

    SET @HesaplananFiyat = ROUND(
        @TabanFiyat + (@AlanMetrekare * @MalzemeBirimFiyat * 1.45 * @DerinlikCarpan),
        2
    );
END
GO

-- Siparisi onaylar, recetedeki + secilen ana malzeme stoklarini Transaction icinde duser.
-- Stok yetersizse ROLLBACK yapar ve siparisi 'Malzeme Bekliyor' durumuna ceker.
CREATE PROCEDURE dbo.sp_SiparisOnaylaVeStokDus
    @SiparisID INT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @MevcutDurum NVARCHAR(30);
    SELECT @MevcutDurum = durum FROM dbo.SIPARISLER WHERE siparis_id = @SiparisID;

    IF @MevcutDurum IS NULL
    BEGIN
        SELECT 0 AS Basarili, N'Siparis bulunamadi.' AS Mesaj;
        RETURN;
    END

    IF @MevcutDurum NOT IN (N'Onay Bekliyor', N'Malzeme Bekliyor')
    BEGIN
        SELECT 0 AS Basarili, N'Sadece Onay Bekliyor veya Malzeme Bekliyor durumundaki siparisler onaylanabilir.' AS Mesaj;
        RETURN;
    END

    IF NOT EXISTS (SELECT 1 FROM dbo.SIPARIS_DETAY WHERE siparis_id = @SiparisID)
    BEGIN
        SELECT 0 AS Basarili, N'Siparis detayi olmadan onaylama yapilamaz.' AS Mesaj;
        RETURN;
    END

    -- Gerekli toplam hammadde tablosu (Recete + Secilen ana malzeme alani)
    DECLARE @Gereksinim TABLE (
        malzeme_id INT PRIMARY KEY,
        gereken_miktar DECIMAL(10,2)
    );

    INSERT INTO @Gereksinim (malzeme_id, gereken_miktar)
    SELECT malzeme_id, SUM(miktar)
    FROM (
        -- 1. Secilen ana govde malzemesi (m2 bazli hesap)
        SELECT
            SD.malzeme_id,
            CAST(ROUND(((SD.ozel_en * SD.ozel_boy) / 10000.0) * SD.adet, 2) AS DECIMAL(10,2)) AS miktar
        FROM dbo.SIPARIS_DETAY SD
        WHERE SD.siparis_id = @SiparisID

        UNION ALL

        -- 2. Urun model recetesindeki yan malzemeler (mentese, boya vb.)
        SELECT
            MM.malzeme_id,
            CAST(MM.kullanilan_miktar * SD.adet AS DECIMAL(10,2)) AS miktar
        FROM dbo.SIPARIS_DETAY SD
        INNER JOIN dbo.MODEL_MALZEMELERI MM ON SD.urun_id = MM.urun_id
        WHERE SD.siparis_id = @SiparisID
          AND MM.malzeme_id <> SD.malzeme_id
    ) T
    GROUP BY malzeme_id;

    BEGIN TRY
        BEGIN TRANSACTION;

        -- Yetersiz stok kontrolu
        DECLARE @EksikMalzeme NVARCHAR(100);
        SELECT TOP 1 @EksikMalzeme = M.malzeme_adi
        FROM @Gereksinim G
        INNER JOIN dbo.MALZEMELER M ON G.malzeme_id = M.malzeme_id
        WHERE M.stok_miktari < G.gereken_miktar;

        IF @EksikMalzeme IS NOT NULL
        BEGIN
            ROLLBACK TRANSACTION;

            UPDATE dbo.SIPARISLER
            SET durum = N'Malzeme Bekliyor'
            WHERE siparis_id = @SiparisID;

            SELECT 0 AS Basarili,
                   N'Stok yetersiz (' + @EksikMalzeme + N'). Sipariş "Malzeme Bekliyor" durumuna alındı.' AS Mesaj;
            RETURN;
        END

        -- Stok dusumu
        UPDATE M
        SET M.stok_miktari = M.stok_miktari - G.gereken_miktar
        FROM dbo.MALZEMELER M
        INNER JOIN @Gereksinim G ON M.malzeme_id = G.malzeme_id;

        -- Durumu Uretimde yap
        UPDATE dbo.SIPARISLER
        SET durum = N'Uretimde'
        WHERE siparis_id = @SiparisID;

        COMMIT TRANSACTION;

        SELECT 1 AS Basarili,
               N'Sipariş onaylandı, malzemeler stoktan düşüldü ve üretim başlatıldı.' AS Mesaj;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0
            ROLLBACK TRANSACTION;

        SELECT 0 AS Basarili, ERROR_MESSAGE() AS Mesaj;
    END CATCH
END
GO

-- Siparis durum akisi ve rol tabanli iptal kurali
CREATE PROCEDURE dbo.sp_SiparisDurumGuncelle
    @SiparisID INT,
    @YeniDurum NVARCHAR(30),
    @Rol       NVARCHAR(30)
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @MevcutDurum NVARCHAR(30);
    SELECT @MevcutDurum = durum FROM dbo.SIPARISLER WHERE siparis_id = @SiparisID;

    IF @MevcutDurum IS NULL
    BEGIN
        SELECT 0 AS Basarili, N'Siparis bulunamadi.' AS Mesaj;
        RETURN;
    END

    IF @YeniDurum = N'Iptal' AND @MevcutDurum IN (N'Uretimde', N'Hazir') AND @Rol <> N'Yönetici'
    BEGIN
        SELECT 0 AS Basarili, N'Uretim asamasindaki siparis yalnizca Yonetici onayiyla iptal edilebilir.' AS Mesaj;
        RETURN;
    END

    -- Sirali akis kontrolu
    IF @YeniDurum = N'Hazir' AND @MevcutDurum <> N'Uretimde'
    BEGIN
        SELECT 0 AS Basarili, N'Bir siparis Hazir olmadan once Uretimde asamasinda olmalidir.' AS Mesaj;
        RETURN;
    END

    IF @YeniDurum = N'Teslim Edildi' AND @MevcutDurum <> N'Hazir'
    BEGIN
        SELECT 0 AS Basarili, N'Bir siparis Teslim Edildi olmadan once Hazir asamasini tamamlamalidir.' AS Mesaj;
        RETURN;
    END

    UPDATE dbo.SIPARISLER
    SET durum = @YeniDurum
    WHERE siparis_id = @SiparisID;

    SELECT 1 AS Basarili, N'Siparis durumu basariyla guncellendi.' AS Mesaj;
END
GO

-- ============================================================================
-- 6. ORNEK VERILER (SEED DATA)
-- ============================================================================

INSERT INTO dbo.MUSTERILER (ad_soyad, telefon, email, adres, musteri_tipi) VALUES
(N'Ahmet Yılmaz',      '0532 111 2233', 'ahmet.yilmaz@mail.com',   N'Kadıköy, İstanbul',     N'Bireysel'),
(N'Ayşe Demir',        '0533 222 3344', 'ayse.demir@mail.com',     N'Çankaya, Ankara',       N'Bireysel'),
(N'Kaya İnşaat Ltd.',  '0534 333 4455', 'teklif@kayainsaat.com',   N'Nilüfer, Bursa',        N'Kurumsal'),
(N'Mehmet Öztürk',     '0535 444 5566', 'mehmet.ozturk@mail.com',  N'Bornova, İzmir',        N'Bireysel'),
(N'Zeynep Arslan',     '0536 555 6677', 'zeynep.arslan@mail.com',  N'Beşiktaş, İstanbul',    N'Bireysel'),
(N'Anadolu Yapı A.Ş.', '0537 666 7788', 'satinalma@anadoluyapi.com', N'Ataşehir, İstanbul',  N'Kurumsal');

INSERT INTO dbo.KATEGORILER (kategori_adi, aciklama) VALUES
(N'Kapı',          N'Özel ölçü iç ve dış mekan ahşap kapı sistemleri'),
(N'Dolap',         N'Özel ölçü gardırop, giyinme odası ve vestiyer dolapları'),
(N'Mutfak Dolabı', N'Modüler ve özel tasarım lake/MDF mutfak dolapları'),
(N'Pencere',       N'Isı yalıtımlı masif ahşap pencere doğramaları');

INSERT INTO dbo.URUNLER (kategori_id, urun_adi, taban_fiyat, varsayilan_en, varsayilan_boy) VALUES
(1, N'Lake İç Oda Kapısı',        4200.00,  90.00, 210.00),
(1, N'Masif Çelik Destekli Kapı', 7800.00, 100.00, 215.00),
(2, N'Sürgülü Gardırop',         12500.00, 220.00, 240.00),
(2, N'Vestiyer & Portmanto',      6400.00, 140.00, 220.00),
(3, N'Ada Tipi Mutfak Dolabı',   18500.00, 300.00, 240.00),
(4, N'Çift Açılır Ahşap Pencere', 5100.00, 120.00, 150.00);

INSERT INTO dbo.MALZEMELER (malzeme_adi, birim, birim_fiyat, stok_miktari, kritik_stok) VALUES
(N'18mm MDF Plaka',         N'm2',    450.00, 180.00, 40.00),
(N'Masif Meşe Kereste',     N'm2',   1350.00,  22.00, 25.00), -- Kritik stok altinda!
(N'Lake Boya (Mat Beyaz)',  N'litre', 680.00,  14.00, 20.00), -- Kritik stok altinda!
(N'Frenli Menteşe Seti',    N'adet',   95.00, 320.00, 60.00),
(N'Ceviz Kaplama Suntalam', N'm2',    390.00, 145.00, 35.00),
(N'Alüminyum Kulp',         N'adet',   65.00, 240.00, 50.00);

-- Urun receteleri (MODEL_MALZEMELERI)
INSERT INTO dbo.MODEL_MALZEMELERI (urun_id, malzeme_id, kullanilan_miktar) VALUES
(1, 1, 2.20), (1, 3, 1.50), (1, 4, 3.00),
(2, 2, 2.50), (2, 4, 4.00), (2, 6, 1.00),
(3, 1, 8.50), (3, 4, 8.00), (3, 6, 4.00),
(4, 5, 4.80), (4, 4, 6.00), (4, 6, 4.00),
(5, 1, 11.00),(5, 3, 4.00), (5, 4, 14.00), (5, 6, 10.00),
(6, 2, 2.00), (6, 3, 1.00), (6, 4, 4.00);

-- Ornek siparisler (Aylik grafik ve raporlar icin gecmis aylara dagitilmis)
INSERT INTO dbo.SIPARISLER (musteri_id, siparis_tarihi, teslim_tarihi, durum) VALUES
(1, DATEADD(MONTH, -3, GETDATE()), DATEADD(MONTH, -2, GETDATE()), N'Teslim Edildi'),
(2, DATEADD(MONTH, -2, GETDATE()), DATEADD(MONTH, -1, GETDATE()), N'Teslim Edildi'),
(3, DATEADD(MONTH, -2, GETDATE()), DATEADD(MONTH, -1, GETDATE()), N'Teslim Edildi'),
(4, DATEADD(MONTH, -1, GETDATE()), DATEADD(DAY, -10, GETDATE()),  N'Teslim Edildi'),
(5, DATEADD(DAY, -15, GETDATE()),  DATEADD(DAY, 5, GETDATE()),    N'Hazir'),
(3, DATEADD(DAY, -8, GETDATE()),   DATEADD(DAY, 12, GETDATE()),   N'Uretimde'),
(6, DATEADD(DAY, -3, GETDATE()),   DATEADD(DAY, 20, GETDATE()),   N'Onay Bekliyor'),
(1, DATEADD(DAY, -1, GETDATE()),   DATEADD(DAY, 18, GETDATE()),   N'Onay Bekliyor');

-- Siparis detaylari (Trigger otomatik olarak SIPARISLER.toplam_tutar'i hesaplar)
-- Not: Trigger uretimde/teslim edilmis siparislerde duzenlemeyi engelledigi icin once Bekliyor iken detay eklenir veya seed sirasinda once detay sonra durum guncellenir.
-- Bu nedenle gecmis siparisleri gecici Onay Bekliyor acip detay ekleyip gercek durumlarina cekiyoruz.
UPDATE dbo.SIPARISLER SET durum = N'Onay Bekliyor';

INSERT INTO dbo.SIPARIS_DETAY (siparis_id, urun_id, malzeme_id, ozel_en, ozel_boy, ozel_derinlik, adet, birim_satis_fiyati, ozel_not) VALUES
(1, 1, 1,  90.00, 210.00,  5.00, 3,  5520.00, N'Mat beyaz lake boya'),
(2, 3, 5, 240.00, 245.00, 60.00, 1, 17850.00, N'Aynalı sürgü kapak'),
(3, 5, 1, 320.00, 240.00, 65.00, 2, 27400.00, N'Müteahhit daire 4-5'),
(4, 6, 2, 130.00, 160.00, 12.00, 4,  9450.00, N'Çift cam ısı yalıtımlı'),
(5, 4, 5, 150.00, 220.00, 42.00, 1,  8650.00, N'Alt ayakkabılık çekmeceli'),
(6, 2, 2, 100.00, 215.00,  8.00, 5, 12200.00, N'Blok giriş kapıları'),
(7, 3, 1, 260.00, 250.00, 65.00, 2, 17400.00, N'Yatak odası özel niş'),
(8, 1, 3,  85.00, 210.00,  5.00, 2,  6150.00, N'Banyo kapısı suya dayanıklı');

UPDATE dbo.SIPARISLER SET durum = N'Teslim Edildi' WHERE siparis_id IN (1, 2, 3, 4);
UPDATE dbo.SIPARISLER SET durum = N'Hazir'         WHERE siparis_id = 5;
UPDATE dbo.SIPARISLER SET durum = N'Uretimde'      WHERE siparis_id = 6;

-- Kesif randevulari
INSERT INTO dbo.KESIF_RANDEVULARI (musteri_id, randevu_tarihi, kesif_adresi, durum) VALUES
(1, DATEADD(DAY, -12, GETDATE()), N'Kadıköy, İstanbul',    N'Tamamlandi'),
(5, DATEADD(DAY, 2,   CAST(CAST(GETDATE() AS DATE) AS DATETIME) + '10:30:00'), N'Beşiktaş, İstanbul', N'Planlandi'),
(6, DATEADD(DAY, 3,   CAST(CAST(GETDATE() AS DATE) AS DATETIME) + '14:00:00'), N'Ataşehir, İstanbul', N'Planlandi');

-- Fiyat gecmisi trigger'ini orneklemek icin bir malzeme fiyati guncellemesi
UPDATE dbo.MALZEMELER SET birim_fiyat = 475.00 WHERE malzeme_id = 1;
UPDATE dbo.MALZEMELER SET birim_fiyat = 1420.00 WHERE malzeme_id = 2;
GO
