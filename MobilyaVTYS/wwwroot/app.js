const state = {
  role: "Yönetici",
  activeCustomerId: null,
  musteriler: [],
  kategoriler: [],
  urunler: [],
  malzemeler: [],
  receteler: [],
  siparisler: [],
  siparisDetaylar: [],
  fiyatGecmisi: [],
  kesifler: []
};

const roleConfigs = {
  "Yönetici": {
    allowed: ["dashboard", "musteri-siparis", "siparis-detay", "urun-kategori", "malzeme-fiyat", "kesif", "raporlar"],
    defaultView: "dashboard",
    topBadge: "Yönetici Görünümü",
    titles: {
      "dashboard": "Genel Yönetim Paneli",
      "musteri-siparis": "Müşteriler & Siparişler",
      "siparis-detay": "Özel Ölçü & 3B Sanal Showroom",
      "urun-kategori": "Ürünler, Kategoriler & Reçeteler",
      "malzeme-fiyat": "Malzeme Stokları & Fiyat Geçmişi",
      "kesif": "Yerinde Keşif Randevuları",
      "raporlar": "Raporlar & Analiz"
    },
    nav: {
      siparis: ["Müşteriler & Siparişler", "Müşteri ve sipariş yönetimi"],
      detay: ["Özel Ölçü & 3B Tasarım", "3B showroom ve fiyat teklifi"],
      urun: ["Ürünler & Reçeteler", "Katalog ve malzeme reçetesi"],
      malzeme: ["Malzeme & Stok", "Depo stok ve fiyat geçmişi"],
      kesif: ["Keşif Randevuları", "Yerinde ölçü planlama"]
    }
  },
  "Usta": {
    allowed: ["musteri-siparis", "siparis-detay", "urun-kategori", "malzeme-fiyat", "kesif"],
    defaultView: "musteri-siparis",
    topBadge: "Üretim Ekibi (Usta)",
    titles: {
      "musteri-siparis": "Üretim İş Emirleri",
      "siparis-detay": "3B Ölçü & Tasarım İnceleme",
      "urun-kategori": "Ürün Modelleri & Malzeme Reçeteleri",
      "malzeme-fiyat": "Atölye Stok Durumu",
      "kesif": "Yerinde Keşif Programı"
    },
    nav: {
      siparis: ["Üretim İş Emirleri", "Aktif sipariş ve aşama takibi"],
      detay: ["3B Ölçü İnceleme", "Ölçü ve tasarım notları"],
      urun: ["Ürün Reçeteleri", "Standart malzeme miktarları"],
      malzeme: ["Atölye Stok Durumu", "Depo stok ve kritik uyarılar"],
      kesif: ["Keşif Programı", "Ölçü alınacak randevular"]
    }
  },
  "Müşteri": {
    allowed: ["siparis-detay", "musteri-siparis", "kesif"],
    defaultView: "siparis-detay",
    topBadge: "Müşteri Portalı",
    titles: {
      "siparis-detay": "Özel Ölçü & 3B Tasarım Showroom",
      "musteri-siparis": "Siparişlerim & Üretim Takibi",
      "kesif": "Keşif Randevusu Taleplerim"
    },
    nav: {
      siparis: ["Siparişlerim & Takip", "Sipariş durumu ve yeni talep"],
      detay: ["Özel Ölçü & 3B Tasarım", "3B önizleme ve fiyat teklifi"],
      kesif: ["Keşif Randevusu Talebi", "Yerinde ölçü randevuları"]
    }
  }
};

const roleHints = {
  "Yönetici": "Tam yetki: Onay, fiyat, iptal, stok ve raporlama.",
  "Usta": "Üretim görünümü: İş emirleri, reçete ve stok takibi. Finansal bilgiler gizli.",
  "Müşteri": "Müşteri görünümü: 3B tasarım, fiyat teklifi, kendi sipariş ve keşif takibi."
};

function showToast(msg, ok = true) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.className = "toast " + (ok ? "ok" : "err");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => { el.className = "toast"; }, 3800);
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.hata || data.mesaj || "İşlem başarısız.");
  }
  return data;
}

function formatMoney(v) {
  const num = Number(v || 0);
  return "₺" + num.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDate(d) {
  if (!d) return "-";
  return new Date(d).toLocaleDateString("tr-TR");
}

function formatDateTime(d) {
  if (!d) return "-";
  return new Date(d).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" });
}

function statusBadge(durum) {
  const map = {
    "Onay Bekliyor": "badge-wait",
    "Malzeme Bekliyor": "badge-stock",
    "Uretimde": "badge-prod",
    "Hazir": "badge-ready",
    "Teslim Edildi": "badge-done",
    "Iptal": "badge-cancel",
    "Planlandi": "badge-prod",
    "Tamamlandi": "badge-done"
  };
  return `<span class="badge ${map[durum] || "badge-wait"}">${durum}</span>`;
}

function getActiveView() {
  const activeBtn = document.querySelector(".nav-btn.active");
  return activeBtn ? activeBtn.dataset.view : "dashboard";
}

function setVisible(id, visible) {
  const el = document.getElementById(id);
  if (el) el.style.display = visible ? "" : "none";
}

function setColVisible(cls, visible) {
  document.querySelectorAll("." + cls).forEach(el => {
    el.style.display = visible ? "" : "none";
  });
}

function switchView(name) {
  const cfg = roleConfigs[state.role] || roleConfigs["Yönetici"];
  const target = cfg.allowed.includes(name) ? name : cfg.defaultView;
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.view === target));
  document.querySelectorAll(".view-section").forEach(s => s.classList.toggle("active", s.id === "view-" + target));
  document.getElementById("pageTitle").textContent = cfg.titles[target] || "Mobilya Atölye";
  if (target === "raporlar") loadIsRaporlari();
}

function applyRoleUI(switchToDefault = false) {
  const cfg = roleConfigs[state.role] || roleConfigs["Yönetici"];
  const isYonetici = state.role === "Yönetici";
  const isUsta = state.role === "Usta";
  const isMusteri = state.role === "Müşteri";

  // Sol menu gorunurlugu ve basliklari
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.style.display = cfg.allowed.includes(btn.dataset.view) ? "" : "none";
  });
  if (cfg.nav.siparis) {
    document.getElementById("navLabelSiparis").textContent = cfg.nav.siparis[0];
    document.getElementById("navSubSiparis").textContent = cfg.nav.siparis[1];
  }
  if (cfg.nav.detay) {
    document.getElementById("navLabelDetay").textContent = cfg.nav.detay[0];
    document.getElementById("navSubDetay").textContent = cfg.nav.detay[1];
  }
  if (cfg.nav.urun) {
    document.getElementById("navLabelUrun").textContent = cfg.nav.urun[0];
    document.getElementById("navSubUrun").textContent = cfg.nav.urun[1];
  }
  if (cfg.nav.malzeme) {
    document.getElementById("navLabelMalzeme").textContent = cfg.nav.malzeme[0];
    document.getElementById("navSubMalzeme").textContent = cfg.nav.malzeme[1];
  }
  if (cfg.nav.kesif) {
    document.getElementById("navLabelKesif").textContent = cfg.nav.kesif[0];
    document.getElementById("navSubKesif").textContent = cfg.nav.kesif[1];
  }

  // Ust bar & Musteri Hesabi secici
  setVisible("btnKritikBadge", !isMusteri);
  setVisible("customerAccountBox", isMusteri);
  document.getElementById("roleBadgeTop").textContent = cfg.topBadge;

  // 2. Musteriler & Siparisler
  setVisible("musteriSiparisLeftCol", !isUsta);
  setVisible("cardMusteriKayit", isYonetici);
  setVisible("cardMusteriListesi", isYonetici);
  setVisible("sMusteriGroup", isYonetici);
  document.getElementById("musteriSiparisGrid").classList.toggle("single-col", isUsta);
  document.getElementById("siparisCardTitle").textContent = isUsta
    ? "Üretim İş Emirleri"
    : isMusteri ? "Siparişlerim" : "Siparişler ve Üretim Takibi";
  setColVisible("col-sip-musteri", !isMusteri);
  setColVisible("col-sip-tutar", !isUsta);

  // 3. Siparis Detay & 3B
  setVisible("priceBannerBox", !isUsta);
  setVisible("detayActionRow", !isUsta);
  setVisible("ustaDetayNot", isUsta);
  setColVisible("col-detay-musteri", !isMusteri);
  setColVisible("col-detay-fiyat", !isUsta);
  setColVisible("col-detay-toplam", !isUsta);
  setColVisible("col-detay-islem", !isUsta);

  // 4. Urunler & Receteler
  setVisible("urunAdminForms", isYonetici);
  setColVisible("col-urun-fiyat", isYonetici);
  setColVisible("col-urun-sil", isYonetici);
  setColVisible("col-recete-sil", isYonetici);

  // 5. Malzeme & Stok
  setVisible("cardFiyatGecmisi", isYonetici);
  setVisible("malzFiyatGroup", isYonetici);
  setVisible("malzKritikGroup", isYonetici);
  setVisible("malzemeHelperText", isYonetici);
  setColVisible("col-malz-fiyat", isYonetici);
  const editingMalz = Boolean(document.getElementById("editMalzemeId").value);
  const showMalzCard = isYonetici || (isUsta && editingMalz);
  setVisible("cardMalzemeForm", showMalzCard);
  document.getElementById("malzemeGrid").classList.toggle("single-col", !showMalzCard);
  document.getElementById("malzAdi").disabled = isUsta;
  document.getElementById("malzBirim").disabled = isUsta;
  document.getElementById("btnSaveMalzeme").textContent = isUsta ? "Stok Miktarını Güncelle" : "Malzeme Kaydet";

  // 6. Kesif Randevulari
  setVisible("cardKesifForm", !isUsta);
  setVisible("kMusteriGroup", isYonetici);
  document.getElementById("kesifGrid").classList.toggle("single-col", isUsta);
  document.getElementById("kesifFormTitle").textContent = isMusteri ? "Keşif Randevusu Talebi Oluştur" : "Keşif Randevusu Planla";
  setColVisible("col-kesif-musteri", !isMusteri);
  setColVisible("col-kesif-tel", !isMusteri);

  if (switchToDefault || !cfg.allowed.includes(getActiveView())) {
    switchView(cfg.defaultView);
  } else {
    switchView(getActiveView());
  }
}

