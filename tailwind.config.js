/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // 参照卡 pop 风格色板(直接复用,保持 GalGame 视觉一致性)
        'pop-black': '#1a1a1a',
        'pop-yellow': '#ffe066',
        'pop-pink': '#ff6b9d',
        'pop-cyan': '#5ce1e6',
        'pop-purple': '#a259ff',
        'pop-green': '#7bed9f',
        'pop-orange': '#ffa502',
        'pop-red': '#ff4757',
        // 本卡定制色(青梅竹马/樱粉色调)
        'qiansha-pink': '#f28ba8',
        'qiansha-cream': '#ffd9a0',
        'qiansha-blush': '#ffe0e8',
      },
      fontFamily: {
        sans: ['"PingFang SC"', '"Microsoft YaHei"', '"Hiragino Sans"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
