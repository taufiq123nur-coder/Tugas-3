/**
 * order-form.js
 * Komponen <order-form> untuk merekam pesanan Delivery Order (DO) baru.
 * Otomatis mengisi harga total dan info isi paket bahan ajar yang dipesan,
 * serta menawarkan opsi ekspedisi dependen berdasarkan daerah UPBJJ.
 */

Vue.component('order-form', function (resolve, reject) {
  fetch('templates/order-form.html')
    .then(res => {
      if (!res.ok) throw new Error("Gagal mengambil template order-form");
      return res.text();
    })
    .then(html => {
      resolve({
        template: html,
        props: {
          paket: {
            type: Array,
            required: true
          },
          upbjjList: {
            type: Array,
            required: true
          },
          stok: {
            type: Array,
            required: true
          },
          nextDoNumber: {
            type: String,
            required: true
          }
        },
        data() {
          return {
            newDO: {
              nim: '',
              nama: '',
              upbjj: '',
              ekspedisi: '',
              paket: '',
              total: 0,
              isiPaket: []
            }
          };
        },
        watch: {
          /**
           * WATCHER 2: Memantau perubahan field 'newDO.paket'.
           * Ketika pengguna memilih paket bahan ajar, watcher secara otomatis
           * mencocokkan harga paket dan mengambil isi buku di dalamnya.
           */
          'newDO.paket': function (newVal) {
            console.log(`Watcher: newDO.paket berubah menjadi "${newVal}"`);
            if (newVal) {
              const selectedPkg = this.paket.find(p => p.kode === newVal);
              if (selectedPkg) {
                this.newDO.total = selectedPkg.harga;
                this.newDO.isiPaket = selectedPkg.isi || [];
              }
            } else {
              this.newDO.total = 0;
              this.newDO.isiPaket = [];
            }
          },

          /**
           * WATCHER TAMBAHAN: Memantau perubahan UT-Daerah (newDO.upbjj)
           * untuk me-reset pilihan ekspedisi jika daerahnya diganti.
           */
          'newDO.upbjj': function (newVal) {
            this.newDO.ekspedisi = ''; // Reset ekspedisi jika daerah berubah
          }
        },
        computed: {
          /**
           * DEPENDENT OPTION: Menyaring daftar ekspedisi yang tersedia berdasarkan UT Daerah.
           * Wilayah Jakarta/Surabaya memiliki lebih banyak opsi logistik dibandingkan daerah lain.
           */
          availableExpeditions() {
            if (!this.newDO.upbjj) return [];
            
            const daerahLengkap = ['Jakarta', 'Surabaya'];
            if (daerahLengkap.includes(this.newDO.upbjj)) {
              return ['JNE Regular', 'JNE Express', 'TIKI Regular', 'Pos Indonesia'];
            } else {
              return ['JNE Regular', 'Pos Indonesia'];
            }
          },

          // Hitung total harga secara aman menggunakan computed property
          computedTotal() {
            if (!this.newDO.paket) return 0;
            const selectedPkg = this.paket.find(p => p.kode === this.newDO.paket);
            return selectedPkg ? selectedPkg.harga : 0;
          },

          // Mendapatkan tanggal hari ini terformat
          formattedCurrentDate() {
            const today = new Date();
            const options = { year: 'numeric', month: 'long', day: 'numeric' };
            return today.toLocaleDateString('id-ID', options);
          }
        },
        methods: {
          // Mengambil judul buku dari array stok berdasarkan kode buku
          getBookTitleByCode(code) {
            const book = this.stok.find(b => b.kode === code);
            return book ? book.judul : 'Buku Kurikulum UT';
          },

          // Mengirimkan data DO baru ke Root
          submitOrder() {
            // Validasi Input Sederhana
            if (!this.newDO.nim.trim() || !this.newDO.nama.trim()) {
              this.$emit('show-toast', 'NIM dan Nama Penerima wajib diisi!');
              return;
            }
            if (!this.newDO.upbjj || !this.newDO.ekspedisi || !this.newDO.paket) {
              this.$emit('show-toast', 'Silakan lengkapi pilihan Daerah, Ekspedisi, dan Paket!');
              return;
            }

            // Emit event order ke root untuk ditambahkan ke database tracking
            const payload = {
              nomorDO: this.nextDoNumber,
              nim: this.newDO.nim.trim(),
              nama: this.newDO.nama.trim(),
              upbjj: this.newDO.upbjj,
              ekspedisi: this.newDO.ekspedisi,
              paket: this.newDO.paket,
              total: this.computedTotal, // Menggunakan computedTotal agar pasti terisi dan valid
              tanggalKirim: new Date().toISOString().split('T')[0], // format: YYYY-MM-DD
              status: 'Dalam Perjalanan', // status awal
              perjalanan: [
                {
                  waktu: this.getFormattedDateTime(),
                  keterangan: `Penerimaan di Loket: ${this.newDO.upbjj.toUpperCase()}`
                }
              ]
            };

            this.$emit('create-order', payload);

            // Reset Form ke keadaan semula
            this.newDO = {
              nim: '',
              nama: '',
              upbjj: '',
              ekspedisi: '',
              paket: '',
              total: 0,
              isiPaket: []
            };

            this.$emit('show-toast', 'Pemesanan Delivery Order berhasil diproses!', true);
          },

          // Helper mendapatkan waktu terformat untuk log perjalanan awal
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
        template: '<div>Gagal memuat komponen order-form</div>'
      });
    });
});
