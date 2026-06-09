/**
 * app.js
 * Inisialisasi Vue root instance untuk aplikasi SITTA Tugas 3.
 * Mengatur perutean berbasis tab, otentikasi login, data binding global,
 * global filter, dan koordinasi antar komponen kustom.
 */

// ==========================================
// 1. REGISTER GLOBAL VUE FILTERS
// ==========================================

// Format angka ke format mata uang Rupiah
Vue.filter('rupiah', function (value) {
  if (!value && value !== 0) return 'Rp 0';
  return 'Rp ' + Number(value).toLocaleString('id-ID');
});

// Format jumlah barang dengan akhiran "buah"
Vue.filter('buah', function (value) {
  if (!value && value !== 0) return '0 buah';
  return value + ' buah';
});

// Format string tanggal YYYY-MM-DD ke Bahasa Indonesia (Contoh: 25 Agustus 2025)
Vue.filter('indonesiaDate', function (value) {
  if (!value) return '';
  const date = new Date(value);
  if (isNaN(date.getTime())) return value; // Kembalikan nilai asli jika format tidak valid

  const months = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"
  ];

  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();

  return `${day} ${month} ${year}`;
});

// ==========================================
// 2. ROOT VUE INSTANCE
// ==========================================
var app = new Vue({
  el: '#app',
  data: {
    // Data Pengguna (Login Session)
    isLoggedIn: false,
    user: { nama: 'Guest', role: 'Guest', lokasi: '-' },
    
    // Form Inputs Login
    login: { email: '', password: '' },
    register: { name: '', email: '', password: '' },
    forgotEmail: '',
    modal: null, // Modal aktif di login ('forgot' | 'register')

    // State Navigasi
    currentTab: 'dashboard', // Tab aktif ('dashboard' | 'stok' | 'tracking' | 'order' | 'histori')
    isLaporanOpen: false,

    // Database Bahan Ajar (diambil dari JSON / LocalStorage)
    upbjjList: [],
    kategoriList: [],
    pengirimanList: [],
    paket: [],
    stok: [],
    tracking: {}, // Format: { "DO2025-0001": {...} }

    // Logs Transaksi Histori
    histori: [],

    // Toast Pop-up Notification
    toast: { show: false, message: '', isSuccess: false }
  },

  /**
   * Created Hook: Dimuat saat halaman pertama kali dibuka.
   * Mengambil data master, memulihkan sesi login, dan sinkronisasi histori.
   */
  async created() {
    // 1. Ambil data dari Service
    const data = await DataService.getBahanAjarData();
    if (data) {
      this.upbjjList = data.upbjjList;
      this.kategoriList = data.kategoriList;
      this.pengirimanList = data.pengirimanList;
      this.paket = data.paket;
      this.stok = data.stok;
      this.tracking = data.tracking;
    }

    // 2. Pulihkan Sesi Login
    const loggedInUser = JSON.parse(localStorage.getItem('sitta_user_logged_in'));
    if (loggedInUser) {
      this.isLoggedIn = true;
      this.user = loggedInUser;
      this.currentTab = 'dashboard';
    } else {
      this.isLoggedIn = false;
      this.currentTab = 'login';
    }

    // 3. Pulihkan Histori Transaksi dari LocalStorage jika ada
    const savedHistory = localStorage.getItem('sitta_history_logs');
    if (savedHistory) {
      this.histori = JSON.parse(savedHistory);
    } else {
      // Dummy data awal
      this.histori = [
        { id: "DO2025-0001", tanggal: "2025-08-25 10:12", jenis: "Pengiriman", item: "PAKET IPS Dasar", qty: 1, penerima: "Rina Wulandari", status: "Kirim", admin: "Admin SITTA" },
        { id: "STK-001", tanggal: "2026-05-28 09:15", jenis: "Stok Awal", item: "EKMA4116", qty: 28, penerima: "-", status: "Aman", admin: "System" }
      ];
      this.saveHistoryToStorage();
    }
  },

  watch: {
    /**
     * WATCHER UTAMA (deep watcher): Memantau perubahan pada daftar 'stok' dan 'tracking'.
     * Setiap kali ada buku bertambah/dihapus atau status pengiriman diperbarui,
     * secara otomatis menyimpan kondisi terbaru ke localStorage secara persisten.
     */
    stok: {
      handler() {
        this.saveDataState();
      },
      deep: true
    },
    tracking: {
      handler() {
        this.saveDataState();
      },
      deep: true
    }
  },

  computed: {
    // Sapaan berdasarkan Waktu Real-Time
    greetingText() {
      const hour = new Date().getHours();
      if (hour >= 5 && hour < 11) return 'Selamat Pagi';
      if (hour >= 11 && hour < 15) return 'Selamat Siang';
      if (hour >= 15 && hour < 18) return 'Selamat Sore';
      return 'Selamat Malam';
    },

    // Nama depan pengguna untuk sapaan
    userFirstName() {
      return this.user && this.user.nama ? this.user.nama.split(' ')[0] : 'User';
    },

    // Avatar profil otomatis berdasarkan inisial nama
    userAvatar() {
      const name = this.user && this.user.nama ? this.user.nama : 'User';
      return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0F3460&color=fff&bold=true`;
    },

    // Tanggal hari ini terformat panjang
    currentDate() {
      const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
      return new Date().toLocaleDateString('id-ID', options);
    },

    // Total akumulasi stok buku yang tersedia secara real-time
    totalStok() {
      return this.stok.reduce((acc, item) => acc + item.qty, 0);
    },

    // Menghitung Jumlah DO Aktif, Sedang Dikirim, dan Selesai
    totalOrders() {
      return Object.keys(this.tracking).length;
    },
    shippingOrders() {
      return Object.values(this.tracking).filter(item => 
        item.status !== 'Selesai' && item.status !== 'Tiba di Tujuan'
      ).length;
    },
    completedOrders() {
      return Object.values(this.tracking).filter(item => 
        item.status === 'Selesai' || item.status === 'Tiba di Tujuan'
      ).length;
    },

    /**
     * GENERATE OTOMATIS NOMOR DO BARU
     * Format: DO + Tahun Berjalan + Urutan sequence (3 digit).
     * Contoh: DO2026-003
     */
    nextDoNumber() {
      const year = new Date().getFullYear();
      const count = Object.keys(this.tracking).length;
      const nextSequence = count + 1;
      return `DO${year}-${String(nextSequence).padStart(3, '0')}`;
    }
  },

  methods: {
    // ==========================================
    // UTILITY METHODS
    // ==========================================
    
    // Menampilkan pesan pop-up Toast
    showToast(message, isSuccess = false) {
      this.toast.message = message;
      this.toast.isSuccess = isSuccess;
      this.toast.show = true;
      
      // Sembunyikan otomatis setelah 3 detik
      setTimeout(() => {
        this.toast.show = false;
      }, 3000);
    },

    // Menyimpan kondisi data saat ini ke LocalStorage via Service
    saveDataState() {
      DataService.saveBahanAjarData({
        upbjjList: this.upbjjList,
        kategoriList: this.kategoriList,
        pengirimanList: this.pengirimanList,
        paket: this.paket,
        stok: this.stok,
        tracking: this.tracking
      });
    },

    // Menyimpan log histori transaksi ke LocalStorage
    saveHistoryToStorage() {
      localStorage.setItem('sitta_history_logs', JSON.stringify(this.histori));
    },

    // Mendapatkan waktu terformat untuk histori log
    getLogDateTime() {
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      return `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
    },

    // ==========================================
    // LOGIN & USER SESSIONS
    // ==========================================
    handleLogin() {
      if (!this.login.email.trim() || !this.login.password.trim()) {
        this.showToast("Email dan Password harus diisi!");
        return;
      }

      // Cari user di database pengguna (dataPengguna dari data.js)
      const foundUser = dataPengguna.find(u => 
        u.email.toLowerCase() === this.login.email.toLowerCase().trim() && 
        u.password === this.login.password.trim()
      );

      if (foundUser) {
        this.isLoggedIn = true;
        this.user = foundUser;
        localStorage.setItem('sitta_user_logged_in', JSON.stringify(foundUser));
        
        this.showToast(`Login Berhasil! Selamat datang ${foundUser.nama}.`, true);
        
        // Alihkan ke Dashboard
        setTimeout(() => {
          this.currentTab = 'dashboard';
        }, 1000);
      } else {
        this.showToast("Email atau Password salah!");
      }
    },

    logout() {
      this.isLoggedIn = false;
      this.user = { nama: 'Guest', role: 'Guest', lokasi: '-' };
      localStorage.removeItem('sitta_user_logged_in');
      this.currentTab = 'login';
      this.showToast("Anda telah keluar dari sistem.", true);
    },

    openModal(type) {
      this.modal = type;
    },

    closeModal() {
      this.modal = null;
    },

    submitForgot() {
      if (!this.forgotEmail.trim()) {
        this.showToast("Email wajib diisi!");
        return;
      }
      this.showToast("Tautan reset password telah dikirim ke email Anda!", true);
      this.forgotEmail = '';
      this.modal = null;
    },

    submitRegister() {
      if (!this.register.name.trim() || !this.register.email.trim() || !this.register.password.trim()) {
        this.showToast("Semua field wajib diisi!");
        return;
      }
      if (!this.register.email.endsWith('@ut.ac.id')) {
        this.showToast("Pendaftaran dibatasi hanya untuk email resmi UT (@ut.ac.id)!");
        return;
      }
      this.showToast("Pendaftaran berhasil! Silakan login menggunakan email terdaftar.", true);
      this.register = { name: '', email: '', password: '' };
      this.modal = null;
    },

    // Navigation Tab switching
    switchTab(tabName) {
      this.currentTab = tabName;
      this.isLaporanOpen = false; // Tutup dropdown
    },

    // ==========================================
    // DATA EVENT HANDLERS (STOCK CRUD)
    // ==========================================

    // Tambah buku baru
    onAddStok(item) {
      this.stok.push(item);
      
      // Catat ke Histori Transaksi
      this.histori.unshift({
        id: `ADD-${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
        tanggal: this.getLogDateTime(),
        jenis: "Buku Baru",
        item: item.kode,
        qty: item.qty,
        penerima: "-",
        status: "Masuk",
        admin: this.user.nama
      });
      this.saveHistoryToStorage();
    },

    // Edit buku
    onUpdateStok({ original, updated }) {
      const idx = this.stok.findIndex(b => b.kode === original.kode);
      if (idx !== -1) {
        // Tentukan jenis log (penyesuaian stok masuk/keluar)
        const diff = updated.qty - original.qty;
        let logStatus = "Update";
        if (diff > 0) logStatus = "Stok Masuk";
        if (diff < 0) logStatus = "Stok Keluar";

        // Ganti data asli secara reaktif
        Vue.set(this.stok, idx, updated);

        // Catat ke Histori Transaksi
        this.histori.unshift({
          id: `UPD-${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
          tanggal: this.getLogDateTime(),
          jenis: "Update Buku",
          item: updated.kode,
          qty: Math.abs(diff),
          penerima: "-",
          status: logStatus,
          admin: this.user.nama
        });
        this.saveHistoryToStorage();
      }
    },

    // Hapus buku
    onDeleteStok(item) {
      const idx = this.stok.findIndex(b => b.kode === item.kode);
      if (idx !== -1) {
        this.stok.splice(idx, 1);

        // Catat ke Histori Transaksi
        this.histori.unshift({
          id: `DEL-${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
          tanggal: this.getLogDateTime(),
          jenis: "Hapus Buku",
          item: item.kode,
          qty: item.qty,
          penerima: "-",
          status: "Dihapus",
          admin: this.user.nama
        });
        this.saveHistoryToStorage();
      }
    },

    // ==========================================
    // DATA EVENT HANDLERS (SHIPPING / DO TRACKING)
    // ==========================================

    // Membuat pemesanan DO baru
    onCreateOrder(orderPayload) {
      // Masukkan ke object tracking menggunakan Vue.set untuk menjaga reaktivitas
      Vue.set(this.tracking, orderPayload.nomorDO, orderPayload);

      // Kurangi stok buku secara otomatis jika ada buku di paket tersebut
      const selectedPkg = this.paket.find(p => p.kode === orderPayload.paket);
      if (selectedPkg && selectedPkg.isi) {
        selectedPkg.isi.forEach(bookCode => {
          const book = this.stok.find(b => b.kode === bookCode);
          if (book) {
            book.qty = Math.max(0, book.qty - 1); // kurangi 1 per pemesanan paket
          }
        });
      }

      // Catat ke Histori Transaksi
      this.histori.unshift({
        id: orderPayload.nomorDO,
        tanggal: this.getLogDateTime(),
        jenis: "Pemesanan Baru",
        item: selectedPkg ? selectedPkg.nama : orderPayload.paket,
        qty: 1,
        penerima: orderPayload.nama,
        status: "Kirim",
        admin: this.user.nama
      });
      this.saveHistoryToStorage();

      // Pindahkan tampilan ke halaman tracking untuk melihat DO yang baru dibuat
      setTimeout(() => {
        this.currentTab = 'tracking';
      }, 800);
    },

    // Memperbarui log status checkpoint pengiriman
    onUpdateTracking({ nomorDO, waktu, keterangan }) {
      if (this.tracking[nomorDO]) {
        // Tambahkan progress log ke perjalanan
        this.tracking[nomorDO].perjalanan.push({ waktu, keterangan });

        // Ubah status utama DO jika terindikasi selesai/tiba
        const ketLower = keterangan.toLowerCase();
        if (ketLower.includes('selesai') || ketLower.includes('tiba') || ketLower.includes('diterima')) {
          this.tracking[nomorDO].status = 'Tiba di Tujuan';
        } else if (this.tracking[nomorDO].status === 'Diproses') {
          this.tracking[nomorDO].status = 'Dalam Perjalanan';
        }

        // Catat ke Histori Transaksi
        this.histori.unshift({
          id: `TRK-${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
          tanggal: this.getLogDateTime(),
          jenis: "Update Tracking",
          item: nomorDO,
          qty: 0,
          penerima: this.tracking[nomorDO].nama,
          status: this.tracking[nomorDO].status,
          admin: this.user.nama
        });
        this.saveHistoryToStorage();
      }
    }
  }
});
