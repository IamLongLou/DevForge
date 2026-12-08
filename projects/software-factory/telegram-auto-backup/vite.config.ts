/**
 * Vite configuration cho scaffold React ở project root dùng bởi Google AI Studio.
 *
 * Phạm vi: preview/build scaffold, plugin React + Tailwind, alias import và hành vi HMR.
 * Đây không phải cấu hình build của UI production tại apps/desktop/renderer/.
 * Các workaround tại đây phải được kiểm tra trước khi sửa vì chúng phục vụ môi trường
 * sandbox/builder và không tự động áp dụng cho desktop package.
 */
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Workaround cho scaffold AI Studio: một số ảnh được sinh ra được tham chiếu bằng URL
      // root-relative như /src/assets/images/... nên không đi qua module graph của Vite.
      // Copy thư mục asset sang dist để các URL đó tiếp tục hoạt động sau build.
      // Chỉ bỏ workaround khi đã chuyển mọi asset sang import/public path và build xác nhận ổn.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // AI Studio có thể đặt DISABLE_HMR=true trong lúc agent chỉnh sửa file. Khi đó tắt HMR
      // để tránh preview refresh liên tục/flicker; giữ hmr và watch đồng bộ với nhau.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Tắt file watcher cùng lúc để giảm CPU khi HMR bị tắt cho phiên chỉnh sửa scaffold.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
