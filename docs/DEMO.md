# Skrip Demo (± 6 menit)

Satu cerita: dari cek kondisi pagi hari sampai rencana penggantian pipa yang terdanai.

1. **Command Center (1 menit):** buka KPI. Kebocoran naik; grafik Transmission vs Distribution menunjukkan di mana. Klik bulan terburuk untuk memfilter peta.
2. **Ask AquaTwin (1 menit):** "Transmission main mana yang paling mungkin gagal dalam 12 bulan?" Assistant memfilter dan membawa peta ke segmen teratas.
3. **Network (1,5 menit):** klik segmen itu sebagai titik awal → Isolating Valve. Valve yang harus ditutup menyala. Buka schematic diagram dari trace yang sama.
4. **What-if (1 menit):** "Jika pipa ini pecah, siapa yang kehilangan air?" → Valve Isolation Impact: jumlah pelanggan dan konsumsi tahunan terdampak.
5. **Digital Twin (1 menit):** turun ke bawah jalan, pipe passport, putar riwayat kebocoran.
6. **Penutup (0,5 menit):** "Dengan anggaran 5 km, apa yang kita ganti?" Daftar peringkat → draft work order.

Kalimat penutup: data yang sama, dari peta menjadi keputusan.

## Segmen demo

| # | Segmen (GlobalID / asset ID) | Alasan dipilih | Hasil trace tersimpan |
| --- | --- | --- | --- |
| 1 | _diisi di F1.5_ | | |
| 2 | | | |
| 3 | | | |

## Jalur cadangan

| Urutan | Sumber | Kapan dipakai |
| --- | --- | --- |
| 1 | Trace live + AI Assistant ArcGIS Online | Normal |
| 2 | Trace live, tanpa AI Assistant (klik manual di panel) | AI Assistants tidak tersedia / lambat |
| 3 | Hasil trace + diagram tersimpan (`app/data/fixtures/`) | Portal Enterprise tidak terjangkau |
| 4 | Video rekaman demo | Laptop atau jaringan bermasalah di panggung |

## Checklist sebelum gladi

- [ ] `npm start` jalan, login tiger berhasil di localhost:8090
- [ ] Token GIS diterima; peta UN tampil; 3 trace configuration muncul
- [ ] Topologi tervalidasi (Dirty Areas kosong di area demo)
- [ ] AI Assistants aktif di org tiger; web map punya embeddings
- [ ] Fixture dan video cadangan ada
