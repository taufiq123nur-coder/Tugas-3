/**
 * do-tracking.js
 * Komponen <do-tracking> untuk melacak pengiriman Delivery Order (DO).
 * Menyediakan form pencarian dengan trigger Enter dan Esc, visualisasi riwayat perjalanan (timeline),
 * serta formulir bagi petugas untuk menambah status log perjalanan logistik secara real-time.
 */

Vue.component('do-tracking', function (resolve, reject) {
  fetch('templates/do-tracking.html')
    .then(res => {
      if (!res.ok) throw new Error("Gagal mengambil template do-tracking");
      return res.text();
    })
    .then(html => {
      resolve({
        template: html,
        props: {
          tracking: {
            type: Object,
            required: true
          },
          paket: {
            type: Array,
            required: true
          }
        },
        data() {
          return {
            searchInput: '',
            searchQuery: '',
            selectedDO: null,
            newLogDescription: ''
          };
        },
        watch: {
          /**
           * WATCHER 3: Memantau perubahan pada data 'tracking' (deep watcher).
           * Jika ada DO baru yang ditambahkan (misal dari form pemesanan),
           * komponen ini otomatis memindai dan menyeleksi DO terbaru tersebut
           * agar pengguna langsung melihat hasil inputnya secara interaktif.
           */
          tracking: {
            handler(newVal) {
              console.log("Watcher: Data tracking diperbarui!");
              const doList = Object.values(newVal);
              if (doList.length > 0) {
                // Jika selectedDO belum di-set, default pilih yang paling baru
                if (!this.selectedDO) {
                  this.selectedDO = doList[doList.length - 1];
                } else {
                  // Sinkronisasi data selectedDO dengan versi terbaru dari prop
                  const currentId = this.selectedDO.nomorDO;
                  if (newVal[currentId]) {
                    this.selectedDO = newVal[currentId];
                  }
                }
              }
            },
            deep: true,
            immediate: true
          }
        },
        computed: {
          // Mengubah object tracking menjadi array agar bisa ditampilkan dengan v-for
          trackingArray() {
            return Object.values(this.tracking);
          },

          // Daftar DO yang sudah disaring berdasarkan pencarian (Nomor DO atau NIM)
          displayedDOs() {
            const list = this.trackingArray;
            if (!this.searchQuery) {
              return list;
            }
            const query = this.searchQuery.toLowerCase().trim();
            return list.filter(item => 
              item.nomorDO.toLowerCase().includes(query) || 
              (item.nim && item.nim.toLowerCase().includes(query))
            );
          }
        },
        methods: {
          // Melakukan pencarian saat ditekan Enter atau tombol Lacak
          handleSearch() {
            this.searchQuery = this.searchInput.trim();
            if (this.searchQuery) {
              this.$emit('show-toast', `Menyaring hasil pelacakan untuk "${this.searchQuery}"`, true);
              // Jika ada hasil saringan, otomatis pilih baris pertama
              if (this.displayedDOs.length > 0) {
                this.selectedDO = this.displayedDOs[0];
              } else {
                this.selectedDO = null;
              }
            }
          },

          // Mereset pencarian saat ditekan Esc atau tombol Batal
          handleReset() {
            this.searchInput = '';
            this.searchQuery = '';
            this.$emit('show-toast', 'Pencarian pelacakan di-reset!', true);
            // Default pilih DO yang paling terakhir dimasukkan
            const list = this.trackingArray;
            if (list.length > 0) {
              this.selectedDO = list[list.length - 1];
            } else {
              this.selectedDO = null;
            }
          },

          // Memilih item DO dari panel daftar sebelah kiri
          selectDO(item) {
            this.selectedDO = item;
            this.newLogDescription = '';
          },

          // Menentukan badge warna status
          getStatusBadgeClass(status) {
            if (status === 'Selesai' || status === 'Tiba di Tujuan') return 'badge-success';
            if (status === 'Diproses' || status === 'Penerimaan') return 'badge-warning';
            return 'badge-primary'; // Dalam perjalanan
          },

          // Mengambil nama paket berdasarkan kodenya
          getPackageName(code) {
            const p = this.paket.find(pkg => pkg.kode === code);
            return p ? p.nama : code;
          },

          // Menambahkan log perjalanan logistik baru
          addProgressLog() {
            if (!this.selectedDO) return;
            if (!this.newLogDescription.trim()) {
              this.$emit('show-toast', 'Keterangan progress log tidak boleh kosong!');
              return;
            }

            const description = this.newLogDescription.trim();
            const timeStr = this.getFormattedDateTime();

            // Emit event update-tracking ke root app agar disimpan permanen
            this.$emit('update-tracking', {
              nomorDO: this.selectedDO.nomorDO,
              waktu: timeStr,
              keterangan: description
            });

            this.newLogDescription = '';
            this.$emit('show-toast', 'Progress logistik berhasil ditambahkan!', true);
          },

          // Helper pembantu mendapatkan waktu terformat untuk status log baru
          getFormattedDateTime() {
            const now = new Date();
            const pad = (num) => String(num).padStart(2, '0');
            
            const dateStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
            const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
            
            return `${dateStr} ${timeStr}`;
          }
        }
      });
    })
    .catch(err => {
      console.error(err);
      resolve({
        template: '<div>Gagal memuat komponen do-tracking</div>'
      });
    });
});
