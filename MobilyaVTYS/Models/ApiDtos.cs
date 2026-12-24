namespace MobilyaVTYS.Models;

public record MusteriDto(string AdSoyad, string Telefon, string? Email, string Adres, string MusteriTipi);
public record KategoriDto(string KategoriAdi, string? Aciklama);
public record UrunDto(int KategoriId, string UrunAdi, decimal TabanFiyat, decimal? VarsayilanEn, decimal? VarsayilanBoy, bool AktifMi);
public record MalzemeDto(string MalzemeAdi, string Birim, decimal BirimFiyat, decimal StokMiktari, decimal KritikStok);
public record ModelMalzemeDto(int UrunId, int MalzemeId, decimal KullanilanMiktar);
public record SiparisOlusturDto(int MusteriId, DateTime? TeslimTarihi, string? Durum);
public record SiparisDurumDto(string YeniDurum, string Rol);
public record SiparisDetayDto(int SiparisId, int UrunId, int MalzemeId, decimal OzelEn, decimal OzelBoy, decimal? OzelDerinlik, int Adet, string? OzelNot);
public record FiyatHesaplaDto(int UrunId, int MalzemeId, decimal OzelEn, decimal OzelBoy, decimal? OzelDerinlik);
public record KesifDto(int MusteriId, DateTime RandevuTarihi, string KesifAdresi, string? Durum);
public record KesifDurumDto(string Durum);
