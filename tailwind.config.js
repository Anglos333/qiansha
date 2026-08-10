/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // ui.html 新设计:glassmorphism 暗色基调
        'glass-dark': '#101426',
        'glass-bg': 'rgba(16, 20, 38, 0.65)',
        'glass-border': 'rgba(255, 255, 255, 0.12)',
        'accent-pink': '#FF758C',
        'accent-purple': '#A18CD1',
        'accent-lavender': '#FBC2EB',
        'text-main': '#F0F4F8',
        'text-sub': 'rgba(240, 244, 248, 0.65)',
        // 旧 pop 色板保留(部分组件/兜底)
        'pop-black': '#1a1a1a',
        'pop-yellow': '#ffe066',
        'pop-pink': '#ff6b9d',
        'pop-cyan': '#5ce1e6',
        'pop-purple': '#a259ff',
        'pop-green': '#7bed9f',
        'pop-orange': '#ffa502',
        'pop-red': '#ff4757',
      },
      fontFamily: {
        sans: ['"PingFang SC"', '"Microsoft YaHei"', '"Hiragino Sans"', '"Meiryo"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
        'glow-pink': '0 0 20px rgba(255, 117, 140, 0.25)',
        'glow-dialog': '0 20px 50px rgba(0,0,0,0.5)',
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%': { transform: 'translateX(-4px)' },
          '40%': { transform: 'translateX(4px)' },
          '60%': { transform: 'translateX(-3px)' },
          '80%': { transform: 'translateX(2px)' },
        },
        bounceSoft: {
          '0%, 100%': { transform: 'translateY(0)', opacity: '0.6' },
          '50%': { transform: 'translateY(-6px)', opacity: '1', textShadow: '0 0 10px var(--pink-accent)' },
        },
      },
      animation: {
        shake: 'shake 0.3s ease-in-out',
        'bounce-soft': 'bounceSoft 1.2s infinite ease-in-out',
      },
    },
  },
  plugins: [],
}