document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => switchView(btn.dataset.view));
});

document.getElementById("roleSelect").addEventListener("change", (e) => {
  state.role = e.target.value;
  document.getElementById("roleHint").textContent = roleHints[state.role] || "";
  resetMalzemeForm();
  applyRoleUI(true);
  populateSelects();
  renderAll();
  showToast(`Aktif rol "${state.role}" olarak değiştirildi.`);
});

document.getElementById("activeCustomerSelect").addEventListener("change", (e) => {
  state.activeCustomerId = Number(e.target.value);
  populateSelects();
  renderAll();
  const c = state.musteriler.find(m => m.musteri_id === state.activeCustomerId);
  if (c) showToast(`Müşteri hesabı: ${c.ad_soyad}`);
});

async function loadAllData() {
  try {
    const [dash, musteriler, kategoriler, urunler, malzemeler, receteler, siparisler, siparisDetaylar, fiyatGecmisi, kesifler] =
      await Promise.all([
        api("/api/dashboard"),
        api("/api/musteriler"),
        api("/api/kategoriler"),
        api("/api/urunler"),
        api("/api/malzemeler"),
        api("/api/receteler"),
        api("/api/siparisler"),
        api("/api/siparis-detay"),
        api("/api/fiyat-gecmisi"),
        api("/api/kesifler")
      ]);

    state.musteriler = musteriler;
    state.kategoriler = kategoriler;
    state.urunler = urunler;
    state.malzemeler = malzemeler;
    state.receteler = receteler;
    state.siparisler = siparisler;
    state.siparisDetaylar = siparisDetaylar;
    state.fiyatGecmisi = fiyatGecmisi;
    state.kesifler = kesifler;

    renderDashboard(dash);
    applyRoleUI(false);
    populateSelects();
    renderAll();
  } catch (err) {
    showToast(err.message, false);
  }
}

function renderAll() {
  renderSiparisTable();
  renderMusteriTable();
  renderSiparisDetayTable();
  renderUrunReceteTables();
  renderMalzemeTables();
  renderKesifTable();
  draw3D();
}

function renderDashboard(dash) {
  const k = dash.kpi || {};
  document.getElementById("kpiMusteri").textContent = k.toplamMusteri ?? 0;
  document.getElementById("kpiAktif").textContent = k.aktifSiparis ?? 0;
  document.getElementById("kpiUrun").textContent = k.toplamUrun ?? 0;
  document.getElementById("kpiStok").textContent = Number(k.toplamMalzemeStok ?? 0).toLocaleString("tr-TR");
  document.getElementById("kpiCiro").textContent = formatMoney(k.toplamCiro ?? 0);
  document.getElementById("kritikCount").textContent = k.kritikStokSayisi ?? 0;

  // Son Siparisler
  document.getElementById("dashSonSiparisler").innerHTML = (dash.sonSiparisler || []).map(s => `
    <tr>
      <td>#${s.siparis_id}</td>
      <td>${s.ad_soyad}</td>
      <td>${formatDate(s.siparis_tarihi)}</td>
      <td>${formatMoney(s.toplam_tutar)}</td>
      <td>${statusBadge(s.durum)}</td>
    </tr>
  `).join("");

  // Kritik Stoklar
  const kritik = dash.kritikStoklar || [];
  document.getElementById("dashKritikTablo").innerHTML = kritik.length
    ? kritik.map(m => `
      <tr>
        <td><strong>${m.malzeme_adi}</strong></td>
        <td>${m.birim}</td>
        <td>${m.stok_miktari}</td>
        <td>${m.kritik_stok}</td>
        <td style="color:#dc2626;font-weight:700;">${m.eksik_miktar}</td>
        <td><span class="badge badge-stock">Kritik Stok Uyarısı</span></td>
      </tr>`).join("")
    : `<tr><td colspan="6" style="color:#15803d;">Tüm malzemeler kritik stok sınırının üzerinde.</td></tr>`;

  // Aylik Kategori Bar Chart
  const colors = { "Kapı": "#3b82f6", "Dolap": "#e67e22", "Mutfak Dolabı": "#10b981", "Pencere": "#8b5cf6" };
  const grouped = {};
  (dash.aylikKategori || []).forEach(r => {
    if (!grouped[r.ay]) grouped[r.ay] = { total: 0, items: [] };
    const val = Number(r.tutar || 0);
    grouped[r.ay].total += val;
    grouped[r.ay].items.push({ kat: r.kategori_adi, val });
  });
  const months = Object.keys(grouped);
  const maxVal = Math.max(1, ...months.map(m => grouped[m].total));

  document.getElementById("dashboardChart").innerHTML = months.map(ay => {
    const segs = grouped[ay].items.map(it => {
      const pct = Math.max(8, Math.round((it.val / maxVal) * 165));
      return `<div class="bar-seg" title="${it.kat}: ${formatMoney(it.val)}" style="height:${pct}px;background:${colors[it.kat] || "#64748b"};"></div>`;
    }).join("");
    return `
      <div class="chart-col">
        <div style="font-size:10.5px;font-weight:600;color:#475569;">${formatMoney(grouped[ay].total)}</div>
        <div class="bar-stack">${segs}</div>
        <div style="font-size:11px;color:#64748b;font-weight:600;">${ay}</div>
      </div>
    `;
  }).join("");

  document.getElementById("chartLegend").innerHTML = Object.entries(colors).map(([kName, c]) =>
    `<span><span class="legend-dot" style="background:${c};"></span>${kName}</span>`
  ).join("");
}

function getScopedSiparisler() {
  if (state.role === "Müşteri") {
    return state.siparisler.filter(s => s.musteri_id === state.activeCustomerId);
  }
  if (state.role === "Usta") {
    return state.siparisler.filter(s => s.durum === "Uretimde" || s.durum === "Hazir" || s.durum === "Teslim Edildi");
  }
  return state.siparisler;
}

function populateSelects() {
  const prevSiparis = document.getElementById("sdSiparisId").value;
  const musteriOpts = state.musteriler.map(m => `<option value="${m.musteri_id}">${m.ad_soyad} (${m.musteri_tipi})</option>`).join("");
  document.getElementById("sMusteriId").innerHTML = musteriOpts;
  document.getElementById("kMusteriId").innerHTML = musteriOpts;
  document.getElementById("activeCustomerSelect").innerHTML = musteriOpts;
  if (!state.activeCustomerId && state.musteriler.length > 0) {
    state.activeCustomerId = state.musteriler[0].musteri_id;
  }
  if (state.activeCustomerId) {
    document.getElementById("activeCustomerSelect").value = String(state.activeCustomerId);
  }

  const scopedSiparisler = getScopedSiparisler();
  const siparisOpts = scopedSiparisler.length
    ? scopedSiparisler.map(s => `<option value="${s.siparis_id}">#${s.siparis_id} - ${s.ad_soyad} [${s.durum}]</option>`).join("")
    : `<option value="">Kayıtlı sipariş yok</option>`;
  document.getElementById("sdSiparisId").innerHTML = siparisOpts;
  if (prevSiparis && scopedSiparisler.some(s => String(s.siparis_id) === prevSiparis)) {
    document.getElementById("sdSiparisId").value = prevSiparis;
  }

  const urunOpts = state.urunler.map(u => `<option value="${u.urun_id}">${u.urun_adi} (${u.kategori_adi})</option>`).join("");
  document.getElementById("sdUrunId").innerHTML = urunOpts;
  document.getElementById("rUrunId").innerHTML = urunOpts;

  const yuzeyMalzemeler = state.malzemeler.filter(m => m.birim !== "adet");
  const sdMalzList = yuzeyMalzemeler.length ? yuzeyMalzemeler : state.malzemeler;
  const sdMalzOpts = sdMalzList.map(m => `<option value="${m.malzeme_id}">${m.malzeme_adi}${state.role === "Usta" ? "" : ` (${formatMoney(m.birim_fiyat)}/${m.birim})`}</option>`).join("");
  const allMalzOpts = state.malzemeler.map(m => `<option value="${m.malzeme_id}">${m.malzeme_adi}${state.role === "Usta" ? "" : ` (${formatMoney(m.birim_fiyat)}/${m.birim})`}</option>`).join("");
  document.getElementById("sdMalzemeId").innerHTML = sdMalzOpts;
  document.getElementById("rMalzemeId").innerHTML = allMalzOpts;

  const katOpts = state.kategoriler.map(k => `<option value="${k.kategori_id}">${k.kategori_adi}</option>`).join("");
  document.getElementById("uKategoriId").innerHTML = katOpts;

  if (!window.__initOlcuDone) {
    window.__initOlcuDone = true;
    onSiparisSecChanged();
  } else {
    onSiparisSecChanged();
  }
}

