/**
 * api.js
 * Data Service untuk menangani akses data, pengambilan data (fetch) dari dataBahanAjar.json,
 * dan penyimpanan perubahan secara persisten menggunakan localStorage.
 */

const DataService = {
  // Kunci penyimpanan di localStorage
  STORAGE_KEY: 'sitta_data_bahan_ajar',

  /**
   * Mengambil data Bahan Ajar secara asynchronous.
   * Pertama akan mengecek di localStorage, jika tidak ada baru mem-fetch dari JSON.
   */
  async getBahanAjarData() {
    let localData = localStorage.getItem(this.STORAGE_KEY);
    if (localData) {
      try {
        return JSON.parse(localData);
      } catch (e) {
        console.error("Gagal mengurai data localStorage, me-reset...", e);
      }
    }

    // Mengambil dari dataBahanAjar.json jika tidak ada di localStorage
    try {
      const response = await fetch('dataBahanAjar.json');
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const data = await response.json();
      
      // Normalisasi struktur data tracking agar seragam dan mudah dikelola
      let normalizedTracking = {};
      if (data.tracking) {
        if (Array.isArray(data.tracking)) {
          data.tracking.forEach(item => {
            for (let key in item) {
              normalizedTracking[key] = {
                nomorDO: key,
                nim: item[key].nim || '',
                nama: item[key].nama || '',
                status: item[key].status || 'Diproses',
                ekspedisi: item[key].ekspedisi || '',
                tanggalKirim: item[key].tanggalKirim || '',
                paket: item[key].paket || '',
                total: item[key].total || 0,
                perjalanan: item[key].perjalanan || []
              };
            }
          });
        } else {
          // Jika sudah berupa objek
          normalizedTracking = data.tracking;
        }
      }

      const normalizedData = {
        upbjjList: data.upbjjList || ["Jakarta", "Surabaya", "Makassar", "Padang", "Denpasar"],
        kategoriList: data.kategoriList || ["MK Wajib", "MK Pilihan", "Praktikum", "Problem-Based"],
        pengirimanList: data.pengirimanList || [
          { kode: "REG", nama: "Reguler (3-5 hari)" },
          { kode: "EXP", nama: "Ekspres (1-2 hari)" }
        ],
        paket: data.paket || [],
        stok: data.stok || [],
        tracking: normalizedTracking
      };

      // Simpan hasil normalisasi ke localStorage
      this.saveBahanAjarData(normalizedData);
      return normalizedData;
    } catch (error) {
      console.error("Gagal mengambil dataBahanAjar.json:", error);
      // Fallback data kosong jika fetch gagal agar aplikasi tidak crash
      return {
        upbjjList: ["Jakarta", "Surabaya", "Makassar", "Padang", "Denpasar"],
        kategoriList: ["MK Wajib", "MK Pilihan", "Praktikum", "Problem-Based"],
        pengirimanList: [
          { kode: "REG", nama: "Reguler (3-5 hari)" },
          { kode: "EXP", nama: "Ekspres (1-2 hari)" }
        ],
        paket: [],
        stok: [],
        tracking: {}
      };
    }
  },

  /**
   * Menyimpan data Bahan Ajar terbaru ke localStorage.
   */
  saveBahanAjarData(data) {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
      console.error("Gagal menyimpan data ke localStorage:", e);
    }
  }
};
