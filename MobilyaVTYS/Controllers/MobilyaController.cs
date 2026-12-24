using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using MobilyaVTYS.Data;
using MobilyaVTYS.Models;

namespace MobilyaVTYS.Controllers;

[ApiController]
[Route("api")]
public class MobilyaController : ControllerBase
{
    private readonly SqlHelper _db;

    public MobilyaController(SqlHelper db)
    {
        _db = db;
    }

    private IActionResult SqlHatasi(SqlException ex)
    {
        var msg = ex.Message;
        if (ex.Number == 2627 || ex.Number == 2601)
        {
            if (msg.Contains("UX_Kesif_AktifTarih"))
                return BadRequest(new { hata = "Bu tarih ve saat diliminde zaten aktif bir keşif randevusu bulunuyor." });
            if (msg.Contains("UQ_ModelMalzeme"))
                return BadRequest(new { hata = "Bu ürün reçetesinde aynı malzeme zaten tanımlı." });
            return BadRequest(new { hata = "Aynı benzersiz değer (ör. e-posta veya kategori adı) zaten kayıtlı." });
        }
        if (ex.Number == 547)
        {
            if (msg.Contains("CK_SiparisDetay_Olcu"))
                return BadRequest(new { hata = "Özel ölçüler atölye kapasite sınırını aşıyor! (En <= 400 cm, Boy <= 350 cm, Derinlik <= 150 cm)" });
            return BadRequest(new { hata = "Bu kayıt başka tablolarla ilişkili olduğu için işlem yapılamadı veya geçersiz değer girildi." });
        }
        return BadRequest(new { hata = msg });
    }

