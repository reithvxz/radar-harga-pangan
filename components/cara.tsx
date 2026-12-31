import { forecast, ITEMS, LAST, markets, monthName, provinces, thin } from "@/lib/data";

export function Cara() {
  const used = ITEMS.filter((i) => forecast[i.id].model).map((i) => i.name.toLowerCase());
  return (
    <>
      <section className="blue plain short">
        <h1>Dari {markets[LAST]} pasar jadi satu peta</h1>
        <p className="lead">
          Semua harga berasal dari survei pasar yang dikumpulkan World Food Programme dari BPS dan PIHPS Bank Indonesia. Harga terbaru dari {monthName(LAST)}.
        </p>
      </section>
      <section className="white read">
        <div>
          <h2>Harga provinsi</h2>
          <p>Harga satu provinsi adalah harga tengah dari semua pasar yang melapor di sana. Harga tengah Indonesia adalah harga tengah dari {provinces.length} provinsi, jadi provinsi kecil dan besar dihitung sama.</p>
          <p>Harga tengah berarti separuhnya lebih murah dan separuhnya lebih mahal. Satu pasar yang salah catat tidak menggesernya jauh.</p>
        </div>
        <div>
          <h2>Peta</h2>
          <p>Semua tiang di satu provinsi sama tingginya. Datanya tidak cukup rinci untuk membedakan kota, jadi peta tidak menebak harga di antaranya.</p>
          <p>Tinggi tiang memakai skala yang tetap untuk tiap bahan, sehingga bulan yang berbeda bisa dibandingkan. Tiang terpendek bukan berarti nol rupiah. Daerah tanpa harga dibuat rata dan biru.</p>
          <p>Batas provinsinya dari Natural Earth. Batas Kalimantan Utara hanya perkiraan, dan provinsi baru di Papua masih digabung seperti di datanya.</p>
        </div>
        <div>
          <h2>Cek harga</h2>
          <p>Harga disebut wajar kalau ada di antara pasar termurah dan termahal di provinsi itu. Sedikit di luarnya disebut agak murah atau agak mahal, sejauh gerak harga yang biasa terjadi dalam sebulan.</p>
          <p>Mutu barang, ukuran, dan tempat belanja tidak ada di data. Harga yang mahal belum tentu curang.</p>
        </div>
        <div>
          <h2>Perkiraan</h2>
          <p>Model hanya belajar dari bulan sebelum bulan yang ditebak. Hasilnya dibandingkan dengan tebakan paling sederhana: harga bulan depan sama dengan bulan ini.</p>
          <p>{used.length ? `Model hanya dipakai untuk ${used.join(", ")}. Bahan lain memakai tebakan sederhana itu.` : "Model tidak terbukti lebih baik, jadi situs memakai tebakan sederhana itu."} Yang ditampilkan adalah rentangnya, dihitung dari seberapa jauh harga dulu bergerak.</p>
        </div>
        <div>
          <h2>Yang kosong</h2>
          <ul>
            <li>Cabai rawit tidak ada, karena datanya berhenti di Mei 2024.</li>
            <li>Cabai keriting kosong dari Juli 2023 sampai Juni 2026.</li>
            <li>Di {thin.filter(Boolean).length} bulan hanya sedikit pasar yang melapor. Bulan itu tidak dipakai untuk musim dan perkiraan.</li>
            <li>Sejak 2024 jenis datanya berubah di sumbernya: dari “aggregate”, gabungan beberapa catatan, menjadi “actual”. Perbandingan dengan tahun sebelumnya jadi lebih kasar.</li>
          </ul>
        </div>
        <div>
          <h2>Lisensi</h2>
          <p>
            Data harga: <a href="https://data.humdata.org/dataset/wfp-food-prices-for-indonesia">WFP, Indonesia Food Prices</a>, CC BY-IGO, diolah ulang. Situs ini tidak terhubung dengan WFP, BPS, atau Bank Indonesia.
          </p>
          <p>
            Tidak ada akun, pelacak, atau server yang menerima isian. Pilihanmu hanya disimpan di alamat halaman. <a href="https://github.com/reithvxz/radar-harga-pangan">Lihat kodenya</a>.
          </p>
        </div>
      </section>
    </>
  );
}
