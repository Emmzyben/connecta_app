# Connecta - Dating & Social Discovery App

Connecta is a modern, premium dating and social discovery application built with **React Native** and **Expo**. It features a unique "Immersive Mood" profile system, real-time messaging, and location-based matching.

## 📱 Features

### 🌟 Core Experience
*   **Immersive Mood Profiles**: User profiles dynamically change color and theme based on their self-selected "Daily Mood," creating a personalized and engaging visual experience.
*   **Smart Matching**: Discover users based on preferences, location, and lifestyle choices.
*   **Real-time Interactions**: Instant messaging and live status updates using Socket.io.

### 💬 Social & Community
*   **Private Chat**: 1-on-1 messaging with media support.
*   **Group Chats**: Join communities and interest-based groups.
*   **Likes & Favorites**: Express interest with likes, super likes, and favorites.

### 💎 Premium Features
*   **Subscription Plans**: Monthly, quarterly, and annual subscription tiers.
*   **Stripe Integration**: Secure payment processing for premium upgrades.
*   **Enhanced Visibility**: See who likes you and get unlimited swipes.

## 🛠 Tech Stack

*   **Framework**: [React Native](https://reactnative.dev/) with [Expo](https://expo.dev/) (SDK 50+)
*   **Navigation**: Expo Router (File-based routing)
*   **Styling**: StyleSheet & React Native Elements
*   **Backend Integration**: Connects to a Node.js/Express backend & Firebase Realtime Database.
*   **Media Storage**: Integration with IPFS (Pinata) for decentralized storage.
*   **Payments**: Stripe (`@stripe/stripe-react-native`).

## 🚀 Getting Started

### Prerequisites
*   Node.js (v18 or newer)
*   npm or yarn
*   Expo Go app on your physical device (iOS/Android)

### Installation

1.  **Clone the repository**
    ```bash
    git clone https://github.com/Emmzyben/connecta_app.git
    cd connecta_app
    ```

2.  **Install dependencies**
    ```bash
    npm install
    # or
    yarn install
    ```

3.  **Configuration**
    Create a `.env` file in the root directory (if not already present) or ensure `config/baseUrl.js` points to your backend server.

4.  **Run the App**
    ```bash
    npx expo start
    ```
    *   Scan the QR code with **Expo Go** (Android) or the Camera app (iOS).
    *   Press `a` to run on Android Emulator.
    *   Press `i` to run on iOS Simulator.

## 🏗 Building for Production

This project uses **EAS Build** for creating production binaries.

1.  **Install EAS CLI**
    ```bash
    npm install -g eas-cli
    ```

2.  **Configure Build**
    Ensure `eas.json` is configured for your build profile.

3.  **Upload Secrets**
    If your build requires `google-services.json` or environment variables, upload them to EAS:
    ```bash
    npx eas secret:create --scope project --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json
    ```

4.  **Run Build**
    ```bash
    npx eas build --profile production --platform android
    # or
    npx eas build --profile production --platform ios
    ```

## 📂 Project Structure

*   **/app**: Main source code (Screens & Navigation)
    *   **/tabs**: Main tab navigation (Home, Matches, Chat, Profile)
    *   **/auth**: Authentication screens
    *   **/user**: User profile details
*   **/components**: Reusable UI components
*   **/hooks**: Custom React hooks (Data fetching, Context)
*   **/config**: App configuration & constants

## 🤝 Contributing

1.  Fork the repository
2.  Create your feature branch (`git checkout -b feature/AmazingFeature`)
3.  Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4.  Push to the branch (`git push origin feature/AmazingFeature`)
5.  Open a Pull Request

## 📄 License

This project is licensed under the MIT License.
