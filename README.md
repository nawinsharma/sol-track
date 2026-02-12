# SolTrack

A modern, feature-rich Solana wallet explorer built with React Native and Expo. Track wallet balances, SPL tokens, and transaction history with a beautiful, intuitive interface.

![SolTrack](https://img.shields.io/badge/Solana-Wallet%20Explorer-14F195?style=for-the-badge&logo=solana)
![React Native](https://img.shields.io/badge/React%20Native-0.81.5-61DAFB?style=for-the-badge&logo=react)
![Expo](https://img.shields.io/badge/Expo-54.0-000020?style=for-the-badge&logo=expo)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript)

## Video:

https://github.com/user-attachments/assets/e4dcb0ae-3c9b-4286-9668-2ca0779fdef0



## Features

### Wallet Exploration

- **Real-time Balance Tracking** - View SOL balance with formatted display
- **SPL Token Support** - Browse all SPL tokens held by a wallet
- **Transaction History** - View recent transactions with status indicators
- **Quick Search** - Fast wallet address lookup with search history

### Modern UI/UX

- **Dark Theme** - Beautiful dark mode optimized for Solana branding
- **Card-based Layout** - Clean, organized information display
- **Responsive Design** - Works seamlessly on iOS, Android, and Web
- **Smooth Animations** - Polished interactions and transitions

### 🛠️ Advanced Features

- **Copy to Clipboard** - One-tap copy for addresses and token mints
- **Search History** - Quick access to recently searched wallets
- **External Links** - Direct links to Solscan for detailed views
- **Refresh Functionality** - Update wallet data on demand
- **Loading States** - Clear feedback during data fetching
- **Error Handling** - User-friendly error messages

### Dashboard Stats

- **Balance Overview** - Formatted SOL balance display
- **Token Count** - Total SPL tokens held
- **Transaction Count** - Recent transaction summary
- **Visual Indicators** - Status icons for transactions

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- Expo Go app on your mobile device (for testing)
- iOS Simulator (Mac) or Android Studio (for emulator)

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd sol-track
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Start the development server**

   ```bash
   npm start
   # or
   npx expo start
   ```

4. **Run on your device**
   - **iOS**: Press `i` in the terminal or scan QR code with Camera app
   - **Android**: Press `a` in the terminal or scan QR code with Expo Go app
   - **Web**: Press `w` in the terminal

## 📱 Usage

### Searching a Wallet

1. Enter a Solana wallet address in the search bar
2. Tap the search button or press Enter
3. View balance, tokens, and transactions instantly

### Features Guide

- **Copy Address**: Tap the copy icon next to any address
- **View on Solscan**: Tap "View on Solscan" to open detailed view
- **Refresh Data**: Tap the refresh icon in the header
- **Search History**: Tap any recent search chip to quickly reload
- **Transaction Details**: Tap any transaction to view on Solscan

## 🏗️ Project Structure

```
sol-track/
├── App.tsx                 # Main application component
├── app.json                # Expo configuration
├── package.json            # Dependencies and scripts
├── tailwind.config.js      # Tailwind CSS configuration
├── metro.config.js         # Metro bundler configuration
├── babel.config.js         # Babel configuration
├── global.css              # Global Tailwind styles
├── nativewind-env.d.ts    # TypeScript definitions
└── assets/                 # Images and static assets
```

## 🛠️ Tech Stack

- **Framework**: React Native 0.81.5
- **Build Tool**: Expo SDK 54
- **Language**: TypeScript 5.9
- **Styling**: NativeWind (Tailwind CSS for React Native)
- **Icons**: Expo Vector Icons (Ionicons)
- **State Management**: React Hooks (useState)
- **API**: Solana JSON-RPC API

## 📦 Key Dependencies

- `expo` - Expo SDK for React Native development
- `react-native` - React Native framework
- `nativewind` - Tailwind CSS for React Native
- `expo-clipboard` - Clipboard functionality
- `@expo/vector-icons` - Icon library
- `tailwindcss` - Utility-first CSS framework

## 🎨 Styling

This project uses **NativeWind** (Tailwind CSS for React Native) for styling. All styles are defined using Tailwind utility classes directly in components.

### Custom Colors

The app uses a custom Solana color palette defined in `tailwind.config.js`:

- `solana-dark`: `#0a0a1a` - Main background
- `solana-card`: `#0f0f23` - Card backgrounds
- `solana-green`: `#14F195` - Solana brand green
- `solana-border`: `#222` - Border color

## 🔧 Configuration

### Environment Variables

Currently uses the public Solana RPC endpoint. For production, consider using a dedicated RPC provider:

```typescript
const RPC = "https://api.mainnet-beta.solana.com";
```

### Build Configuration

Edit `app.json` to customize:

- App name and slug
- Bundle identifiers
- Icons and splash screens
- Platform-specific settings

## 📝 Scripts

- `npm start` - Start Expo development server
- `npm run android` - Start on Android emulator
- `npm run ios` - Start on iOS simulator
- `npm run web` - Start web version
- `npm run lint` - Run ESLint

## 🚧 Development

### Adding New Features

1. Create feature branch
2. Implement changes
3. Test on iOS, Android, and Web
4. Submit pull request

### Code Style

- Use TypeScript for type safety
- Follow React Native best practices
- Use Tailwind utility classes for styling
- Maintain consistent component structure

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 🙏 Acknowledgments

- Solana Foundation for the amazing blockchain
- Expo team for the excellent development platform
- NativeWind for bringing Tailwind to React Native
- Solscan for providing the block explorer
