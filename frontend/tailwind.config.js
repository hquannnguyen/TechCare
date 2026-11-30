/** Tokens are locked in frontend/AGENTS.md. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: { extend: {
    fontFamily: {
      display: ['Lora', 'Georgia', 'serif'],
      sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
    },
    colors: { canvas:'#FAF9F5', parchment:'#F2F0EA', surface:'#FFFFFF', ink:{950:'#141413'}, terracotta:{600:'#C45D3A'} },
    boxShadow: { card:'0 2px 8px rgb(20 20 19 / 0.025)', floating:'0 20px 60px rgb(20 20 19 / 0.14)' },
    transitionTimingFunction: { tactile:'cubic-bezier(0.23, 1, 0.32, 1)' },
  } },
  plugins: [],
};