// MUSTERILER
function renderMusteriTable() {
  const q = (document.getElementById("musteriSearch").value || "").toLowerCase();
  const rows = state.musteriler.filter(m =>
    m.ad_soyad.toLowerCase().includes(q) || (m.telefon || "").includes(q));

  document.getElementById("musteriBody").innerHTML = rows.map(m => `
    <tr>
      <td>${m.musteri_id}</td>
      <td><strong>${m.ad_soyad}</strong></td>
      <td>${m.telefon}</td>
      <td>${m.musteri_tipi}</td>
      <td>${m.adres}</td>
      <td>
        <button class="btn btn-outline btn-sm" onclick="editMusteri(${m.musteri_id})">Düzenle</button>
        <button class="btn btn-danger btn-sm" ${state.role !== "Yönetici" ? "disabled" : ""} onclick="deleteMusteri(${m.musteri_id})">Sil</button>
      </td>
    </tr>
  `).join("");
}

function editMusteri(id) {
  const m = state.musteriler.find(x => x.musteri_id === id);
  if (!m) return;
  document.getElementById("editMusteriId").value = m.musteri_id;
  document.getElementById("mAdSoyad").value = m.ad_soyad;
  document.getElementById("mTelefon").value = m.telefon;
  document.getElementById("mEmail").value = m.email || "";
  document.getElementById("mAdres").value = m.adres;
  document.getElementById("mTipi").value = m.musteri_tipi;
  document.getElementById("musteriFormTitle").textContent = `Müşteri Düzenle (#${m.musteri_id})`;
}

function resetMusteriForm() {
  document.getElementById("editMusteriId").value = "";
  document.getElementById("mAdSoyad").value = "";
  document.getElementById("mTelefon").value = "";
  document.getElementById("mEmail").value = "";
  document.getElementById("mAdres").value = "";
  document.getElementById("mTipi").value = "Bireysel";
  document.getElementById("musteriFormTitle").textContent = "Yeni Müşteri Kaydı";
}

