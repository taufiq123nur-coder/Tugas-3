/**
 * status-badge.js
 * Komponen kustom untuk menampilkan badge status stok (Aman, Menipis, Kosong)
 * berdasarkan nilai qty (jumlah stok) dan safety (batas stok aman).
 *
 * Penggunaan: <status-badge :qty="item.qty" :safety="item.safety"></status-badge>
 */

Vue.component('status-badge', function (resolve, reject) {
  fetch('templates/status-badge.html')
    .then(res => {
      if (!res.ok) throw new Error("Gagal mengambil template status-badge");
      return res.text();
    })
    .then(html => {
      resolve({
        template: html,
        props: {
          qty: {
            type: Number,
            required: true
          },
          safety: {
            type: Number,
            required: true
          }
        },
        computed: {
          badgeText() {
            if (this.qty <= 0) return 'Kosong';
            if (this.qty <= this.safety) return 'Menipis';
            return 'Aman';
          },
          badgeClass() {
            if (this.qty <= 0) return 'badge-danger';
            if (this.qty <= this.safety) return 'badge-warning';
            return 'badge-success';
          },
          badgeIcon() {
            if (this.qty <= 0) return 'fa-exclamation-triangle';
            if (this.qty <= this.safety) return 'fa-exclamation-circle';
            return 'fa-check-circle';
          }
        }
      });
    })
    .catch(err => {
      console.error(err);
      // Fallback template sederhana jika terjadi error loading file HTML
      resolve({
        template: `<span class="badge" :class="qty <= 0 ? 'badge-danger' : (qty <= safety ? 'badge-warning' : 'badge-success')">
          {{ qty <= 0 ? 'Kosong' : (qty <= safety ? 'Menipis' : 'Aman') }}
        </span>`,
        props: ['qty', 'safety']
      });
    });
});
