/**
 * app-modal.js
 * Komponen modal serbaguna berbasis slot yang mudah digunakan kembali.
 *
 * Penggunaan:
 * <app-modal :show="showModal" @close="showModal = false">
 *   <template v-slot:header><h3>Judul</h3></template>
 *   <template v-slot:body><p>Konten</p></template>
 *   <template v-slot:footer><button @click="showModal = false">Tutup</button></template>
 * </app-modal>
 */

Vue.component('app-modal', function (resolve, reject) {
  fetch('templates/app-modal.html')
    .then(res => {
      if (!res.ok) throw new Error("Gagal mengambil template app-modal");
      return res.text();
    })
    .then(html => {
      resolve({
        template: html,
        props: {
          show: {
            type: Boolean,
            default: false
          }
        }
      });
    })
    .catch(err => {
      console.error(err);
      // Fallback modal sederhana jika terjadi error
      resolve({
        template: `
          <div class="stok-modal" :class="{ show: show }">
            <div class="stok-content">
              <span class="close" @click="$emit('close')">&times;</span>
              <slot name="header"></slot>
              <slot name="body"></slot>
              <slot name="footer"></slot>
            </div>
          </div>
        `,
        props: ['show']
      });
    });
});
