# 💎 Vault — Solana Web3 Wallet

Vault is a simple, secure, and beautiful Solana wallet web application. It lets you create and manage Solana accounts on the **Devnet**, check balances, request airdrops, and send SOL — all from your browser.

---

## ✨ Features

- **Create a new wallet** — generates a BIP-39 mnemonic seed phrase and derives your first Solana account automatically.
- **Import an existing wallet** — restore accounts using your 12-word seed phrase.
- **Multiple accounts** — derive additional accounts (Account 2, 3, …) from the same seed phrase.
- **Check balance** — view the SOL balance of any address on Devnet.
- **Request airdrop** — fund your Devnet wallet with test SOL.
- **Send SOL** — transfer SOL to any Solana Devnet address.

---

## 🏗️ Project Structure

```
Vault/
├── backend/          # Node.js + Express API
│   ├── server.js     # REST API endpoints
│   ├── generateSeed.js  # BIP-39 / HD key derivation logic
│   └── package.json
│
└── frontend/         # React + Vite UI
    ├── src/
    │   ├── App.jsx   # Main application component
    │   ├── App.css   # Styling
    │   └── main.jsx  # Entry point
    └── package.json
```

---

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher

### 1. Start the Backend

```bash
cd backend
npm install
node server.js
```

The API server will start on **http://localhost:3001**.

### 2. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

The React app will be available at **http://localhost:5173**.

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/wallet/generate` | Generate a new wallet (mnemonic + keypair) |
| `POST` | `/wallet/login` | Derive an account from a mnemonic at a given index |
| `POST` | `/wallet/accounts` | Derive multiple accounts from a mnemonic |
| `POST` | `/wallet/recover-private-key` | Import a wallet using a raw private key (hex or Base58) |
| `GET` | `/balance/:address` | Get the SOL balance of an address |
| `POST` | `/airdrop` | Request a Devnet SOL airdrop |
| `POST` | `/send` | Send SOL to another address |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite |
| Backend | Node.js, Express 5 |
| Blockchain | Solana Web3.js (Devnet) |
| Cryptography | BIP-39, ed25519-hd-key, bs58 |

---

## ⚠️ Disclaimer

This project is intended for **educational and development purposes only**. It connects to the Solana **Devnet** — do not use it with real funds or on Mainnet.
