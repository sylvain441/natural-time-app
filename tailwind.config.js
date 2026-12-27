/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{vue,js}"],
  theme: {
    extend: {
      fontFamily: { title: ['"Playfair Display"', 'Georgia', 'serif'] },
      colors: { 'nt-yellow-dark': '#ffd700' },
    },
  },
}