    // =========================================================================
    // DASHBOARD
    // =========================================================================
    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard()
    {
        var kpiRows = await _db.QueryAsync(@"
            SELECT
                (SELECT COUNT(*) FROM dbo.MUSTERILER) AS toplamMusteri,
                (SELECT COUNT(*) FROM dbo.SIPARISLER WHERE durum IN (N'Onay Bekliyor', N'Malzeme Bekliyor', N'Uretimde', N'Hazir')) AS aktifSiparis,
                (SELECT COUNT(*) FROM dbo.URUNLER WHERE aktif_mi = 1) AS toplamUrun,
                (SELECT ISNULL(SUM(stok_miktari), 0) FROM dbo.MALZEMELER) AS toplamMalzemeStok,
                (SELECT ISNULL(SUM(toplam_tutar), 0) FROM dbo.SIPARISLER WHERE durum <> N'Iptal') AS toplamCiro,
                (SELECT COUNT(*) FROM dbo.vw_KritikStokMalzemeler) AS kritikStokSayisi
        ");

        var kategoriCiro = await _db.QueryAsync("SELECT * FROM dbo.vw_KategoriCiroAnalizi ORDER BY toplam_ciro DESC");
        var sonSiparisler = await _db.QueryAsync("SELECT TOP 6 * FROM dbo.vw_SiparisOzetRapor ORDER BY siparis_tarihi DESC, siparis_id DESC");
        var kritikStoklar = await _db.QueryAsync("SELECT * FROM dbo.vw_KritikStokMalzemeler ORDER BY eksik_miktar DESC");

        var aylikKategori = await _db.QueryAsync(@"
            SELECT
                FORMAT(S.siparis_tarihi, 'yyyy-MM') AS ay,
                K.kategori_adi,
                SUM(SD.adet) AS adet,
                SUM(SD.adet * SD.birim_satis_fiyati) AS tutar
            FROM dbo.SIPARISLER S
            INNER JOIN dbo.SIPARIS_DETAY SD ON S.siparis_id = SD.siparis_id
            INNER JOIN dbo.URUNLER U ON SD.urun_id = U.urun_id
            INNER JOIN dbo.KATEGORILER K ON U.kategori_id = K.kategori_id
            WHERE S.durum <> N'Iptal'
            GROUP BY FORMAT(S.siparis_tarihi, 'yyyy-MM'), K.kategori_adi
            ORDER BY ay ASC, K.kategori_adi ASC
        ");

        return Ok(new
        {
            kpi = kpiRows.FirstOrDefault(),
            kategoriCiro,
            sonSiparisler,
            kritikStoklar,
            aylikKategori
        });
    }

    // =========================================================================
    // MUSTERILER
    // =========================================================================
    [HttpGet("musteriler")]
    public async Task<IActionResult> GetMusteriler()
        => Ok(await _db.QueryAsync("SELECT * FROM dbo.MUSTERILER ORDER BY musteri_id DESC"));

    [HttpPost("musteriler")]
    public async Task<IActionResult> CreateMusteri([FromBody] MusteriDto dto)
    {
        try
        {
            await _db.ExecuteAsync(@"
                INSERT INTO dbo.MUSTERILER (ad_soyad, telefon, email, adres, musteri_tipi)
                VALUES (@ad, @tel, @email, @adres, @tip)",
                new SqlParameter("@ad", dto.AdSoyad),
                new SqlParameter("@tel", dto.Telefon),
                new SqlParameter("@email", (object?)dto.Email ?? DBNull.Value),
                new SqlParameter("@adres", dto.Adres),
                new SqlParameter("@tip", dto.MusteriTipi));
            return Ok(new { mesaj = "Müşteri eklendi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpPut("musteriler/{id:int}")]
    public async Task<IActionResult> UpdateMusteri(int id, [FromBody] MusteriDto dto)
    {
        try
        {
            await _db.ExecuteAsync(@"
                UPDATE dbo.MUSTERILER
                SET ad_soyad = @ad, telefon = @tel, email = @email, adres = @adres, musteri_tipi = @tip
                WHERE musteri_id = @id",
                new SqlParameter("@id", id),
                new SqlParameter("@ad", dto.AdSoyad),
                new SqlParameter("@tel", dto.Telefon),
                new SqlParameter("@email", (object?)dto.Email ?? DBNull.Value),
                new SqlParameter("@adres", dto.Adres),
                new SqlParameter("@tip", dto.MusteriTipi));
            return Ok(new { mesaj = "Müşteri güncellendi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpDelete("musteriler/{id:int}")]
    public async Task<IActionResult> DeleteMusteri(int id)
    {
        try
        {
            await _db.ExecuteAsync("DELETE FROM dbo.MUSTERILER WHERE musteri_id = @id", new SqlParameter("@id", id));
            return Ok(new { mesaj = "Müşteri silindi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    // =========================================================================
    // KATEGORILER, URUNLER & RECETELER
    // =========================================================================
    [HttpGet("kategoriler")]
    public async Task<IActionResult> GetKategoriler()
        => Ok(await _db.QueryAsync("SELECT * FROM dbo.KATEGORILER ORDER BY kategori_id"));

    [HttpPost("kategoriler")]
    public async Task<IActionResult> CreateKategori([FromBody] KategoriDto dto)
    {
        try
        {
            await _db.ExecuteAsync("INSERT INTO dbo.KATEGORILER (kategori_adi, aciklama) VALUES (@ad, @ack)",
                new SqlParameter("@ad", dto.KategoriAdi),
                new SqlParameter("@ack", (object?)dto.Aciklama ?? DBNull.Value));
            return Ok(new { mesaj = "Kategori eklendi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpGet("urunler")]
    public async Task<IActionResult> GetUrunler()
        => Ok(await _db.QueryAsync(@"
            SELECT U.*, K.kategori_adi
            FROM dbo.URUNLER U
            INNER JOIN dbo.KATEGORILER K ON U.kategori_id = K.kategori_id
            ORDER BY U.urun_id DESC"));

    [HttpPost("urunler")]
    public async Task<IActionResult> CreateUrun([FromBody] UrunDto dto)
    {
        try
        {
            await _db.ExecuteAsync(@"
                INSERT INTO dbo.URUNLER (kategori_id, urun_adi, taban_fiyat, varsayilan_en, varsayilan_boy, aktif_mi)
                VALUES (@kat, @ad, @fiyat, @en, @boy, @aktif)",
                new SqlParameter("@kat", dto.KategoriId),
                new SqlParameter("@ad", dto.UrunAdi),
                new SqlParameter("@fiyat", dto.TabanFiyat),
                new SqlParameter("@en", (object?)dto.VarsayilanEn ?? DBNull.Value),
                new SqlParameter("@boy", (object?)dto.VarsayilanBoy ?? DBNull.Value),
                new SqlParameter("@aktif", dto.AktifMi));
            return Ok(new { mesaj = "Ürün modeli eklendi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpPut("urunler/{id:int}")]
    public async Task<IActionResult> UpdateUrun(int id, [FromBody] UrunDto dto)
    {
        try
        {
            await _db.ExecuteAsync(@"
                UPDATE dbo.URUNLER
                SET kategori_id = @kat, urun_adi = @ad, taban_fiyat = @fiyat,
                    varsayilan_en = @en, varsayilan_boy = @boy, aktif_mi = @aktif
                WHERE urun_id = @id",
                new SqlParameter("@id", id),
                new SqlParameter("@kat", dto.KategoriId),
                new SqlParameter("@ad", dto.UrunAdi),
                new SqlParameter("@fiyat", dto.TabanFiyat),
                new SqlParameter("@en", (object?)dto.VarsayilanEn ?? DBNull.Value),
                new SqlParameter("@boy", (object?)dto.VarsayilanBoy ?? DBNull.Value),
                new SqlParameter("@aktif", dto.AktifMi));
            return Ok(new { mesaj = "Ürün güncellendi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpDelete("urunler/{id:int}")]
    public async Task<IActionResult> DeleteUrun(int id)
    {
        try
        {
            await _db.ExecuteAsync("DELETE FROM dbo.URUNLER WHERE urun_id = @id", new SqlParameter("@id", id));
            return Ok(new { mesaj = "Ürün silindi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpGet("receteler")]
    public async Task<IActionResult> GetReceteler()
        => Ok(await _db.QueryAsync(@"
            SELECT MM.model_malzeme_id, MM.urun_id, U.urun_adi, MM.malzeme_id, M.malzeme_adi, M.birim, MM.kullanilan_miktar
            FROM dbo.MODEL_MALZEMELERI MM
            INNER JOIN dbo.URUNLER U ON MM.urun_id = U.urun_id
            INNER JOIN dbo.MALZEMELER M ON MM.malzeme_id = M.malzeme_id
            ORDER BY U.urun_adi, M.malzeme_adi"));

    [HttpPost("receteler")]
    public async Task<IActionResult> CreateRecete([FromBody] ModelMalzemeDto dto)
    {
        try
        {
            await _db.ExecuteAsync(@"
                INSERT INTO dbo.MODEL_MALZEMELERI (urun_id, malzeme_id, kullanilan_miktar)
                VALUES (@urun, @malz, @miktar)",
                new SqlParameter("@urun", dto.UrunId),
                new SqlParameter("@malz", dto.MalzemeId),
                new SqlParameter("@miktar", dto.KullanilanMiktar));
            return Ok(new { mesaj = "Reçete kalemi eklendi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpDelete("receteler/{id:int}")]
    public async Task<IActionResult> DeleteRecete(int id)
    {
        try
        {
            await _db.ExecuteAsync("DELETE FROM dbo.MODEL_MALZEMELERI WHERE model_malzeme_id = @id", new SqlParameter("@id", id));
            return Ok(new { mesaj = "Reçete kalemi silindi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    // =========================================================================
    // MALZEMELER & FIYAT GECMISI (Trigger loglu)
    // =========================================================================
    [HttpGet("malzemeler")]
    public async Task<IActionResult> GetMalzemeler()
        => Ok(await _db.QueryAsync("SELECT * FROM dbo.MALZEMELER ORDER BY malzeme_id"));

    [HttpPost("malzemeler")]
    public async Task<IActionResult> CreateMalzeme([FromBody] MalzemeDto dto)
    {
        try
        {
            await _db.ExecuteAsync(@"
                INSERT INTO dbo.MALZEMELER (malzeme_adi, birim, birim_fiyat, stok_miktari, kritik_stok)
                VALUES (@ad, @birim, @fiyat, @stok, @kritik)",
                new SqlParameter("@ad", dto.MalzemeAdi),
                new SqlParameter("@birim", dto.Birim),
                new SqlParameter("@fiyat", dto.BirimFiyat),
                new SqlParameter("@stok", dto.StokMiktari),
                new SqlParameter("@kritik", dto.KritikStok));
            return Ok(new { mesaj = "Malzeme eklendi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpPut("malzemeler/{id:int}")]
    public async Task<IActionResult> UpdateMalzeme(int id, [FromBody] MalzemeDto dto)
    {
        try
        {
            await _db.ExecuteAsync(@"
                UPDATE dbo.MALZEMELER
                SET malzeme_adi = @ad, birim = @birim, birim_fiyat = @fiyat,
                    stok_miktari = @stok, kritik_stok = @kritik
                WHERE malzeme_id = @id",
                new SqlParameter("@id", id),
                new SqlParameter("@ad", dto.MalzemeAdi),
                new SqlParameter("@birim", dto.Birim),
                new SqlParameter("@fiyat", dto.BirimFiyat),
                new SqlParameter("@stok", dto.StokMiktari),
                new SqlParameter("@kritik", dto.KritikStok));
            return Ok(new { mesaj = "Malzeme bilgileri güncellendi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpDelete("malzemeler/{id:int}")]
    public async Task<IActionResult> DeleteMalzeme(int id)
    {
        try
        {
            await _db.ExecuteAsync("DELETE FROM dbo.MALZEMELER WHERE malzeme_id = @id", new SqlParameter("@id", id));
            return Ok(new { mesaj = "Malzeme silindi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpGet("fiyat-gecmisi")]
    public async Task<IActionResult> GetFiyatGecmisi()
        => Ok(await _db.QueryAsync(@"
            SELECT F.log_id, F.malzeme_id, M.malzeme_adi, F.eski_fiyat, F.yeni_fiyat, F.degisiklik_tarihi
            FROM dbo.FIYAT_GECMISI F
            INNER JOIN dbo.MALZEMELER M ON F.malzeme_id = M.malzeme_id
            ORDER BY F.degisiklik_tarihi DESC, F.log_id DESC"));

    // =========================================================================
    // SIPARISLER & STORED PROCEDURE ISLEMLERI
    // =========================================================================
    [HttpGet("siparisler")]
    public async Task<IActionResult> GetSiparisler()
        => Ok(await _db.QueryAsync("SELECT * FROM dbo.vw_SiparisOzetRapor ORDER BY siparis_id DESC"));

    [HttpPost("siparisler")]
    public async Task<IActionResult> CreateSiparis([FromBody] SiparisOlusturDto dto)
    {
        try
        {
            var newId = await _db.ExecuteScalarAsync(@"
                INSERT INTO dbo.SIPARISLER (musteri_id, teslim_tarihi, durum)
                OUTPUT INSERTED.siparis_id
                VALUES (@musteri, @teslim, @durum)",
                new SqlParameter("@musteri", dto.MusteriId),
                new SqlParameter("@teslim", (object?)dto.TeslimTarihi ?? DBNull.Value),
                new SqlParameter("@durum", string.IsNullOrWhiteSpace(dto.Durum) ? "Onay Bekliyor" : dto.Durum));
            return Ok(new { siparisId = newId, mesaj = "Sipariş oluşturuldu. Şimdi Sipariş Detay ekleyebilirsiniz." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpPost("siparisler/{id:int}/onayla")]
    public async Task<IActionResult> OnaylaSiparis(int id)
    {
        try
        {
            var res = await _db.ExecuteStoredProcQueryAsync(
                "dbo.sp_SiparisOnaylaVeStokDus",
                new SqlParameter("@SiparisID", id));
            var row = res.FirstOrDefault();
            bool ok = row != null && Convert.ToInt32(row["Basarili"]) == 1;
            string mesaj = row?["Mesaj"]?.ToString() ?? "İşlem tamamlandı.";
            return ok ? Ok(new { mesaj }) : BadRequest(new { hata = mesaj });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpPut("siparisler/{id:int}/durum")]
    public async Task<IActionResult> UpdateSiparisDurum(int id, [FromBody] SiparisDurumDto dto)
    {
        try
        {
            var res = await _db.ExecuteStoredProcQueryAsync(
                "dbo.sp_SiparisDurumGuncelle",
                new SqlParameter("@SiparisID", id),
                new SqlParameter("@YeniDurum", dto.YeniDurum),
                new SqlParameter("@Rol", dto.Rol));
            var row = res.FirstOrDefault();
            bool ok = row != null && Convert.ToInt32(row["Basarili"]) == 1;
            string mesaj = row?["Mesaj"]?.ToString() ?? "Durum güncellendi.";
            return ok ? Ok(new { mesaj }) : BadRequest(new { hata = mesaj });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpDelete("siparisler/{id:int}")]
    public async Task<IActionResult> DeleteSiparis(int id)
    {
        try
        {
            await _db.ExecuteAsync("DELETE FROM dbo.SIPARISLER WHERE siparis_id = @id", new SqlParameter("@id", id));
            return Ok(new { mesaj = "Sipariş silindi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    // =========================================================================
    // SIPARIS DETAY & OZEL OLCU FIYAT HESAPLAMA
    // =========================================================================
    [HttpGet("siparis-detay")]
    public async Task<IActionResult> GetSiparisDetay()
        => Ok(await _db.QueryAsync(@"
            SELECT SD.*, S.musteri_id, U.urun_adi, K.kategori_adi, M.malzeme_adi,
                   MS.ad_soyad AS musteri_adi, S.durum AS siparis_durumu,
                   (SD.adet * SD.birim_satis_fiyati) AS satir_toplam
            FROM dbo.SIPARIS_DETAY SD
            INNER JOIN dbo.SIPARISLER S ON SD.siparis_id = S.siparis_id
            INNER JOIN dbo.MUSTERILER MS ON S.musteri_id = MS.musteri_id
            INNER JOIN dbo.URUNLER U ON SD.urun_id = U.urun_id
            INNER JOIN dbo.KATEGORILER K ON U.kategori_id = K.kategori_id
            INNER JOIN dbo.MALZEMELER M ON SD.malzeme_id = M.malzeme_id
            ORDER BY SD.detay_id DESC"));

    [HttpPost("siparis-detay/hesapla")]
    public async Task<IActionResult> HesaplaBirimFiyat([FromBody] FiyatHesaplaDto dto)
    {
        if (dto.OzelEn <= 0 || dto.OzelEn > 400 || dto.OzelBoy <= 0 || dto.OzelBoy > 350 ||
            (dto.OzelDerinlik.HasValue && (dto.OzelDerinlik <= 0 || dto.OzelDerinlik > 150)))
        {
            return BadRequest(new { hata = "Özel ölçüler atölye kapasite sınırını aşıyor! (En <= 400 cm, Boy <= 350 cm, Derinlik <= 150 cm)" });
        }

        try
        {
            var fiyat = await _db.HesaplaOzelOlcuFiyatiAsync(
                dto.UrunId, dto.MalzemeId, dto.OzelEn, dto.OzelBoy, dto.OzelDerinlik);
            return Ok(new { hesaplananBirimFiyat = fiyat });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpPost("siparis-detay")]
    public async Task<IActionResult> CreateSiparisDetay([FromBody] SiparisDetayDto dto)
    {
        try
        {
            var birimFiyat = await _db.HesaplaOzelOlcuFiyatiAsync(
                dto.UrunId, dto.MalzemeId, dto.OzelEn, dto.OzelBoy, dto.OzelDerinlik);

            await _db.ExecuteAsync(@"
                INSERT INTO dbo.SIPARIS_DETAY
                    (siparis_id, urun_id, malzeme_id, ozel_en, ozel_boy, ozel_derinlik, adet, birim_satis_fiyati, ozel_not)
                VALUES (@sip, @urun, @malz, @en, @boy, @derin, @adet, @fiyat, @not)",
                new SqlParameter("@sip", dto.SiparisId),
                new SqlParameter("@urun", dto.UrunId),
                new SqlParameter("@malz", dto.MalzemeId),
                new SqlParameter("@en", dto.OzelEn),
                new SqlParameter("@boy", dto.OzelBoy),
                new SqlParameter("@derin", (object?)dto.OzelDerinlik ?? DBNull.Value),
                new SqlParameter("@adet", dto.Adet),
                new SqlParameter("@fiyat", birimFiyat),
                new SqlParameter("@not", (object?)dto.OzelNot ?? DBNull.Value));

            return Ok(new { birimFiyat, mesaj = "Ürün siparişe eklendi ve toplam tutar güncellendi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpDelete("siparis-detay/{id:int}")]
    public async Task<IActionResult> DeleteSiparisDetay(int id)
    {
        try
        {
            await _db.ExecuteAsync("DELETE FROM dbo.SIPARIS_DETAY WHERE detay_id = @id", new SqlParameter("@id", id));
            return Ok(new { mesaj = "Sipariş detayı silindi ve sipariş toplamı güncellendi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    // =========================================================================
    // KESIF RANDEVULARI
    // =========================================================================
    [HttpGet("kesifler")]
    public async Task<IActionResult> GetKesifler()
        => Ok(await _db.QueryAsync(@"
            SELECT KR.*, M.ad_soyad, M.telefon
            FROM dbo.KESIF_RANDEVULARI KR
            INNER JOIN dbo.MUSTERILER M ON KR.musteri_id = M.musteri_id
            ORDER BY KR.randevu_tarihi DESC"));

    [HttpPost("kesifler")]
    public async Task<IActionResult> CreateKesif([FromBody] KesifDto dto)
    {
        try
        {
            await _db.ExecuteAsync(@"
                INSERT INTO dbo.KESIF_RANDEVULARI (musteri_id, randevu_tarihi, kesif_adresi, durum)
                VALUES (@musteri, @tarih, @adres, @durum)",
                new SqlParameter("@musteri", dto.MusteriId),
                new SqlParameter("@tarih", dto.RandevuTarihi),
                new SqlParameter("@adres", dto.KesifAdresi),
                new SqlParameter("@durum", string.IsNullOrWhiteSpace(dto.Durum) ? "Planlandi" : dto.Durum));
            return Ok(new { mesaj = "Keşif randevusu planlandı." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpPut("kesifler/{id:int}/durum")]
    public async Task<IActionResult> UpdateKesifDurum(int id, [FromBody] KesifDurumDto dto)
    {
        try
        {
            await _db.ExecuteAsync("UPDATE dbo.KESIF_RANDEVULARI SET durum = @d WHERE randevu_id = @id",
                new SqlParameter("@id", id),
                new SqlParameter("@d", dto.Durum));
            return Ok(new { mesaj = "Keşif randevu durumu güncellendi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    [HttpDelete("kesifler/{id:int}")]
    public async Task<IActionResult> DeleteKesif(int id)
    {
        try
        {
            await _db.ExecuteAsync("DELETE FROM dbo.KESIF_RANDEVULARI WHERE randevu_id = @id", new SqlParameter("@id", id));
            return Ok(new { mesaj = "Randevu silindi." });
        }
        catch (SqlException ex) { return SqlHatasi(ex); }
    }

    // =========================================================================
    // IS RAPORLARI & ANALIZ
    // =========================================================================
    [HttpGet("raporlar/ozet")]
    public async Task<IActionResult> GetIsRaporlari()
    {
        var kategoriCiro = await _db.QueryAsync(@"
            SELECT K.kategori_adi,
                   COUNT(DISTINCT S.siparis_id) AS toplam_siparis_sayisi,
                   ISNULL(SUM(SD.adet), 0) AS toplam_urun_adedi,
                   ISNULL(SUM(SD.adet * SD.birim_satis_fiyati), 0) AS toplam_ciro
            FROM dbo.KATEGORILER K
            LEFT JOIN dbo.URUNLER U ON K.kategori_id = U.kategori_id
            LEFT JOIN dbo.SIPARIS_DETAY SD ON U.urun_id = SD.urun_id
            LEFT JOIN dbo.SIPARISLER S ON SD.siparis_id = S.siparis_id AND S.durum <> N'Iptal'
            GROUP BY K.kategori_adi
            ORDER BY toplam_ciro DESC;");

        var eksikHammadde = await _db.QueryAsync(@"
            SELECT M.malzeme_adi,
                   M.birim,
                   SUM(MM.kullanilan_miktar * SD.adet) AS gereken_toplam_miktar,
                   M.stok_miktari AS mevcut_stok,
                   (SUM(MM.kullanilan_miktar * SD.adet) - M.stok_miktari) AS eksik_miktar
            FROM dbo.SIPARISLER S
            JOIN dbo.SIPARIS_DETAY SD ON S.siparis_id = SD.siparis_id
            JOIN dbo.MODEL_MALZEMELERI MM ON SD.urun_id = MM.urun_id
            JOIN dbo.MALZEMELER M ON MM.malzeme_id = M.malzeme_id
            WHERE S.durum IN (N'Onay Bekliyor', N'Malzeme Bekliyor', N'Uretimde')
            GROUP BY M.malzeme_adi, M.birim, M.stok_miktari
            HAVING SUM(MM.kullanilan_miktar * SD.adet) > M.stok_miktari
            ORDER BY eksik_miktar DESC;");

        var musteriSadakat = await _db.QueryAsync(@"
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
            ORDER BY toplam_harcama DESC;");

        var teslimSureci = await _db.QueryAsync(@"
            SELECT durum, COUNT(*) AS siparis_sayisi, ISNULL(SUM(toplam_tutar), 0) AS toplam_tutar
            FROM dbo.SIPARISLER
            GROUP BY durum;");

        return Ok(new
        {
            kategoriCiro,
            eksikHammadde,
            musteriSadakat,
            teslimSureci
        });
    }
}