async function saveMusteri() {
  const id = document.getElementById("editMusteriId").value;
  const payload = {
    adSoyad: document.getElementById("mAdSoyad").value.trim(),
    telefon: document.getElementById("mTelefon").value.trim(),
    email: document.getElementById("mEmail").value.trim() || null,
    adres: document.getElementById("mAdres").value.trim(),
    musteriTipi: document.getElementById("mTipi").value
  };
  try {
    const res = id
      ? await api(`/api/musteriler/${id}`, { method: "PUT", body: JSON.stringify(payload) })
      : await api("/api/musteriler", { method: "POST", body: JSON.stringify(payload) });
    showToast(res.mesaj);
    resetMusteriForm();
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

async function deleteMusteri(id) {
  try {
    const res = await api(`/api/musteriler/${id}`, { method: "DELETE" });
    showToast(res.mesaj);
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

// SIPARISLER
function renderSiparisTable() {
  const q = (document.getElementById("siparisSearch").value || "").toLowerCase();
  const rows = getScopedSiparisler().filter(s =>
    s.ad_soyad.toLowerCase().includes(q) || String(s.siparis_id).includes(q));

  const isYonetici = state.role === "Yönetici";
  const isUsta = state.role === "Usta";
  const isMusteri = state.role === "Müşteri";

  document.getElementById("siparisBody").innerHTML = rows.length ? rows.map(s => {
    const canApprove = isYonetici && (s.durum === "Onay Bekliyor" || s.durum === "Malzeme Bekliyor");
    const canHazir = (isYonetici || isUsta) && s.durum === "Uretimde";
    const canTeslim = (isYonetici || isUsta) && s.durum === "Hazir";
    const canCancel = s.durum !== "Teslim Edildi" && s.durum !== "Iptal" && (isYonetici || (isMusteri && s.durum === "Onay Bekliyor"));

    return `
      <tr>
        <td><strong>#${s.siparis_id}</strong></td>
        <td style="${isMusteri ? "display:none;" : ""}">${s.ad_soyad}</td>
        <td>${formatDate(s.siparis_tarihi)} / ${formatDate(s.teslim_tarihi)}</td>
        <td>${s.kalem_sayisi} kalem</td>
        <td style="${isUsta ? "display:none;" : ""}"><strong>${formatMoney(s.toplam_tutar)}</strong></td>
        <td>${statusBadge(s.durum)}</td>
        <td style="display:flex;gap:4px;flex-wrap:wrap;">
          ${canApprove ? `<button class="btn btn-success btn-sm" onclick="onaylaSiparis(${s.siparis_id})">Onayla &amp; Stok Düş</button>` : ""}
          ${canHazir ? `<button class="btn btn-primary btn-sm" onclick="durumDegistir(${s.siparis_id}, 'Hazir')">Hazır Yap</button>` : ""}
          ${canTeslim ? `<button class="btn btn-accent btn-sm" onclick="durumDegistir(${s.siparis_id}, 'Teslim Edildi')">Teslim Et</button>` : ""}
          ${canCancel ? `<button class="btn btn-outline btn-sm" onclick="durumDegistir(${s.siparis_id}, 'Iptal')">İptal</button>` : ""}
          ${isUsta ? `<button class="btn btn-outline btn-sm" onclick="inceleSiparis3D(${s.siparis_id})">3B / Ölçü</button>` : ""}
          ${isYonetici ? `<button class="btn btn-danger btn-sm" onclick="deleteSiparis(${s.siparis_id})">Sil</button>` : ""}
        </td>
      </tr>`;
  }).join("") : `<tr><td colspan="7" style="color:#64748b;">Gösterilecek sipariş bulunamadı.</td></tr>`;
}

function inceleSiparis3D(siparisId) {
  switchView("siparis-detay");
  const sel = document.getElementById("sdSiparisId");
  sel.value = String(siparisId);
  onSiparisSecChanged();
}

async function createSiparis() {
  const musteriId = state.role === "Müşteri"
    ? state.activeCustomerId
    : Number(document.getElementById("sMusteriId").value);
  try {
    const res = await api("/api/siparisler", {
      method: "POST",
      body: JSON.stringify({
        musteriId,
        teslimTarihi: document.getElementById("sTeslimTarihi").value || null,
        durum: "Onay Bekliyor"
      })
    });
    showToast(res.mesaj);
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

async function onaylaSiparis(id) {
  try {
    const res = await api(`/api/siparisler/${id}/onayla`, { method: "POST" });
    showToast(res.mesaj);
    await loadAllData();
  } catch (err) {
    showToast(err.message, false);
    await loadAllData();
  }
}

async function durumDegistir(id, yeniDurum) {
  try {
    const res = await api(`/api/siparisler/${id}/durum`, {
      method: "PUT",
      body: JSON.stringify({ yeniDurum, rol: state.role })
    });
    showToast(res.mesaj);
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

async function deleteSiparis(id) {
  try {
    const res = await api(`/api/siparisler/${id}`, { method: "DELETE" });
    showToast(res.mesaj);
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

// SIPARIS DETAY & 3B
const cam3d = {
  yaw: 0.55,
  pitch: 0.28,
  zoom: 1.0,
  dragging: false,
  lastX: 0,
  lastY: 0,
  autoSpin: false,
  rafId: null
};

const desenLabels = {
  "duz": "Düz / Mat",
  "damar-dikey": "Ahşap Damarlı (Dikey)",
  "damar-yatay": "Ahşap Damarlı (Yatay)",
  "citali": "Çıtalı / Oluklu",
  "parlak": "Parlak Lake"
};

function hexToRgb(hex) {
  const h = (hex || "#d8b488").replace("#", "");
  if (h.length !== 6) return [216, 180, 136];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function getMaterialPreset(malzName) {
  const m = (malzName || "").toLowerCase();
  if (m.includes("ceviz")) return { color: "#8d5b3c", desen: "damar-dikey" };
  if (m.includes("meşe")) return { color: "#c8965d", desen: "damar-dikey" };
  if (m.includes("lake") || m.includes("beyaz")) return { color: "#f1f5f9", desen: "parlak" };
  if (m.includes("mdf")) return { color: "#e7dcc8", desen: "duz" };
  if (m.includes("alüminyum") || m.includes("menteşe")) return { color: "#94a3b8", desen: "duz" };
  return { color: "#d8b488", desen: "damar-dikey" };
}

function setColor3D(hex, skipDraw = false) {
  const input = document.getElementById("sdRenk");
  const label = document.getElementById("sdRenkLabel");
  if (input) input.value = hex;
  if (label) label.textContent = hex.toUpperCase();
  document.querySelectorAll(".swatch-btn").forEach(b => {
    b.classList.toggle("active", (b.dataset.color || "").toLowerCase() === hex.toLowerCase());
  });
  if (!skipDraw) draw3D();
}

function onColorPickerInput() {
  const hex = document.getElementById("sdRenk").value;
  setColor3D(hex);
}

function applyMaterialPreset(malzId, skipDraw = false) {
  const malz = state.malzemeler.find(m => m.malzeme_id === Number(malzId));
  const preset = getMaterialPreset(malz?.malzeme_adi);
  setColor3D(preset.color, true);
  const desenSel = document.getElementById("sdDesen");
  if (desenSel) desenSel.value = preset.desen;
  if (!skipDraw) draw3D();
}

function onMalzemeChanged() {
  applyMaterialPreset(document.getElementById("sdMalzemeId").value, true);
  onUrunOrOlcuChange();
}

function onUrunChanged() {
  const urunId = Number(document.getElementById("sdUrunId").value);
  const urun = state.urunler.find(u => u.urun_id === urunId);
  if (urun) {
    if (urun.varsayilan_en) document.getElementById("sdEn").value = urun.varsayilan_en;
    if (urun.varsayilan_boy) document.getElementById("sdBoy").value = urun.varsayilan_boy;
    const kat = (urun.kategori_adi || "").toLowerCase();
    if (kat.includes("kapı")) document.getElementById("sdDerinlik").value = 6;
    else if (kat.includes("pencere")) document.getElementById("sdDerinlik").value = 12;
    else if (kat.includes("mutfak")) document.getElementById("sdDerinlik").value = 65;
    else document.getElementById("sdDerinlik").value = 60;
  }
  onUrunOrOlcuChange();
}

function onUrunOrOlcuChange() {
  draw3D();
  clearTimeout(window.__spTimer);
  window.__spTimer = setTimeout(hesaplaFiyatSP, 250);
}

function setCameraView(yaw, pitch) {
  cam3d.autoSpin = false;
  const btn = document.getElementById("btnAutoSpin");
  if (btn) btn.className = "btn btn-outline btn-sm";
  cam3d.yaw = yaw;
  cam3d.pitch = pitch;
  cam3d.zoom = 1.0;
  draw3D();
}

function toggleAutoSpin() {
  cam3d.autoSpin = !cam3d.autoSpin;
  const btn = document.getElementById("btnAutoSpin");
  if (btn) btn.className = cam3d.autoSpin ? "btn btn-primary btn-sm" : "btn btn-outline btn-sm";
  if (cam3d.autoSpin) {
    const tick = () => {
      if (!cam3d.autoSpin) return;
      cam3d.yaw += 0.018;
      draw3D();
      cam3d.rafId = requestAnimationFrame(tick);
    };
    cam3d.rafId = requestAnimationFrame(tick);
  } else if (cam3d.rafId) {
    cancelAnimationFrame(cam3d.rafId);
  }
}

function init3DControls() {
  const canvas = document.getElementById("canvas3d");
  if (!canvas || canvas.dataset.bound) return;
  canvas.dataset.bound = "1";

  canvas.addEventListener("pointerdown", (e) => {
    cam3d.dragging = true;
    cam3d.autoSpin = false;
    const btn = document.getElementById("btnAutoSpin");
    if (btn) btn.className = "btn btn-outline btn-sm";
    cam3d.lastX = e.clientX;
    cam3d.lastY = e.clientY;
    canvas.style.cursor = "grabbing";
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!cam3d.dragging) return;
    const dx = e.clientX - cam3d.lastX;
    const dy = e.clientY - cam3d.lastY;
    cam3d.lastX = e.clientX;
    cam3d.lastY = e.clientY;
    cam3d.yaw += dx * 0.012;
    cam3d.pitch = Math.max(-1.05, Math.min(1.05, cam3d.pitch + dy * 0.01));
    draw3D();
  });

  const endDrag = () => {
    cam3d.dragging = false;
    canvas.style.cursor = "grab";
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);

  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    cam3d.zoom = Math.max(0.55, Math.min(2.2, cam3d.zoom - e.deltaY * 0.001));
    draw3D();
  }, { passive: false });
}

async function hesaplaFiyatSP() {
  const urunId = Number(document.getElementById("sdUrunId").value);
  const malzemeId = Number(document.getElementById("sdMalzemeId").value);
  const ozelEn = Number(document.getElementById("sdEn").value);
  const ozelBoy = Number(document.getElementById("sdBoy").value);
  const ozelDerinlik = Number(document.getElementById("sdDerinlik").value) || null;
  if (!urunId || !malzemeId || ozelEn <= 0 || ozelBoy <= 0) return;

  try {
    const res = await api("/api/siparis-detay/hesapla", {
      method: "POST",
      body: JSON.stringify({ urunId, malzemeId, ozelEn, ozelBoy, ozelDerinlik })
    });
    document.getElementById("spFiyatSonuc").textContent = formatMoney(res.hesaplananBirimFiyat);
  } catch (err) {
    document.getElementById("spFiyatSonuc").textContent = "Sınır Aşıldı!";
  }
}

async function saveSiparisDetay() {
  const rawNot = document.getElementById("sdNot").value.trim().replace(/\s*\[Renk:.*?\]/gi, "").trim();
  const renk = (document.getElementById("sdRenk").value || "#d8b488").toUpperCase();
  const desen = document.getElementById("sdDesen").value || "duz";
  const tag = `[Renk: ${renk}, Desen: ${desen}]`;
  const combinedNot = rawNot ? `${rawNot} ${tag}` : tag;

  try {
    const res = await api("/api/siparis-detay", {
      method: "POST",
      body: JSON.stringify({
        siparisId: Number(document.getElementById("sdSiparisId").value),
        urunId: Number(document.getElementById("sdUrunId").value),
        malzemeId: Number(document.getElementById("sdMalzemeId").value),
        ozelEn: Number(document.getElementById("sdEn").value),
        ozelBoy: Number(document.getElementById("sdBoy").value),
        ozelDerinlik: Number(document.getElementById("sdDerinlik").value) || null,
        adet: Number(document.getElementById("sdAdet").value),
        ozelNot: combinedNot
      })
    });
    showToast(res.mesaj);
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

async function deleteSiparisDetay(id) {
  try {
    const res = await api(`/api/siparis-detay/${id}`, { method: "DELETE" });
    showToast(res.mesaj);
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

function applySavedNoteAppearance(detay) {
  const not = detay.ozel_not || "";
  const renkMatch = not.match(/Renk:\s*(#[0-9a-fA-F]{6})/i);
  const desenMatch = not.match(/Desen:\s*([a-z-]+)/i);

  applyMaterialPreset(detay.malzeme_id, true);
  if (renkMatch) setColor3D(renkMatch[1], true);
  if (desenMatch && desenLabels[desenMatch[1]]) {
    document.getElementById("sdDesen").value = desenMatch[1];
  } else if (not.toLowerCase().includes("mat lake")) {
    setColor3D("#f1f5f9", true);
    document.getElementById("sdDesen").value = "duz";
  } else if (not.toLowerCase().includes("lake")) {
    document.getElementById("sdDesen").value = "parlak";
  }
  document.getElementById("sdNot").value = not.replace(/\s*\[Renk:.*?\]/gi, "").trim();
}

function onSiparisSecChanged() {
  const siparisId = Number(document.getElementById("sdSiparisId").value);
  const detay = state.siparisDetaylar.find(d => d.siparis_id === siparisId);
  if (detay) {
    document.getElementById("sdUrunId").value = detay.urun_id;
    document.getElementById("sdMalzemeId").value = detay.malzeme_id;
    document.getElementById("sdAdet").value = detay.adet;
    document.getElementById("sdEn").value = detay.ozel_en;
    document.getElementById("sdBoy").value = detay.ozel_boy;
    document.getElementById("sdDerinlik").value = detay.ozel_derinlik ?? 60;
    applySavedNoteAppearance(detay);
    onUrunOrOlcuChange();
  } else {
    document.getElementById("sdAdet").value = 1;
    document.getElementById("sdNot").value = "";
    applyMaterialPreset(document.getElementById("sdMalzemeId").value, true);
    onUrunChanged();
  }
  renderSiparisDetayTable();
}

function loadDetayIntoForm(detayId) {
  const d = state.siparisDetaylar.find(x => x.detay_id === detayId);
  if (!d) return;
  document.getElementById("sdSiparisId").value = d.siparis_id;
  document.getElementById("sdUrunId").value = d.urun_id;
  document.getElementById("sdMalzemeId").value = d.malzeme_id;
  document.getElementById("sdAdet").value = d.adet;
  document.getElementById("sdEn").value = d.ozel_en;
  document.getElementById("sdBoy").value = d.ozel_boy;
  document.getElementById("sdDerinlik").value = d.ozel_derinlik ?? 60;
  applySavedNoteAppearance(d);
  onUrunOrOlcuChange();
  renderSiparisDetayTable();
}

function renderSiparisDetayTable() {
  const seciliSiparisId = Number(document.getElementById("sdSiparisId").value);
  const isUsta = state.role === "Usta";
  const isMusteri = state.role === "Müşteri";

  let list = state.siparisDetaylar;
  if (isMusteri) {
    list = list.filter(d => {
      const mid = d.musteri_id ?? state.siparisler.find(s => s.siparis_id === d.siparis_id)?.musteri_id;
      return mid === state.activeCustomerId;
    });
  } else if (isUsta) {
    list = list.filter(d => d.siparis_durumu === "Uretimde" || d.siparis_durumu === "Hazir" || d.siparis_durumu === "Teslim Edildi");
  }

  document.getElementById("siparisDetayBody").innerHTML = list.length ? list.map(d => {
    const canDelete = !isUsta && (state.role === "Yönetici" || (isMusteri && (d.siparis_durumu === "Onay Bekliyor" || d.siparis_durumu === "Malzeme Bekliyor")));
    return `
      <tr style="cursor:pointer;${d.siparis_id === seciliSiparisId ? "background:#eff6ff;" : ""}" onclick="loadDetayIntoForm(${d.detay_id})">
        <td>#${d.detay_id}</td>
        <td>#${d.siparis_id} (${statusBadge(d.siparis_durumu)})</td>
        <td style="${isMusteri ? "display:none;" : ""}">${d.musteri_adi}</td>
        <td>${d.urun_adi}</td>
        <td>${d.malzeme_adi}</td>
        <td>${d.ozel_en} × ${d.ozel_boy} × ${d.ozel_derinlik ?? "-"} cm</td>
        <td>${d.adet}</td>
        <td style="${isUsta ? "display:none;" : ""}">${formatMoney(d.birim_satis_fiyati)}</td>
        <td style="${isUsta ? "display:none;" : ""}"><strong>${formatMoney(d.satir_toplam)}</strong></td>
        <td style="${isUsta ? "display:none;" : ""}">
          ${canDelete ? `<button class="btn btn-danger btn-sm" onclick="event.stopPropagation();deleteSiparisDetay(${d.detay_id})">Sil</button>` : `<span style="color:#94a3b8;font-size:11px;">Kilitli</span>`}
        </td>
      </tr>`;
  }).join("") : `<tr><td colspan="10" style="color:#64748b;">Kayıtlı sipariş kalemi bulunmuyor.</td></tr>`;
}

function draw3D() {
  init3DControls();
  const canvas = document.getElementById("canvas3d");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const en = Number(document.getElementById("sdEn").value) || 120;
  const boy = Number(document.getElementById("sdBoy").value) || 200;
  const der = Number(document.getElementById("sdDerinlik").value) || 50;

  const badge = document.getElementById("olcuUyariBadge");
  const overLimit = en > 400 || boy > 350 || der > 150 || en <= 0 || boy <= 0;
  badge.textContent = overLimit ? "Makine Kapasitesi Aşıldı!" : "Kapasite Uygun";
  badge.className = "badge " + (overLimit ? "badge-cancel" : "badge-done");

  const urunId = Number(document.getElementById("sdUrunId").value);
  const urun = state.urunler.find(u => u.urun_id === urunId);
  const uName = (urun?.urun_adi || "").toLowerCase();
  const katName = (urun?.kategori_adi || "dolap").toLowerCase();

  const malzId = Number(document.getElementById("sdMalzemeId").value);
  const malz = state.malzemeler.find(m => m.malzeme_id === malzId);
  const selectedHex = document.getElementById("sdRenk")?.value || "#d8b488";
  const selectedDesen = document.getElementById("sdDesen")?.value || "duz";

  // Secilen renk + malzeme tonu
  const baseRgb = hexToRgb(selectedHex);
  const trimRgb = [
    Math.max(0, Math.round(baseRgb[0] * 0.85)),
    Math.max(0, Math.round(baseRgb[1] * 0.85)),
    Math.max(0, Math.round(baseRgb[2] * 0.85))
  ];

  const metalRgb = [100, 116, 139];
  const darkRgb = [51, 65, 85];
  const stoneRgb = [226, 232, 240];
  const glassRgb = [147, 197, 253];
  const mirrorRgb = [203, 213, 225];

  // Gercek oranli 3D sahne olcegi (cm -> sahne birimi)
  const maxDim = Math.max(en, boy, der, 80);
  const unit = 175 / maxDim;
  const W = Math.max(36, en * unit);
  const H = Math.max(40, boy * unit);
  const D = Math.max(10, der * unit);

  const boxes = [];
  const addBox = (cx, cy, cz, sx, sy, sz, rgb, alpha = 1, outline = true, kind = "wood") => {
    boxes.push({ cx, cy, cz, sx, sy, sz, rgb, alpha, outline, kind });
  };

  // Kategoriye gore gercek 3D mobilya geometrisi olustur
  if (katName.includes("kapı")) {
    const frameT = Math.max(4, W * 0.08);
    const frameD = D + 4;
    addBox(-W / 2 + frameT / 2, 0, 0, frameT, H, frameD, trimRgb);
    addBox(W / 2 - frameT / 2, 0, 0, frameT, H, frameD, trimRgb);
    addBox(0, H / 2 - frameT / 2, 0, W - frameT * 2, frameT, frameD, trimRgb);
    const leafW = W - frameT * 2;
    const leafH = H - frameT;
    addBox(0, -frameT / 2, 0, leafW, leafH, D, baseRgb);
    const panW = leafW * 0.68;
    addBox(0, leafH * 0.16, 0, panW, leafH * 0.34, D + 2.2, trimRgb);
    addBox(0, -leafH * 0.24, 0, panW, leafH * 0.32, D + 2.2, trimRgb);
    // Mentese & Kapi kolu
    addBox(-leafW / 2, leafH * 0.28, D / 2 + 0.5, 2.2, 7, 2.2, metalRgb, 1, true, "metal");
    addBox(-leafW / 2, -leafH * 0.28, D / 2 + 0.5, 2.2, 7, 2.2, metalRgb, 1, true, "metal");
    addBox(leafW * 0.36, -frameT * 0.5, D / 2 + 2.5, 9, 2.8, 4, metalRgb, 1, true, "metal");
    addBox(leafW * 0.36, -frameT * 0.5, -D / 2 - 2.5, 9, 2.8, 4, metalRgb, 1, true, "metal");
  } else if (katName.includes("pencere")) {
    const fr = Math.max(4.5, Math.min(W, H) * 0.075);
    addBox(-W / 2 + fr / 2, 0, 0, fr, H, D, baseRgb);
    addBox(W / 2 - fr / 2, 0, 0, fr, H, D, baseRgb);
    addBox(0, H / 2 - fr / 2, 0, W - fr * 2, fr, D, baseRgb);
    addBox(0, -H / 2 + fr / 2, 0, W - fr * 2, fr, D, baseRgb);
    addBox(0, -H / 2 - 2, 2, W + 8, 4, D + 8, trimRgb);
    const innerW = W - fr * 2;
    const innerH = H - fr * 2;
    if (en >= 80) {
      addBox(0, 0, 0, fr * 0.85, innerH, D * 0.9, trimRgb);
      addBox(-innerW / 4 - fr * 0.2, 0, 0, innerW / 2 - fr * 0.5, innerH, Math.max(2, D * 0.25), glassRgb, 0.55, true, "glass");
      addBox(innerW / 4 + fr * 0.2, 0, 0, innerW / 2 - fr * 0.5, innerH, Math.max(2, D * 0.25), glassRgb, 0.55, true, "glass");
      addBox(-fr * 0.4, 0, D * 0.48, 2.5, 10, 3, metalRgb, 1, true, "metal");
      addBox(fr * 0.4, 0, D * 0.48, 2.5, 10, 3, metalRgb, 1, true, "metal");
    } else {
      addBox(0, 0, 0, innerW, innerH, Math.max(2, D * 0.25), glassRgb, 0.55, true, "glass");
      addBox(innerW * 0.4, 0, D * 0.48, 2.5, 10, 3, metalRgb, 1, true, "metal");
    }
  } else if (katName.includes("mutfak")) {
    const baseH = H * 0.40;
    const gapH = H * 0.24;
    const topH = H * 0.36;
    const plinthH = Math.max(4, baseH * 0.12);
    addBox(0, -H / 2 + plinthH / 2, -2, W - 4, plinthH, D - 4, darkRgb, 1, true, "metal");
    const bodyH = baseH - plinthH;
    const bodyY = -H / 2 + plinthH + bodyH / 2;
    addBox(0, bodyY, 0, W, bodyH, D, baseRgb);
    const cols = Math.max(2, Math.min(5, Math.round(en / 65)));
    const doorW = (W - (cols + 1) * 2) / cols;
    for (let c = 0; c < cols; c++) {
      const dx = -W / 2 + 2 + doorW / 2 + c * (doorW + 2);
      addBox(dx, bodyY, D / 2 + 1.5, doorW, bodyH - 4, 2.5, trimRgb);
      addBox(dx + doorW * 0.32, bodyY + bodyH * 0.28, D / 2 + 3.5, 2, 10, 2, metalRgb, 1, true, "metal");
    }
    const counterY = -H / 2 + baseH + 2.5;
    addBox(0, counterY, 1.5, W + 3, 5, D + 4, stoneRgb, 1, true, "stone");
    const topD = D * 0.56;
    const topZ = -D / 2 + topD / 2;
    const topY = -H / 2 + baseH + 5 + gapH + topH / 2 - 2.5;
    addBox(0, topY, topZ, W, topH, topD, baseRgb);
    for (let c = 0; c < cols; c++) {
      const dx = -W / 2 + 2 + doorW / 2 + c * (doorW + 2);
      addBox(dx, topY, topZ + topD / 2 + 1.5, doorW, topH - 4, 2.5, trimRgb);
      addBox(dx + doorW * 0.32, topY - topH * 0.25, topZ + topD / 2 + 3.5, 2, 10, 2, metalRgb, 1, true, "metal");
    }
  } else {
    const plinthH = Math.max(4, H * 0.05);
    const bodyH = H - plinthH;
    const bodyY = plinthH / 2;
    addBox(0, -H / 2 + plinthH / 2, -1.5, W - 3, plinthH, D - 3, darkRgb, 1, true, "metal");
    addBox(0, bodyY, 0, W, bodyH, D, baseRgb);
    addBox(0, H / 2 + 1.5, 1, W + 3, 3, D + 2, trimRgb);

    const isSurgulu = uName.includes("sürgülü");
    const doorCount = en >= 200 ? 3 : en >= 95 ? 2 : 1;
    const doorW = (W - (doorCount + 1) * 2) / doorCount;

    for (let c = 0; c < doorCount; c++) {
      const dx = -W / 2 + 2 + doorW / 2 + c * (doorW + 2);
      const zOff = isSurgulu && c % 2 === 1 ? D / 2 + 2.6 : D / 2 + 1.4;
      const isMirror = isSurgulu && c === 1;
      addBox(dx, bodyY, zOff, doorW, bodyH - 4, 2.4, isMirror ? mirrorRgb : trimRgb, isMirror ? 0.88 : 1, true, isMirror ? "mirror" : "wood");
      const handleX = isSurgulu ? dx - doorW * 0.42 : (c % 2 === 0 ? dx + doorW * 0.38 : dx - doorW * 0.38);
      addBox(handleX, bodyY, zOff + 2, 2.2, Math.min(22, bodyH * 0.18), 2, metalRgb, 1, true, "metal");
    }
  }

  // 3D Rotasyon ve Kamera Projeksiyonu
  const cosY = Math.cos(cam3d.yaw), sinY = Math.sin(cam3d.yaw);
  const cosP = Math.cos(cam3d.pitch), sinP = Math.sin(cam3d.pitch);
  const dist = 620;
  const cxScreen = canvas.width / 2;
  const cyScreen = canvas.height / 2 + 4;

  const project = (x, y, z) => {
    // Yaw (Y ekseni etrafinda)
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;
    // Pitch (X ekseni etrafinda)
    const y2 = y * cosP - z1 * sinP;
    const z2 = y * sinP + z1 * cosP;
    const f = (dist / (dist - z2)) * cam3d.zoom;
    return { x: x1, y: y2, z: z2, sx: cxScreen + x1 * f, sy: cyScreen - y2 * f };
  };

  // Zemin 3D izgarasi (modelle birlikte doner)
  const floorY = -H / 2 - 4;
  const gridHalf = Math.max(W, D, 110) * 0.85;
  const steps = 6;
  ctx.save();
  ctx.strokeStyle = "rgba(100, 116, 139, 0.22)";
  ctx.lineWidth = 1;
  for (let i = -steps; i <= steps; i++) {
    const t = (i / steps) * gridHalf;
    const a = project(t, floorY, -gridHalf);
    const b = project(t, floorY, gridHalf);
    ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();

    const c = project(-gridHalf, floorY, t);
    const d = project(gridHalf, floorY, t);
    ctx.beginPath(); ctx.moveTo(c.sx, c.sy); ctx.lineTo(d.sx, d.sy); ctx.stroke();
  }
  ctx.restore();

  // Isik yonu (normalize edilmis)
  const L = { x: 0.38, y: 0.68, z: 0.62 };
  const facesToDraw = [];

  boxes.forEach(b => {
    const hx = b.sx / 2, hy = b.sy / 2, hz = b.sz / 2;
    const pts = [
      project(b.cx - hx, b.cy - hy, b.cz + hz), // 0: L B F
      project(b.cx + hx, b.cy - hy, b.cz + hz), // 1: R B F
      project(b.cx + hx, b.cy + hy, b.cz + hz), // 2: R T F
      project(b.cx - hx, b.cy + hy, b.cz + hz), // 3: L T F
      project(b.cx - hx, b.cy - hy, b.cz - hz), // 4: L B K
      project(b.cx + hx, b.cy - hy, b.cz - hz), // 5: R B K
      project(b.cx + hx, b.cy + hy, b.cz - hz), // 6: R T K
      project(b.cx - hx, b.cy + hy, b.cz - hz)  // 7: L T K
    ];

    const quads = [
      [0, 1, 2, 3], // On (+Z)
      [5, 4, 7, 6], // Arka (-Z)
      [1, 5, 6, 2], // Sag (+X)
      [4, 0, 3, 7], // Sol (-X)
      [3, 2, 6, 7], // Ust (+Y)
      [4, 5, 1, 0]  // Alt (-Y)
    ];

    quads.forEach(q => {
      const p0 = pts[q[0]], p1 = pts[q[1]], p2 = pts[q[2]], p3 = pts[q[3]];
      const ux = p1.x - p0.x, uy = p1.y - p0.y, uz = p1.z - p0.z;
      const vx = p2.x - p0.x, vy = p2.y - p0.y, vz = p2.z - p0.z;
      const nx = uy * vz - uz * vy;
      const ny = uz * vx - ux * vz;
      const nz = ux * vy - uy * vx;
      const nLen = Math.hypot(nx, ny, nz) || 1;
      const nnx = nx / nLen, nny = ny / nLen, nnz = nz / nLen;

      const fx = (p0.x + p1.x + p2.x + p3.x) / 4;
      const fy = (p0.y + p1.y + p2.y + p3.y) / 4;
      const fz = (p0.z + p1.z + p2.z + p3.z) / 4;

      // Kameraya donukluk testi
      const toCamX = -fx, toCamY = -fy, toCamZ = dist - fz;
      const facing = nnx * toCamX + nny * toCamY + nnz * toCamZ;
      if (b.alpha >= 1 && facing <= 0) return;

      const dot = Math.max(0, nnx * L.x + nny * L.y + nnz * L.z);
      const shade = 0.58 + 0.44 * dot;
      const r = Math.min(255, Math.round(b.rgb[0] * shade));
      const g = Math.min(255, Math.round(b.rgb[1] * shade));
      const bl = Math.min(255, Math.round(b.rgb[2] * shade));

      const distSq = fx * fx + fy * fy + (dist - fz) * (dist - fz);
      facesToDraw.push({
        pts: [p0, p1, p2, p3],
        distSq,
        fill: `rgba(${r},${g},${bl},${b.alpha})`,
        outline: b.outline,
        kind: b.kind,
        isWoodDark: (b.rgb[0] + b.rgb[1] + b.rgb[2]) / 3 < 130
      });
    });
  });

  // Uzaktan yakina sirala (Painter's algorithm)
  facesToDraw.sort((a, b) => b.distSq - a.distSq);

  const lerpPt = (a, b, t) => ({ sx: a.sx + (b.sx - a.sx) * t, sy: a.sy + (b.sy - a.sy) * t });

  facesToDraw.forEach(f => {
    const [p0, p1, p2, p3] = f.pts;
    ctx.beginPath();
    ctx.moveTo(p0.sx, p0.sy);
    ctx.lineTo(p1.sx, p1.sy);
    ctx.lineTo(p2.sx, p2.sy);
    ctx.lineTo(p3.sx, p3.sy);
    ctx.closePath();
    ctx.fillStyle = f.fill;
    ctx.fill();

    // 3D Yuzey Deseni ve Doku Cizimi (perspektif yuzeyine oturtulmus)
    const faceW = Math.hypot(p1.sx - p0.sx, p1.sy - p0.sy);
    const faceH = Math.hypot(p3.sx - p0.sx, p3.sy - p0.sy);
    if ((faceW > 8 || faceH > 8) && (f.kind === "wood" || f.kind === "glass" || f.kind === "mirror")) {
      ctx.save();
      ctx.clip();

      if (f.kind === "wood") {
        if (selectedDesen === "damar-dikey" || selectedDesen === "damar-yatay") {
          const vertical = selectedDesen === "damar-dikey";
          const lineCount = 9;
          ctx.lineWidth = 1;
          for (let i = 1; i < lineCount; i++) {
            const t = i / lineCount;
            const a = vertical ? lerpPt(p0, p1, t) : lerpPt(p0, p3, t);
            const bPt = vertical ? lerpPt(p3, p2, t) : lerpPt(p1, p2, t);
            const mid = lerpPt(a, bPt, 0.5);
            const wave = (i % 2 === 0 ? 1 : -1) * 3;
            ctx.strokeStyle = i % 2 === 0
              ? (f.isWoodDark ? "rgba(255,235,205,0.12)" : "rgba(65,35,15,0.16)")
              : (f.isWoodDark ? "rgba(20,10,5,0.22)" : "rgba(95,55,25,0.10)");
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.quadraticCurveTo(mid.sx + (vertical ? wave : 0), mid.sy + (vertical ? 0 : wave), bPt.sx, bPt.sy);
            ctx.stroke();
          }
        } else if (selectedDesen === "citali") {
          const slats = Math.max(5, Math.min(14, Math.round(faceW / 10)));
          for (let i = 1; i < slats; i++) {
            const t = i / slats;
            const a = lerpPt(p0, p1, t);
            const bPt = lerpPt(p3, p2, t);
            ctx.strokeStyle = "rgba(15, 23, 42, 0.24)";
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(bPt.sx, bPt.sy); ctx.stroke();
            ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(a.sx + 1, a.sy); ctx.lineTo(bPt.sx + 1, bPt.sy); ctx.stroke();
          }
        } else if (selectedDesen === "parlak") {
          const a1 = lerpPt(p0, p1, 0.15);
          const a2 = lerpPt(p0, p1, 0.35);
          const b1 = lerpPt(p3, p2, 0.55);
          const b2 = lerpPt(p3, p2, 0.78);
          ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
          ctx.beginPath();
          ctx.moveTo(a1.sx, a1.sy); ctx.lineTo(a2.sx, a2.sy);
          ctx.lineTo(b2.sx, b2.sy); ctx.lineTo(b1.sx, b1.sy);
          ctx.closePath(); ctx.fill();
        }
      } else if (f.kind === "glass" || f.kind === "mirror") {
        const g1 = lerpPt(p0, p1, 0.18);
        const g2 = lerpPt(p0, p1, 0.34);
        const g3 = lerpPt(p3, p2, 0.78);
        const g4 = lerpPt(p3, p2, 0.62);
        ctx.fillStyle = f.kind === "mirror" ? "rgba(255,255,255,0.42)" : "rgba(255,255,255,0.34)";
        ctx.beginPath();
        ctx.moveTo(g1.sx, g1.sy); ctx.lineTo(g2.sx, g2.sy);
        ctx.lineTo(g3.sx, g3.sy); ctx.lineTo(g4.sx, g4.sy);
        ctx.closePath(); ctx.fill();
      }

      ctx.restore();
    }

    if (f.outline) {
      ctx.strokeStyle = "rgba(30, 41, 59, 0.45)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  });

  // Sol ust ve alt olcu/renk/desen etiketi
  ctx.fillStyle = "#1e293b";
  ctx.font = "600 11.5px Segoe UI";
  ctx.textAlign = "left";
  ctx.fillText(`${urun?.urun_adi || "Model"} • ${malz?.malzeme_adi || "Malzeme"}`, 10, 18);
  ctx.fillStyle = "#475569";
  ctx.font = "600 11px Segoe UI";
  ctx.fillText(`Ölçü: ${en} × ${boy} × ${der} cm  |  Desen: ${desenLabels[selectedDesen] || "Düz"} (${selectedHex.toUpperCase()})`, 10, canvas.height - 10);
}

// URUNLER & RECETELER
function renderUrunReceteTables() {
  const isYonetici = state.role === "Yönetici";
  document.getElementById("urunlerBody").innerHTML = state.urunler.map(u => `
    <tr>
      <td>${u.urun_id}</td>
      <td>${u.kategori_adi}</td>
      <td><strong>${u.urun_adi}</strong></td>
      <td style="${!isYonetici ? "display:none;" : ""}">${formatMoney(u.taban_fiyat)}</td>
      <td>${u.varsayilan_en ?? "-"} × ${u.varsayilan_boy ?? "-"} cm</td>
      <td style="${!isYonetici ? "display:none;" : ""}"><button class="btn btn-danger btn-sm" onclick="deleteUrun(${u.urun_id})">Sil</button></td>
    </tr>
  `).join("");

  document.getElementById("recetelerBody").innerHTML = state.receteler.map(r => `
    <tr>
      <td>${r.urun_adi}</td>
      <td>${r.malzeme_adi}</td>
      <td>${r.kullanilan_miktar} ${r.birim}</td>
      <td style="${!isYonetici ? "display:none;" : ""}"><button class="btn btn-danger btn-sm" onclick="deleteRecete(${r.model_malzeme_id})">Sil</button></td>
    </tr>
  `).join("");
}

async function createUrun() {
  if (state.role !== "Yönetici") return showToast("Ürün ekleme yetkisi Yönetici rolündedir.", false);
  try {
    const res = await api("/api/urunler", {
      method: "POST",
      body: JSON.stringify({
        kategoriId: Number(document.getElementById("uKategoriId").value),
        urunAdi: document.getElementById("uAdi").value.trim(),
        tabanFiyat: Number(document.getElementById("uFiyat").value),
        varsayilanEn: Number(document.getElementById("uEn").value) || null,
        varsayilanBoy: Number(document.getElementById("uBoy").value) || null,
        aktifMi: true
      })
    });
    showToast(res.mesaj);
    document.getElementById("uAdi").value = "";
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

async function deleteUrun(id) {
  try {
    const res = await api(`/api/urunler/${id}`, { method: "DELETE" });
    showToast(res.mesaj);
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

async function createRecete() {
  if (state.role !== "Yönetici") return showToast("Reçete ekleme yetkisi Yönetici rolündedir.", false);
  try {
    const res = await api("/api/receteler", {
      method: "POST",
      body: JSON.stringify({
        urunId: Number(document.getElementById("rUrunId").value),
        malzemeId: Number(document.getElementById("rMalzemeId").value),
        kullanilanMiktar: Number(document.getElementById("rMiktar").value)
      })
    });
    showToast(res.mesaj);
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

async function deleteRecete(id) {
  try {
    const res = await api(`/api/receteler/${id}`, { method: "DELETE" });
    showToast(res.mesaj);
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

// MALZEMELER & FIYAT GECMISI
function renderMalzemeTables() {
  const isYonetici = state.role === "Yönetici";
  const isUsta = state.role === "Usta";
  document.getElementById("malzemelerBody").innerHTML = state.malzemeler.map(m => {
    const kritik = Number(m.stok_miktari) <= Number(m.kritik_stok);
    return `
      <tr>
        <td>${m.malzeme_id}</td>
        <td><strong>${m.malzeme_adi}</strong></td>
        <td>${m.birim}</td>
        <td style="${!isYonetici ? "display:none;" : ""}"><strong>${formatMoney(m.birim_fiyat)}</strong></td>
        <td>${m.stok_miktari}</td>
        <td>${m.kritik_stok}</td>
        <td>${kritik ? `<span class="badge badge-stock">Kritik Stok Uyarısı</span>` : `<span class="badge badge-done">Yeterli</span>`}</td>
        <td>
          <button class="btn btn-outline btn-sm" onclick="editMalzeme(${m.malzeme_id})">${isUsta ? "Stok Güncelle" : "Düzenle / Fiyat"}</button>
          ${isYonetici ? `<button class="btn btn-danger btn-sm" onclick="deleteMalzeme(${m.malzeme_id})">Sil</button>` : ""}
        </td>
      </tr>`;
  }).join("");

  document.getElementById("fiyatGecmisiBody").innerHTML = state.fiyatGecmisi.map(f => `
    <tr>
      <td>#${f.log_id}</td>
      <td><strong>${f.malzeme_adi}</strong></td>
      <td>${formatMoney(f.eski_fiyat)}</td>
      <td style="color:#2563eb;font-weight:700;">${formatMoney(f.yeni_fiyat)}</td>
      <td>${formatDateTime(f.degisiklik_tarihi)}</td>
    </tr>
  `).join("");
}

function editMalzeme(id) {
  const m = state.malzemeler.find(x => x.malzeme_id === id);
  if (!m) return;
  document.getElementById("editMalzemeId").value = m.malzeme_id;
  document.getElementById("malzAdi").value = m.malzeme_adi;
  document.getElementById("malzBirim").value = m.birim;
  document.getElementById("malzFiyat").value = m.birim_fiyat;
  document.getElementById("malzStok").value = m.stok_miktari;
  document.getElementById("malzKritik").value = m.kritik_stok;
  document.getElementById("malzFormTitle").textContent = state.role === "Usta"
    ? `Stok Güncelle: ${m.malzeme_adi}`
    : `Malzeme Düzenle (#${m.malzeme_id})`;
  applyRoleUI(false);
}

function resetMalzemeForm() {
  document.getElementById("editMalzemeId").value = "";
  document.getElementById("malzAdi").value = "";
  document.getElementById("malzBirim").value = "m2";
  document.getElementById("malzFiyat").value = "450";
  document.getElementById("malzStok").value = "100";
  document.getElementById("malzKritik").value = "25";
  document.getElementById("malzFormTitle").textContent = "Malzeme Ekle / Güncelle";
  applyRoleUI(false);
}

async function saveMalzeme() {
  const id = document.getElementById("editMalzemeId").value;
  if (id && state.role === "Müşteri") return showToast("Müşteri rolü malzeme düzenleyemez.", false);
  const payload = {
    malzemeAdi: document.getElementById("malzAdi").value.trim(),
    birim: document.getElementById("malzBirim").value,
    birimFiyat: Number(document.getElementById("malzFiyat").value),
    stokMiktari: Number(document.getElementById("malzStok").value),
    kritikStok: Number(document.getElementById("malzKritik").value)
  };
  try {
    const res = id
      ? await api(`/api/malzemeler/${id}`, { method: "PUT", body: JSON.stringify(payload) })
      : await api("/api/malzemeler", { method: "POST", body: JSON.stringify(payload) });
    showToast(res.mesaj);
    resetMalzemeForm();
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

async function deleteMalzeme(id) {
  try {
    const res = await api(`/api/malzemeler/${id}`, { method: "DELETE" });
    showToast(res.mesaj);
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

// KESIF RANDEVULARI
function renderKesifTable() {
  const isYonetici = state.role === "Yönetici";
  const isUsta = state.role === "Usta";
  const isMusteri = state.role === "Müşteri";

  const rows = isMusteri
    ? state.kesifler.filter(k => k.musteri_id === state.activeCustomerId)
    : state.kesifler;

  document.getElementById("kesifBody").innerHTML = rows.length ? rows.map(k => `
    <tr>
      <td>#${k.randevu_id}</td>
      <td style="${isMusteri ? "display:none;" : ""}">${k.ad_soyad}</td>
      <td style="${isMusteri ? "display:none;" : ""}">${k.telefon}</td>
      <td>${formatDateTime(k.randevu_tarihi)}</td>
      <td>${k.kesif_adresi}</td>
      <td>${statusBadge(k.durum)}</td>
      <td style="display:flex;gap:4px;">
        ${(isYonetici || isUsta) && k.durum === "Planlandi" ? `<button class="btn btn-success btn-sm" onclick="updateKesif(${k.randevu_id}, 'Tamamlandi')">Tamamlandı</button>` : ""}
        ${(isYonetici || isMusteri) && k.durum === "Planlandi" ? `<button class="btn btn-outline btn-sm" onclick="updateKesif(${k.randevu_id}, 'Iptal')">İptal</button>` : ""}
        ${isYonetici ? `<button class="btn btn-danger btn-sm" onclick="deleteKesif(${k.randevu_id})">Sil</button>` : ""}
      </td>
    </tr>
  `).join("") : `<tr><td colspan="7" style="color:#64748b;">Kayıtlı keşif randevusu bulunmuyor.</td></tr>`;
}

async function createKesif() {
  const musteriId = state.role === "Müşteri"
    ? state.activeCustomerId
    : Number(document.getElementById("kMusteriId").value);
  try {
    const res = await api("/api/kesifler", {
      method: "POST",
      body: JSON.stringify({
        musteriId,
        randevuTarihi: document.getElementById("kTarih").value,
        kesifAdresi: document.getElementById("kAdres").value.trim(),
        durum: "Planlandi"
      })
    });
    showToast(res.mesaj);
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

async function updateKesif(id, durum) {
  try {
    const res = await api(`/api/kesifler/${id}/durum`, { method: "PUT", body: JSON.stringify({ durum }) });
    showToast(res.mesaj);
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

async function deleteKesif(id) {
  try {
    const res = await api(`/api/kesifler/${id}`, { method: "DELETE" });
    showToast(res.mesaj);
    await loadAllData();
  } catch (err) { showToast(err.message, false); }
}

// IS RAPORLARI & ANALIZ
async function loadIsRaporlari() {
  try {
    const data = await api("/api/raporlar/ozet");

    // Siparis durum ozeti pilleri
    const durumlar = data.teslimSureci || [];
    document.getElementById("raporDurumOzet").innerHTML = durumlar.map(d => `
      <div class="report-pill">
        ${statusBadge(d.durum)}
        <strong>${d.siparis_sayisi} sipariş</strong>
        <span style="color:#64748b;">(${formatMoney(d.toplam_tutar)})</span>
      </div>
    `).join("");

    // Kategori bazli ciro
    const ciroList = data.kategoriCiro || [];
    const genelCiro = Math.max(1, ciroList.reduce((acc, x) => acc + Number(x.toplam_ciro || 0), 0));
    document.getElementById("raporCiroBody").innerHTML = ciroList.map(c => {
      const tutar = Number(c.toplam_ciro || 0);
      const pay = Math.round((tutar / genelCiro) * 100);
      return `
        <tr>
          <td><strong>${c.kategori_adi}</strong></td>
          <td>${c.toplam_siparis_sayisi}</td>
          <td>${c.toplam_urun_adedi} adet</td>
          <td><strong>${formatMoney(tutar)}</strong></td>
          <td>
            <span class="share-track"><span class="share-fill" style="width:${pay}%;"></span></span>
            <span>%${pay}</span>
          </td>
        </tr>`;
    }).join("");

    // Eksik hammadde
    const eksikler = data.eksikHammadde || [];
    document.getElementById("raporEksikBody").innerHTML = eksikler.length
      ? eksikler.map(e => `
        <tr>
          <td><strong>${e.malzeme_adi}</strong></td>
          <td>${e.gereken_toplam_miktar} ${e.birim}</td>
          <td>${e.mevcut_stok} ${e.birim}</td>
          <td style="color:#dc2626;font-weight:700;">${e.eksik_miktar} ${e.birim}</td>
          <td><span class="badge badge-stock">Tedarik Gerekli</span></td>
        </tr>`).join("")
      : `<tr><td colspan="5" style="color:#15803d;">Aktif siparişler için tüm hammaddeler stokta yeterli.</td></tr>`;

    // Musteri sadakat
    const musteriler = data.musteriSadakat || [];
    document.getElementById("raporSadakatBody").innerHTML = musteriler.length
      ? musteriler.map(m => `
        <tr>
          <td><strong>${m.ad_soyad}</strong></td>
          <td>${m.telefon}</td>
          <td>${m.musteri_tipi}</td>
          <td>${m.siparis_sayisi}</td>
          <td>${formatMoney(m.ortalama_siparis_tutari)}</td>
          <td><strong>${formatMoney(m.toplam_harcama)}</strong></td>
        </tr>`).join("")
      : `<tr><td colspan="6">Kayıt bulunamadı.</td></tr>`;
  } catch (err) {
    showToast(err.message, false);
  }
}

window.addEventListener("DOMContentLoaded", async () => {
  const now = new Date();
  now.setDate(now.getDate() + 14);
  document.getElementById("sTeslimTarihi").value = now.toISOString().slice(0, 10);
  const kDate = new Date();
  kDate.setDate(kDate.getDate() + 4);
  kDate.setHours(11, 0, 0, 0);
  document.getElementById("kTarih").value = kDate.toISOString().slice(0, 16);

  await loadAllData();
  await loadIsRaporlari();
});
