(function () {
  const STORAGE_KEY = "mobilya_vtys_demo_v1";

  function monthsAgoIso(m) {
    const d = new Date();
    d.setMonth(d.getMonth() - m);
    return d.toISOString();
  }
  function daysOffsetIso(days, hour) {
    const d = new Date();
    d.setDate(d.getDate() + days);
    if (typeof hour === "number") d.setHours(hour, 0, 0, 0);
    return d.toISOString();
  }

  function createSeedDb() {
    return {
      seq: { musteri: 6, kategori: 4, urun: 6, malzeme: 6, recete: 19, siparis: 8, detay: 8, kesif: 3, log: 2 },
      musteriler: [
        { musteri_id: 1, ad_soyad: "Ahmet Yılmaz", telefon: "0532 111 2233", email: "ahmet.yilmaz@mail.com", adres: "Kadıköy, İstanbul", musteri_tipi: "Bireysel" },
        { musteri_id: 2, ad_soyad: "Ayşe Demir", telefon: "0533 222 3344", email: "ayse.demir@mail.com", adres: "Çankaya, Ankara", musteri_tipi: "Bireysel" },
        { musteri_id: 3, ad_soyad: "Kaya İnşaat Ltd.", telefon: "0534 333 4455", email: "teklif@kayainsaat.com", adres: "Nilüfer, Bursa", musteri_tipi: "Kurumsal" },
        { musteri_id: 4, ad_soyad: "Mehmet Öztürk", telefon: "0535 444 5566", email: "mehmet.ozturk@mail.com", adres: "Bornova, İzmir", musteri_tipi: "Bireysel" },
        { musteri_id: 5, ad_soyad: "Zeynep Arslan", telefon: "0536 555 6677", email: "zeynep.arslan@mail.com", adres: "Beşiktaş, İstanbul", musteri_tipi: "Bireysel" },
        { musteri_id: 6, ad_soyad: "Anadolu Yapı A.Ş.", telefon: "0537 666 7788", email: "satinalma@anadoluyapi.com", adres: "Ataşehir, İstanbul", musteri_tipi: "Kurumsal" }
      ],
      kategoriler: [
        { kategori_id: 1, kategori_adi: "Kapı", aciklama: "Özel ölçü iç ve dış mekan ahşap kapı sistemleri" },
        { kategori_id: 2, kategori_adi: "Dolap", aciklama: "Özel ölçü gardırop, giyinme odası ve vestiyer dolapları" },
        { kategori_id: 3, kategori_adi: "Mutfak Dolabı", aciklama: "Modüler ve özel tasarım lake/MDF mutfak dolapları" },
        { kategori_id: 4, kategori_adi: "Pencere", aciklama: "Isı yalıtımlı masif ahşap pencere doğramaları" }
      ],
      urunler: [
        { urun_id: 1, kategori_id: 1, urun_adi: "Lake İç Oda Kapısı", taban_fiyat: 4200.00, varsayilan_en: 90, varsayilan_boy: 210, aktif_mi: true },
        { urun_id: 2, kategori_id: 1, urun_adi: "Masif Çelik Destekli Kapı", taban_fiyat: 7800.00, varsayilan_en: 100, varsayilan_boy: 215, aktif_mi: true },
        { urun_id: 3, kategori_id: 2, urun_adi: "Sürgülü Gardırop", taban_fiyat: 12500.00, varsayilan_en: 220, varsayilan_boy: 240, aktif_mi: true },
        { urun_id: 4, kategori_id: 2, urun_adi: "Vestiyer & Portmanto", taban_fiyat: 6400.00, varsayilan_en: 140, varsayilan_boy: 220, aktif_mi: true },
        { urun_id: 5, kategori_id: 3, urun_adi: "Ada Tipi Mutfak Dolabı", taban_fiyat: 18500.00, varsayilan_en: 300, varsayilan_boy: 240, aktif_mi: true },
        { urun_id: 6, kategori_id: 4, urun_adi: "Çift Açılır Ahşap Pencere", taban_fiyat: 5100.00, varsayilan_en: 120, varsayilan_boy: 150, aktif_mi: true }
      ],
      malzemeler: [
        { malzeme_id: 1, malzeme_adi: "18mm MDF Plaka", birim: "m2", birim_fiyat: 475.00, stok_miktari: 180.00, kritik_stok: 40.00 },
        { malzeme_id: 2, malzeme_adi: "Masif Meşe Kereste", birim: "m2", birim_fiyat: 1420.00, stok_miktari: 22.00, kritik_stok: 25.00 },
        { malzeme_id: 3, malzeme_adi: "Lake Boya (Mat Beyaz)", birim: "litre", birim_fiyat: 680.00, stok_miktari: 14.00, kritik_stok: 20.00 },
        { malzeme_id: 4, malzeme_adi: "Frenli Menteşe Seti", birim: "adet", birim_fiyat: 95.00, stok_miktari: 320.00, kritik_stok: 60.00 },
        { malzeme_id: 5, malzeme_adi: "Ceviz Kaplama Suntalam", birim: "m2", birim_fiyat: 390.00, stok_miktari: 145.00, kritik_stok: 35.00 },
        { malzeme_id: 6, malzeme_adi: "Alüminyum Kulp", birim: "adet", birim_fiyat: 65.00, stok_miktari: 240.00, kritik_stok: 50.00 }
      ],
      receteler: [
        { model_malzeme_id: 1, urun_id: 1, malzeme_id: 1, kullanilan_miktar: 2.20 },
        { model_malzeme_id: 2, urun_id: 1, malzeme_id: 3, kullanilan_miktar: 1.50 },
        { model_malzeme_id: 3, urun_id: 1, malzeme_id: 4, kullanilan_miktar: 3.00 },
        { model_malzeme_id: 4, urun_id: 2, malzeme_id: 2, kullanilan_miktar: 2.50 },
        { model_malzeme_id: 5, urun_id: 2, malzeme_id: 4, kullanilan_miktar: 4.00 },
        { model_malzeme_id: 6, urun_id: 2, malzeme_id: 6, kullanilan_miktar: 1.00 },
        { model_malzeme_id: 7, urun_id: 3, malzeme_id: 1, kullanilan_miktar: 8.50 },
        { model_malzeme_id: 8, urun_id: 3, malzeme_id: 4, kullanilan_miktar: 8.00 },
        { model_malzeme_id: 9, urun_id: 3, malzeme_id: 6, kullanilan_miktar: 4.00 },
        { model_malzeme_id: 10, urun_id: 4, malzeme_id: 5, kullanilan_miktar: 4.80 },
        { model_malzeme_id: 11, urun_id: 4, malzeme_id: 4, kullanilan_miktar: 6.00 },
        { model_malzeme_id: 12, urun_id: 4, malzeme_id: 6, kullanilan_miktar: 4.00 },
        { model_malzeme_id: 13, urun_id: 5, malzeme_id: 1, kullanilan_miktar: 11.00 },
        { model_malzeme_id: 14, urun_id: 5, malzeme_id: 3, kullanilan_miktar: 4.00 },
        { model_malzeme_id: 15, urun_id: 5, malzeme_id: 4, kullanilan_miktar: 14.00 },
        { model_malzeme_id: 16, urun_id: 5, malzeme_id: 6, kullanilan_miktar: 10.00 },
        { model_malzeme_id: 17, urun_id: 6, malzeme_id: 2, kullanilan_miktar: 2.00 },
        { model_malzeme_id: 18, urun_id: 6, malzeme_id: 3, kullanilan_miktar: 1.00 },
        { model_malzeme_id: 19, urun_id: 6, malzeme_id: 4, kullanilan_miktar: 4.00 }
      ],
      siparisler: [
        { siparis_id: 1, musteri_id: 1, siparis_tarihi: monthsAgoIso(3), teslim_tarihi: monthsAgoIso(2).slice(0, 10), durum: "Teslim Edildi" },
        { siparis_id: 2, musteri_id: 2, siparis_tarihi: monthsAgoIso(2), teslim_tarihi: monthsAgoIso(1).slice(0, 10), durum: "Teslim Edildi" },
        { siparis_id: 3, musteri_id: 3, siparis_tarihi: monthsAgoIso(2), teslim_tarihi: monthsAgoIso(1).slice(0, 10), durum: "Teslim Edildi" },
        { siparis_id: 4, musteri_id: 4, siparis_tarihi: monthsAgoIso(1), teslim_tarihi: daysOffsetIso(-10).slice(0, 10), durum: "Teslim Edildi" },
        { siparis_id: 5, musteri_id: 5, siparis_tarihi: daysOffsetIso(-15), teslim_tarihi: daysOffsetIso(5).slice(0, 10), durum: "Hazir" },
        { siparis_id: 6, musteri_id: 3, siparis_tarihi: daysOffsetIso(-8), teslim_tarihi: daysOffsetIso(12).slice(0, 10), durum: "Uretimde" },
        { siparis_id: 7, musteri_id: 6, siparis_tarihi: daysOffsetIso(-3), teslim_tarihi: daysOffsetIso(20).slice(0, 10), durum: "Onay Bekliyor" },
        { siparis_id: 8, musteri_id: 1, siparis_tarihi: daysOffsetIso(-1), teslim_tarihi: daysOffsetIso(18).slice(0, 10), durum: "Onay Bekliyor" }
      ],
      siparisDetay: [
        { detay_id: 1, siparis_id: 1, urun_id: 1, malzeme_id: 1, ozel_en: 90, ozel_boy: 210, ozel_derinlik: 5, adet: 3, birim_satis_fiyati: 5520.00, ozel_not: "Mat beyaz lake boya [Renk: #F1F5F9, Desen: duz]" },
        { detay_id: 2, siparis_id: 2, urun_id: 3, malzeme_id: 5, ozel_en: 240, ozel_boy: 245, ozel_derinlik: 60, adet: 1, birim_satis_fiyati: 17850.00, ozel_not: "Aynalı sürgü kapak [Renk: #8D5B3C, Desen: damar-dikey]" },
        { detay_id: 3, siparis_id: 3, urun_id: 5, malzeme_id: 1, ozel_en: 320, ozel_boy: 240, ozel_derinlik: 65, adet: 2, birim_satis_fiyati: 27400.00, ozel_not: "Müteahhit daire 4-5 [Renk: #E7DCC8, Desen: duz]" },
        { detay_id: 4, siparis_id: 4, urun_id: 6, malzeme_id: 2, ozel_en: 130, ozel_boy: 160, ozel_derinlik: 12, adet: 4, birim_satis_fiyati: 9450.00, ozel_not: "Çift cam ısı yalıtımlı [Renk: #C8965D, Desen: damar-dikey]" },
        { detay_id: 5, siparis_id: 5, urun_id: 4, malzeme_id: 5, ozel_en: 150, ozel_boy: 220, ozel_derinlik: 42, adet: 1, birim_satis_fiyati: 8650.00, ozel_not: "Alt ayakkabılık çekmeceli [Renk: #8D5B3C, Desen: damar-dikey]" },
        { detay_id: 6, siparis_id: 6, urun_id: 2, malzeme_id: 2, ozel_en: 100, ozel_boy: 215, ozel_derinlik: 8, adet: 5, birim_satis_fiyati: 12200.00, ozel_not: "Blok giriş kapıları [Renk: #C8965D, Desen: damar-dikey]" },
        { detay_id: 7, siparis_id: 7, urun_id: 3, malzeme_id: 1, ozel_en: 260, ozel_boy: 250, ozel_derinlik: 65, adet: 2, birim_satis_fiyati: 17400.00, ozel_not: "Yatak odası özel niş [Renk: #E7DCC8, Desen: duz]" },
        { detay_id: 8, siparis_id: 8, urun_id: 1, malzeme_id: 3, ozel_en: 85, ozel_boy: 210, ozel_derinlik: 5, adet: 2, birim_satis_fiyati: 6150.00, ozel_not: "Banyo kapısı suya dayanıklı [Renk: #F1F5F9, Desen: parlak]" }
      ],
      kesifler: [
        { randevu_id: 1, musteri_id: 1, randevu_tarihi: daysOffsetIso(-12, 10), kesif_adresi: "Kadıköy, İstanbul", durum: "Tamamlandi" },
        { randevu_id: 2, musteri_id: 5, randevu_tarihi: daysOffsetIso(2, 10), kesif_adresi: "Beşiktaş, İstanbul", durum: "Planlandi" },
        { randevu_id: 3, musteri_id: 6, randevu_tarihi: daysOffsetIso(3, 14), kesif_adresi: "Ataşehir, İstanbul", durum: "Planlandi" }
      ],
      fiyatGecmisi: [
        { log_id: 2, malzeme_id: 2, eski_fiyat: 1350.00, yeni_fiyat: 1420.00, degisiklik_tarihi: daysOffsetIso(-1) },
        { log_id: 1, malzeme_id: 1, eski_fiyat: 450.00, yeni_fiyat: 475.00, degisiklik_tarihi: daysOffsetIso(-1) }
      ]
    };
  }

  function loadDb() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    const seed = createSeedDb();
    saveDb(seed);
    return seed;
  }

  function saveDb(db) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (_) {}
  }

  window.resetDemoData = function () {
    const seed = createSeedDb();
    saveDb(seed);
    location.reload();
  };

  function calcToplamTutar(db, siparisId) {
    return db.siparisDetay
      .filter(d => d.siparis_id === siparisId)
      .reduce((sum, d) => sum + Number(d.adet) * Number(d.birim_satis_fiyati), 0);
  }

  function getSiparisOzetList(db) {
    return [...db.siparisler]
      .sort((a, b) => b.siparis_id - a.siparis_id)
      .map(s => {
        const m = db.musteriler.find(x => x.musteri_id === s.musteri_id);
        const dets = db.siparisDetay.filter(d => d.siparis_id === s.siparis_id);
        return {
          siparis_id: s.siparis_id,
          musteri_id: s.musteri_id,
          ad_soyad: m?.ad_soyad || "",
          telefon: m?.telefon || "",
          musteri_tipi: m?.musteri_tipi || "Bireysel",
          siparis_tarihi: s.siparis_tarihi,
          teslim_tarihi: s.teslim_tarihi,
          toplam_tutar: calcToplamTutar(db, s.siparis_id),
          durum: s.durum,
          kalem_sayisi: dets.length,
          toplam_urun_adedi: dets.reduce((a, b) => a + Number(b.adet), 0)
        };
      });
  }

  function calcBirimFiyat(db, dto) {
    const u = db.urunler.find(x => x.urun_id === Number(dto.urunId));
    const m = db.malzemeler.find(x => x.malzeme_id === Number(dto.malzemeId));
    if (!u || !m) throw new Error("Geçersiz ürün veya malzeme seçimi.");
    const en = Number(dto.ozelEn), boy = Number(dto.ozelBoy);
    const der = dto.ozelDerinlik != null ? Number(dto.ozelDerinlik) : 0;
    if (en <= 0 || en > 400 || boy <= 0 || boy > 350 || (dto.ozelDerinlik != null && (der <= 0 || der > 150))) {
      throw new Error("Özel ölçüler atölye kapasite sınırını aşıyor! (En <= 400 cm, Boy <= 350 cm, Derinlik <= 150 cm)");
    }
    const alanM2 = (en * boy) / 10000.0;
    const derCarpan = 1.0 + (der / 200.0);
    return Math.round((Number(u.taban_fiyat) + (alanM2 * Number(m.birim_fiyat) * 1.45 * derCarpan)) * 100) / 100;
  }

  function buildKategoriCiro(db) {
    return db.kategoriler.map(k => {
      const catUrunIds = new Set(db.urunler.filter(u => u.kategori_id === k.kategori_id).map(u => u.urun_id));
      const validSiparisIds = new Set(db.siparisler.filter(s => s.durum !== "Iptal").map(s => s.siparis_id));
      const dets = db.siparisDetay.filter(sd => catUrunIds.has(sd.urun_id) && validSiparisIds.has(sd.siparis_id));
      const sipSet = new Set(dets.map(d => d.siparis_id));
      return {
        kategori_id: k.kategori_id,
        kategori_adi: k.kategori_adi,
        toplam_siparis_sayisi: sipSet.size,
        toplam_urun_adedi: dets.reduce((a, b) => a + Number(b.adet), 0),
        toplam_ciro: dets.reduce((a, b) => a + Number(b.adet) * Number(b.birim_satis_fiyati), 0)
      };
    }).sort((a, b) => b.toplam_ciro - a.toplam_ciro);
  }

  function buildReports(db) {
    const kategoriCiro = buildKategoriCiro(db);

    const activeIds = new Set(db.siparisler.filter(s => ["Onay Bekliyor", "Malzeme Bekliyor", "Uretimde"].includes(s.durum)).map(s => s.siparis_id));
    const reqMap = {};
    db.siparisDetay.filter(sd => activeIds.has(sd.siparis_id)).forEach(sd => {
      db.receteler.filter(mm => mm.urun_id === sd.urun_id).forEach(mm => {
        reqMap[mm.malzeme_id] = (reqMap[mm.malzeme_id] || 0) + Number(mm.kullanilan_miktar) * Number(sd.adet);
      });
    });
    const eksikHammadde = Object.entries(reqMap).map(([mid, req]) => {
      const m = db.malzemeler.find(x => x.malzeme_id === Number(mid));
      if (!m || req <= Number(m.stok_miktari)) return null;
      return {
        malzeme_adi: m.malzeme_adi,
        birim: m.birim,
        gereken_toplam_miktar: Math.round(req * 100) / 100,
        mevcut_stok: m.stok_miktari,
        eksik_miktar: Math.round((req - Number(m.stok_miktari)) * 100) / 100
      };
    }).filter(Boolean).sort((a, b) => b.eksik_miktar - a.eksik_miktar);

    const nonCancelOrders = db.siparisler.filter(s => s.durum !== "Iptal").map(s => ({ ...s, tutar: calcToplamTutar(db, s.siparis_id) }));
    const globalAvg = nonCancelOrders.length ? nonCancelOrders.reduce((a, b) => a + b.tutar, 0) / nonCancelOrders.length : 0;
    const musteriSadakat = db.musteriler.map(m => {
      const ords = nonCancelOrders.filter(o => o.musteri_id === m.musteri_id);
      if (!ords.length) return null;
      const toplam = ords.reduce((a, b) => a + b.tutar, 0);
      const avg = toplam / ords.length;
      if (avg <= globalAvg) return null;
      return {
        ad_soyad: m.ad_soyad,
        telefon: m.telefon,
        musteri_tipi: m.musteri_tipi,
        siparis_sayisi: ords.length,
        ortalama_siparis_tutari: Math.round(avg * 100) / 100,
        toplam_harcama: Math.round(toplam * 100) / 100
      };
    }).filter(Boolean).sort((a, b) => b.toplam_harcama - a.toplam_harcama);

    const durumMap = {};
    db.siparisler.forEach(s => {
      if (!durumMap[s.durum]) durumMap[s.durum] = { durum: s.durum, siparis_sayisi: 0, toplam_tutar: 0 };
      durumMap[s.durum].siparis_sayisi++;
      durumMap[s.durum].toplam_tutar += calcToplamTutar(db, s.siparis_id);
    });
    return { kategoriCiro, eksikHammadde, musteriSadakat, teslimSureci: Object.values(durumMap) };
  }

  function jsonRes(data, status = 200) {
    return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
  }

  const origFetch = window.fetch.bind(window);
  window.fetch = async function (input, init = {}) {
    const rawUrl = typeof input === "string" ? input : input.url;
    const idx = rawUrl.indexOf("/api/");
    if (idx === -1) return origFetch(input, init);
    const url = rawUrl.slice(idx);

    const method = (init.method || "GET").toUpperCase();
    const body = init.body ? JSON.parse(init.body) : {};
    const db = loadDb();

    try {
      if (url === "/api/dashboard" && method === "GET") {
        const sipOzet = getSiparisOzetList(db);
        const kritikStoklar = db.malzemeler
          .filter(m => Number(m.stok_miktari) <= Number(m.kritik_stok))
          .map(m => ({ ...m, eksik_miktar: Math.round((Number(m.kritik_stok) - Number(m.stok_miktari)) * 100) / 100 }))
          .sort((a, b) => b.eksik_miktar - a.eksik_miktar);

        const aylikMap = {};
        db.siparisler.filter(s => s.durum !== "Iptal").forEach(s => {
          const ay = s.siparis_tarihi.slice(0, 7);
          db.siparisDetay.filter(d => d.siparis_id === s.siparis_id).forEach(d => {
            const u = db.urunler.find(x => x.urun_id === d.urun_id);
            const k = db.kategoriler.find(x => x.kategori_id === u?.kategori_id);
            const key = ay + "|" + (k?.kategori_adi || "Diğer");
            if (!aylikMap[key]) aylikMap[key] = { ay, kategori_adi: k?.kategori_adi || "Diğer", adet: 0, tutar: 0 };
            aylikMap[key].adet += Number(d.adet);
            aylikMap[key].tutar += Number(d.adet) * Number(d.birim_satis_fiyati);
          });
        });

        return jsonRes({
          kpi: {
            toplamMusteri: db.musteriler.length,
            aktifSiparis: db.siparisler.filter(s => ["Onay Bekliyor", "Malzeme Bekliyor", "Uretimde", "Hazir"].includes(s.durum)).length,
            toplamUrun: db.urunler.filter(u => u.aktif_mi).length,
            toplamMalzemeStok: db.malzemeler.reduce((a, b) => a + Number(b.stok_miktari), 0),
            toplamCiro: sipOzet.filter(s => s.durum !== "Iptal").reduce((a, b) => a + b.toplam_tutar, 0),
            kritikStokSayisi: kritikStoklar.length
          },
          kategoriCiro: buildKategoriCiro(db),
          sonSiparisler: [...sipOzet].sort((a, b) => b.siparis_tarihi.localeCompare(a.siparis_tarihi) || b.siparis_id - a.siparis_id).slice(0, 6),
          kritikStoklar,
          aylikKategori: Object.values(aylikMap).sort((a, b) => a.ay.localeCompare(b.ay) || a.kategori_adi.localeCompare(b.kategori_adi))
        });
      }

      if (url === "/api/musteriler" && method === "GET") {
        return jsonRes([...db.musteriler].sort((a, b) => b.musteri_id - a.musteri_id));
      }
      if (url === "/api/musteriler" && method === "POST") {
        if (!body.adSoyad || !body.telefon || !body.adres) return jsonRes({ hata: "Ad soyad, telefon ve adres zorunludur." }, 400);
        if (body.email && db.musteriler.some(m => (m.email || "").toLowerCase() === body.email.toLowerCase())) {
          return jsonRes({ hata: "Aynı e-posta adresi zaten kayıtlı." }, 400);
        }
        db.musteriler.push({ musteri_id: ++db.seq.musteri, ad_soyad: body.adSoyad, telefon: body.telefon, email: body.email, adres: body.adres, musteri_tipi: body.musteriTipi || "Bireysel" });
        saveDb(db);
        return jsonRes({ mesaj: "Müşteri eklendi." });
      }
      let m = url.match(/^\/api\/musteriler\/(\d+)$/);
      if (m && method === "PUT") {
        const id = Number(m[1]);
        const row = db.musteriler.find(x => x.musteri_id === id);
        if (!row) return jsonRes({ hata: "Müşteri bulunamadı." }, 404);
        row.ad_soyad = body.adSoyad; row.telefon = body.telefon; row.email = body.email; row.adres = body.adres; row.musteri_tipi = body.musteriTipi;
        saveDb(db);
        return jsonRes({ mesaj: "Müşteri güncellendi." });
      }
      if (m && method === "DELETE") {
        const id = Number(m[1]);
        if (db.siparisler.some(s => s.musteri_id === id) || db.kesifler.some(k => k.musteri_id === id)) {
          return jsonRes({ hata: "Bu kayıt başka tablolarla ilişkili olduğu için silinemedi." }, 400);
        }
        db.musteriler = db.musteriler.filter(x => x.musteri_id !== id);
        saveDb(db);
        return jsonRes({ mesaj: "Müşteri silindi." });
      }

      if (url === "/api/kategoriler" && method === "GET") return jsonRes(db.kategoriler);
      if (url === "/api/urunler" && method === "GET") {
        return jsonRes([...db.urunler].sort((a, b) => b.urun_id - a.urun_id).map(u => ({
          ...u,
          kategori_adi: db.kategoriler.find(k => k.kategori_id === u.kategori_id)?.kategori_adi || ""
        })));
      }
      if (url === "/api/urunler" && method === "POST") {
        if (!body.urunAdi) return jsonRes({ hata: "Ürün adı boş olamaz." }, 400);
        db.urunler.push({ urun_id: ++db.seq.urun, kategori_id: Number(body.kategoriId), urun_adi: body.urunAdi, taban_fiyat: Number(body.tabanFiyat), varsayilan_en: body.varsayilanEn, varsayilan_boy: body.varsayilanBoy, aktif_mi: true });
        saveDb(db);
        return jsonRes({ mesaj: "Ürün modeli eklendi." });
      }
      m = url.match(/^\/api\/urunler\/(\d+)$/);
      if (m && method === "DELETE") {
        const id = Number(m[1]);
        if (db.siparisDetay.some(d => d.urun_id === id)) return jsonRes({ hata: "Siparişlerde kullanılan ürün silinemez." }, 400);
        db.urunler = db.urunler.filter(u => u.urun_id !== id);
        db.receteler = db.receteler.filter(r => r.urun_id !== id);
        saveDb(db);
        return jsonRes({ mesaj: "Ürün silindi." });
      }

      if (url === "/api/receteler" && method === "GET") {
        return jsonRes(db.receteler.map(r => {
          const u = db.urunler.find(x => x.urun_id === r.urun_id);
          const mz = db.malzemeler.find(x => x.malzeme_id === r.malzeme_id);
          return { ...r, urun_adi: u?.urun_adi || "", malzeme_adi: mz?.malzeme_adi || "", birim: mz?.birim || "" };
        }));
      }
      if (url === "/api/receteler" && method === "POST") {
        if (db.receteler.some(r => r.urun_id === Number(body.urunId) && r.malzeme_id === Number(body.malzemeId))) {
          return jsonRes({ hata: "Bu ürün reçetesinde aynı malzeme zaten tanımlı." }, 400);
        }
        db.receteler.push({ model_malzeme_id: ++db.seq.recete, urun_id: Number(body.urunId), malzeme_id: Number(body.malzemeId), kullanilan_miktar: Number(body.kullanilanMiktar) });
        saveDb(db);
        return jsonRes({ mesaj: "Reçete kalemi eklendi." });
      }
      m = url.match(/^\/api\/receteler\/(\d+)$/);
      if (m && method === "DELETE") {
        const id = Number(m[1]);
        db.receteler = db.receteler.filter(r => r.model_malzeme_id !== id);
        saveDb(db);
        return jsonRes({ mesaj: "Reçete kalemi silindi." });
      }

      if (url === "/api/malzemeler" && method === "GET") return jsonRes(db.malzemeler);
      if (url === "/api/malzemeler" && method === "POST") {
        db.malzemeler.push({ malzeme_id: ++db.seq.malzeme, malzeme_adi: body.malzemeAdi, birim: body.birim, birim_fiyat: Number(body.birimFiyat), stok_miktari: Number(body.stokMiktari), kritik_stok: Number(body.kritikStok) });
        saveDb(db);
        return jsonRes({ mesaj: "Malzeme eklendi." });
      }
      m = url.match(/^\/api\/malzemeler\/(\d+)$/);
      if (m && method === "PUT") {
        const id = Number(m[1]);
        const row = db.malzemeler.find(x => x.malzeme_id === id);
        if (!row) return jsonRes({ hata: "Malzeme bulunamadı." }, 404);
        const eskiFiyat = Number(row.birim_fiyat);
        const yeniFiyat = Number(body.birimFiyat);
        if (eskiFiyat !== yeniFiyat) {
          db.fiyatGecmisi.unshift({ log_id: ++db.seq.log, malzeme_id: id, eski_fiyat: eskiFiyat, yeni_fiyat: yeniFiyat, degisiklik_tarihi: new Date().toISOString() });
        }
        row.malzeme_adi = body.malzemeAdi; row.birim = body.birim; row.birim_fiyat = yeniFiyat; row.stok_miktari = Number(body.stokMiktari); row.kritik_stok = Number(body.kritikStok);
        saveDb(db);
        return jsonRes({ mesaj: "Malzeme bilgileri güncellendi." });
      }
      if (m && method === "DELETE") {
        const id = Number(m[1]);
        if (db.siparisDetay.some(d => d.malzeme_id === id) || db.receteler.some(r => r.malzeme_id === id)) {
          return jsonRes({ hata: "Sipariş veya reçetede kullanılan malzeme silinemez." }, 400);
        }
        db.malzemeler = db.malzemeler.filter(x => x.malzeme_id !== id);
        saveDb(db);
        return jsonRes({ mesaj: "Malzeme silindi." });
      }

      if (url === "/api/fiyat-gecmisi" && method === "GET") {
        return jsonRes(db.fiyatGecmisi.map(f => ({
          ...f,
          malzeme_adi: db.malzemeler.find(x => x.malzeme_id === f.malzeme_id)?.malzeme_adi || ""
        })));
      }

      if (url === "/api/siparisler" && method === "GET") return jsonRes(getSiparisOzetList(db));
      if (url === "/api/siparisler" && method === "POST") {
        const id = ++db.seq.siparis;
        db.siparisler.push({ siparis_id: id, musteri_id: Number(body.musteriId), siparis_tarihi: new Date().toISOString(), teslim_tarihi: body.teslimTarihi, durum: "Onay Bekliyor" });
        saveDb(db);
        return jsonRes({ siparisId: id, mesaj: "Sipariş oluşturuldu. Şimdi Özel Ölçü & 3B Tasarım sekmesinden ürün ekleyebilirsiniz." });
      }
      m = url.match(/^\/api\/siparisler\/(\d+)\/onayla$/);
      if (m && method === "POST") {
        const id = Number(m[1]);
        const s = db.siparisler.find(x => x.siparis_id === id);
        if (!s) return jsonRes({ hata: "Sipariş bulunamadı." }, 404);
        const dets = db.siparisDetay.filter(d => d.siparis_id === id);
        if (!dets.length) return jsonRes({ hata: "Sipariş detayı olmadan onaylama yapılmaz." }, 400);

        const req = {};
        dets.forEach(sd => {
          const ana = Math.round(((Number(sd.ozel_en) * Number(sd.ozel_boy)) / 10000.0) * Number(sd.adet) * 100) / 100;
          req[sd.malzeme_id] = (req[sd.malzeme_id] || 0) + ana;
          db.receteler.filter(mm => mm.urun_id === sd.urun_id && mm.malzeme_id !== sd.malzeme_id).forEach(mm => {
            req[mm.malzeme_id] = (req[mm.malzeme_id] || 0) + Number(mm.kullanilan_miktar) * Number(sd.adet);
          });
        });

        for (const [mid, miktar] of Object.entries(req)) {
          const mz = db.malzemeler.find(x => x.malzeme_id === Number(mid));
          if (mz && Number(mz.stok_miktari) < miktar) {
            s.durum = "Malzeme Bekliyor";
            saveDb(db);
            return jsonRes({ hata: `Stok yetersiz (${mz.malzeme_adi}). Sipariş "Malzeme Bekliyor" durumuna alındı.` }, 400);
          }
        }
        for (const [mid, miktar] of Object.entries(req)) {
          const mz = db.malzemeler.find(x => x.malzeme_id === Number(mid));
          if (mz) mz.stok_miktari = Math.round((Number(mz.stok_miktari) - miktar) * 100) / 100;
        }
        s.durum = "Uretimde";
        saveDb(db);
        return jsonRes({ mesaj: "Sipariş onaylandı, malzemeler stoktan düşüldü ve üretim başlatıldı." });
      }
      m = url.match(/^\/api\/siparisler\/(\d+)\/durum$/);
      if (m && method === "PUT") {
        const id = Number(m[1]);
        const s = db.siparisler.find(x => x.siparis_id === id);
        if (!s) return jsonRes({ hata: "Sipariş bulunamadı." }, 404);
        if (body.yeniDurum === "Iptal" && ["Uretimde", "Hazir"].includes(s.durum) && body.rol !== "Yönetici") {
          return jsonRes({ hata: "Üretim aşamasındaki sipariş yalnızca Yönetici onayıyla iptal edilebilir." }, 400);
        }
        if (body.yeniDurum === "Hazir" && s.durum !== "Uretimde") return jsonRes({ hata: "Sipariş Hazır olmadan önce Üretimde olmalıdır." }, 400);
        if (body.yeniDurum === "Teslim Edildi" && s.durum !== "Hazir") return jsonRes({ hata: "Sipariş Teslim Edildi olmadan önce Hazır olmalıdır." }, 400);
        s.durum = body.yeniDurum;
        saveDb(db);
        return jsonRes({ mesaj: "Sipariş durumu güncellendi." });
      }
      m = url.match(/^\/api\/siparisler\/(\d+)$/);
      if (m && method === "DELETE") {
        const id = Number(m[1]);
        db.siparisler = db.siparisler.filter(x => x.siparis_id !== id);
        db.siparisDetay = db.siparisDetay.filter(x => x.siparis_id !== id);
        saveDb(db);
        return jsonRes({ mesaj: "Sipariş silindi." });
      }

      if (url === "/api/siparis-detay" && method === "GET") {
        return jsonRes([...db.siparisDetay].sort((a, b) => b.detay_id - a.detay_id).map(sd => {
          const s = db.siparisler.find(x => x.siparis_id === sd.siparis_id);
          const ms = db.musteriler.find(x => x.musteri_id === s?.musteri_id);
          const u = db.urunler.find(x => x.urun_id === sd.urun_id);
          const k = db.kategoriler.find(x => x.kategori_id === u?.kategori_id);
          const mz = db.malzemeler.find(x => x.malzeme_id === sd.malzeme_id);
          return {
            ...sd,
            musteri_id: s?.musteri_id,
            urun_adi: u?.urun_adi || "",
            kategori_adi: k?.kategori_adi || "",
            malzeme_adi: mz?.malzeme_adi || "",
            musteri_adi: ms?.ad_soyad || "",
            siparis_durumu: s?.durum || "",
            satir_toplam: Number(sd.adet) * Number(sd.birim_satis_fiyati)
          };
        }));
      }
      if (url === "/api/siparis-detay/hesapla" && method === "POST") {
        return jsonRes({ hesaplananBirimFiyat: calcBirimFiyat(db, body) });
      }
      if (url === "/api/siparis-detay" && method === "POST") {
        const s = db.siparisler.find(x => x.siparis_id === Number(body.siparisId));
        if (!s) return jsonRes({ hata: "Sipariş bulunamadı." }, 404);
        if (["Uretimde", "Hazir", "Teslim Edildi"].includes(s.durum)) {
          return jsonRes({ hata: "Üretimde veya tamamlanmış siparişlerin tasarım/ölçü detayları değiştirilemez." }, 400);
        }
        const birimFiyat = calcBirimFiyat(db, body);
        db.siparisDetay.push({
          detay_id: ++db.seq.detay,
          siparis_id: Number(body.siparisId),
          urun_id: Number(body.urunId),
          malzeme_id: Number(body.malzemeId),
          ozel_en: Number(body.ozelEn),
          ozel_boy: Number(body.ozelBoy),
          ozel_derinlik: body.ozelDerinlik != null ? Number(body.ozelDerinlik) : null,
          adet: Number(body.adet),
          birim_satis_fiyati: birimFiyat,
          ozel_not: body.ozelNot || null
        });
        saveDb(db);
        return jsonRes({ birimFiyat, mesaj: "Ürün siparişe eklendi ve toplam tutar güncellendi." });
      }
      m = url.match(/^\/api\/siparis-detay\/(\d+)$/);
      if (m && method === "DELETE") {
        const id = Number(m[1]);
        const det = db.siparisDetay.find(x => x.detay_id === id);
        const s = db.siparisler.find(x => x.siparis_id === det?.siparis_id);
        if (s && ["Uretimde", "Hazir", "Teslim Edildi"].includes(s.durum)) {
          return jsonRes({ hata: "Üretimde veya tamamlanmış siparişlerin tasarım/ölçü detayları değiştirilemez." }, 400);
        }
        db.siparisDetay = db.siparisDetay.filter(x => x.detay_id !== id);
        saveDb(db);
        return jsonRes({ mesaj: "Sipariş detayı silindi ve sipariş toplamı güncellendi." });
      }

      if (url === "/api/kesifler" && method === "GET") {
        return jsonRes([...db.kesifler].sort((a, b) => b.randevu_tarihi.localeCompare(a.randevu_tarihi)).map(k => {
          const ms = db.musteriler.find(x => x.musteri_id === k.musteri_id);
          return { ...k, ad_soyad: ms?.ad_soyad || "", telefon: ms?.telefon || "" };
        }));
      }
      if (url === "/api/kesifler" && method === "POST") {
        if (!body.randevuTarihi || !body.kesifAdresi) return jsonRes({ hata: "Randevu tarihi ve adres zorunludur." }, 400);
        if (db.kesifler.some(k => k.durum === "Planlandi" && k.randevu_tarihi.slice(0, 16) === body.randevuTarihi.slice(0, 16))) {
          return jsonRes({ hata: "Bu tarih ve saat diliminde zaten aktif bir keşif randevusu bulunuyor." }, 400);
        }
        db.kesifler.push({ randevu_id: ++db.seq.kesif, musteri_id: Number(body.musteriId), randevu_tarihi: body.randevuTarihi, kesif_adresi: body.kesifAdresi, durum: "Planlandi" });
        saveDb(db);
        return jsonRes({ mesaj: "Keşif randevusu planlandı." });
      }
      m = url.match(/^\/api\/kesifler\/(\d+)\/durum$/);
      if (m && method === "PUT") {
        const id = Number(m[1]);
        const k = db.kesifler.find(x => x.randevu_id === id);
        if (k) k.durum = body.durum;
        saveDb(db);
        return jsonRes({ mesaj: "Keşif randevu durumu güncellendi." });
      }
      m = url.match(/^\/api\/kesifler\/(\d+)$/);
      if (m && method === "DELETE") {
        const id = Number(m[1]);
        db.kesifler = db.kesifler.filter(x => x.randevu_id !== id);
        saveDb(db);
        return jsonRes({ mesaj: "Randevu silindi." });
      }

      if (url === "/api/raporlar/ozet" && method === "GET") {
        return jsonRes(buildReports(db));
      }

      return jsonRes({ hata: "Bilinmeyen istek." }, 404);
    } catch (err) {
      return jsonRes({ hata: err.message || "İşlem başarısız." }, 400);
    }
  };
})();
