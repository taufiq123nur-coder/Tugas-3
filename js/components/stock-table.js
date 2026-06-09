/**
 * stock-table.js
 * Komponen utama <ba-stock-table> untuk mengelola daftar stok bahan ajar.
 * Menyediakan filter daerah, filter kategori (dependent), filter re-order,
 * fitur pencarian, pengurutan, serta fungsi CRUD lengkap dengan modal popup.
 */

Vue.component('ba-stock-table', function (resolve, reject) {
  fetch('templates/stock-table.html')
    .then(res => {
      if (!res.ok) throw new Error("Gagal mengambil template stock-table");
      return res.text();
    })
    .then(html => {
      resolve({
        template: html,
        props: {
          stok: {
            type: Array,
            required: true
          },
          upbjjList: {
            type: Array,
            required: true
          },
          kategoriList: {
            type: Array,
            required: true
          }
        },
        data() {
          return {
            searchQuery: '',
            filterUPBJJ: '',
            filterKategori: '',
            filterReorder: false,
            sortBy: 'judul',
            showAddModal: false,
            showEditModal: false,
            // Template data awal untuk buku baru
            newItem: {
              kode: '',
              judul: '',
              kategori: '',
              upbjj: '',
              lokasiRak: '',
              harga: 0,
              qty: 0,
              safety: 5,
              catatanHTML: ''
            },
            // Penampung item yang sedang disunting
            editingItem: null,
            originalItemRef: null // Menyimpan referensi objek asli untuk update
          };
        },
        watch: {
          /**
           * WATCHER 1: Memantau perubahan filter UT-Daerah (filterUPBJJ).
           * Jika filter daerah di-reset (kosong), maka filter kategori yang dependen
           * juga otomatis di-reset menjadi kosong.
           */
          filterUPBJJ(newVal) {
            console.log(`Watcher: filterUPBJJ berubah menjadi "${newVal}"`);
            if (!newVal) {
              this.filterKategori = '';
            }
          }
        },
        computed: {
          /**
           * Menerapkan List Rendering dan penanganan filter serta pengurutan data.
           * Dioptimalkan agar tidak melakukan re-computation yang sia-sia.
           */
          filteredStok() {
            let result = [...this.stok];

            // 1. Filter Pencarian (Kode atau Judul)
            if (this.searchQuery) {
              const query = this.searchQuery.toLowerCase().trim();
              result = result.filter(item => 
                item.kode.toLowerCase().includes(query) || 
                item.judul.toLowerCase().includes(query)
              );
            }

            // 2. Filter Daerah (UPBJJ)
            if (this.filterUPBJJ) {
              result = result.filter(item => item.upbjj === this.filterUPBJJ);
            }

            // 3. Filter Kategori (Hanya jalan jika UPBJJ dipilih, sesuai v-if di template)
            if (this.filterUPBJJ && this.filterKategori) {
              result = result.filter(item => item.kategori === this.filterKategori);
            }

            // 4. Filter Re-order (qty < safety ATAU qty == 0)
            if (this.filterReorder) {
              result = result.filter(item => item.qty <= item.safety || item.qty <= 0);
            }

            // 5. Pengurutan (Sorting)
            result.sort((a, b) => {
              if (this.sortBy === 'judul') {
                return a.judul.localeCompare(b.judul);
              } else if (this.sortBy === 'qty') {
                return b.qty - a.qty; // Stok terbanyak ke tersedikit
              } else if (this.sortBy === 'harga') {
                return b.harga - a.harga; // Harga tertinggi ke terendah
              }
              return 0;
            });

            return result;
          }
        },
        methods: {
          // Mereset seluruh filter ke keadaan awal
          resetFilters() {
            this.searchQuery = '';
            this.filterUPBJJ = '';
            this.filterKategori = '';
            this.filterReorder = false;
            this.sortBy = 'judul';
            this.$emit('show-toast', 'Filter berhasil di-reset!', true);
          },

          // Penanganan Modal Tambah
          openAddModal() {
            this.newItem = {
              kode: '',
              judul: '',
              kategori: '',
              upbjj: '',
              lokasiRak: '',
              harga: 0,
              qty: 0,
              safety: 5,
              catatanHTML: ''
            };
            this.showAddModal = true;
          },
          closeAddModal() {
            this.showAddModal = false;
          },
          submitAdd() {
            // Validasi Input Sederhana
            if (!this.newItem.kode.trim() || !this.newItem.judul.trim()) {
              this.$emit('show-toast', 'Kode dan Judul Buku wajib diisi!');
              return;
            }
            if (!this.newItem.kategori || !this.newItem.upbjj) {
              this.$emit('show-toast', 'Kategori dan UT-Daerah wajib dipilih!');
              return;
            }
            if (this.newItem.harga < 0 || this.newItem.qty < 0 || this.newItem.safety < 0) {
              this.$emit('show-toast', 'Nilai angka tidak boleh negatif!');
              return;
            }

            // Cek duplikasi kode
            const exists = this.stok.some(item => item.kode.toUpperCase() === this.newItem.kode.toUpperCase().trim());
            if (exists) {
              this.$emit('show-toast', `Buku dengan kode ${this.newItem.kode} sudah terdaftar!`);
              return;
            }

            // Normalisasi kode ke huruf kapital
            this.newItem.kode = this.newItem.kode.toUpperCase().trim();
            this.newItem.judul = this.newItem.judul.trim();

            // Emit event untuk disimpan di komponen root
            this.$emit('add-stok', { ...this.newItem });
            this.showAddModal = false;
            this.$emit('show-toast', 'Bahan ajar baru berhasil ditambahkan!', true);
          },

          // Penanganan Modal Edit
          openEditModal(item) {
            // Salin objek agar perubahan sementara di modal tidak langsung merubah data utama
            this.editingItem = { ...item };
            this.originalItemRef = item;
            this.showEditModal = true;
          },
          closeEditModal() {
            this.showEditModal = false;
            this.editingItem = null;
            this.originalItemRef = null;
          },
          submitEdit() {
            if (!this.editingItem) return;

            // Validasi Input Sederhana
            if (!this.editingItem.judul.trim()) {
              this.$emit('show-toast', 'Judul Buku wajib diisi!');
              return;
            }
            if (!this.editingItem.kategori || !this.editingItem.upbjj) {
              this.$emit('show-toast', 'Kategori dan UT-Daerah wajib dipilih!');
              return;
            }
            if (this.editingItem.harga < 0 || this.editingItem.qty < 0 || this.editingItem.safety < 0) {
              this.$emit('show-toast', 'Nilai angka tidak boleh negatif!');
              return;
            }

            this.editingItem.judul = this.editingItem.judul.trim();

            // Emit event update dengan referensi objek asli dan data yang baru
            this.$emit('update-stok', {
              original: this.originalItemRef,
              updated: this.editingItem
            });

            this.showEditModal = false;
            this.editingItem = null;
            this.originalItemRef = null;
            this.$emit('show-toast', 'Data buku berhasil diperbarui!', true);
          },

          // Penanganan Hapus Item
          deleteItem(item) {
            if (confirm(`Apakah Anda yakin ingin menghapus buku "${item.judul}" (${item.kode})?`)) {
              this.$emit('delete-stok', item);
              this.$emit('show-toast', 'Buku berhasil dihapus!', true);
            }
          }
        }
      });
    })
    .catch(err => {
      console.error(err);
      resolve({
        template: '<div>Gagal memuat komponen stock-table</div>'
      });
    });
});
