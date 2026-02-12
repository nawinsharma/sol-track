/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        solana: {
          green: "#14F195",
          dark: "#0a0a1a",
          card: "#0f0f23",
          border: "#222",
        },
      },
    },
  },
  plugins: [],
}

