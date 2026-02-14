import express from "express";
import cors from "cors";
import bs58 from "bs58";
import { generateWallet, recoverWallet, recoverMultipleAccounts } from "./generateSeed.js";
import {
  Connection,
  PublicKey,
  Keypair,
  Transaction,
  SystemProgram,
  LAMPORTS_PER_SOL,
  sendAndConfirmTransaction,
} from "@solana/web3.js";

const app = express();
app.use(cors());
app.use(express.json());

const connection = new Connection("https://api.devnet.solana.com");

// Generate new wallet
app.get("/wallet/generate", (req, res) => {
  res.json(generateWallet());
});

// Login with existing mnemonic
app.post("/wallet/login", (req, res) => {
  try {
    const { mnemonic, accountIndex = 0 } = req.body;
    const wallet = recoverWallet(mnemonic, accountIndex);
    res.json(wallet);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Login with private key
app.post("/wallet/recover-private-key", (req, res) => {
  try {
    const { privateKey } = req.body;
    
    if (!privateKey || privateKey.trim().length === 0) {
      return res.status(400).json({ error: "Private key is required" });
    }

    const key = privateKey.trim();
    let secretKeyBuffer;

    console.log(`\n========== PRIVATE KEY IMPORT ==========`);
    console.log(`Key length: ${key.length} chars`);
    console.log(`First 15 chars: ${key.substring(0, 15)}`);

    // Try hex format first (exactly 64 characters)
    if (key.length === 64 && /^[0-9a-fA-F]{64}$/i.test(key)) {
      console.log(`✓ Detected format: HEX`);
      secretKeyBuffer = Buffer.from(key, "hex");
      console.log(`✓ Decoded to ${secretKeyBuffer.length} bytes`);
    } 
    // Try Base58 format
    else {
      console.log(`✓ Detected format: BASE58 (trying to decode)`);
      try {
        secretKeyBuffer = bs58.decode(key);
        console.log(`✓ Successfully decoded to ${secretKeyBuffer.length} bytes`);
      } catch (err) {
        console.log(`✗ Failed to decode as Base58: ${err.message}`);
        return res.status(400).json({ error: `Invalid Base58 format: ${err.message}` });
      }
    }

    console.log(`Buffer length: ${secretKeyBuffer.length} bytes`);
    console.log(`Buffer (hex): ${secretKeyBuffer.toString('hex').substring(0, 20)}...`);

    try {
      // Try to create keypair
      const keypair = Keypair.fromSecretKey(secretKeyBuffer);
      console.log(`✓ Keypair created successfully!`);
      console.log(`Public Address: ${keypair.publicKey.toBase58()}`);
      console.log(`========================================\n`);

      res.json({
        publicKey: keypair.publicKey.toBase58(),
        privateKey: keypair.secretKey.toString("hex"),
        accountIndex: -1,
      });
    } catch (err) {
      console.log(`✗ Cannot create keypair from buffer: ${err.message}`);
      console.log(`This usually means the key is not a valid Solana keypair`);
      console.log(`========================================\n`);
      return res.status(400).json({ 
        error: `Invalid keypair: ${err.message}. Key must be a valid Solana private key.` 
      });
    }
  } catch (err) {
    console.log(`✗ Unexpected error: ${err.message}`);
    console.log(`========================================\n`);
    res.status(400).json({ error: `Error: ${err.message}` });
  }
});

// Get all accounts from mnemonic
app.post("/wallet/accounts", async (req, res) => {
  try {
    const { mnemonic, count = 5 } = req.body;
    const accounts = recoverMultipleAccounts(mnemonic, count);
    
    // Get balances for all accounts
    const accountsWithBalance = await Promise.all(
      accounts.map(async (account) => {
        try {
          const publicKey = new PublicKey(account.publicKey);
          const balanceLamports = await connection.getBalance(publicKey);
          return {
            ...account,
            balance: balanceLamports / LAMPORTS_PER_SOL,
          };
        } catch (err) {
          return {
            ...account,
            balance: 0,
          };
        }
      })
    );

    res.json(accountsWithBalance);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Check balance
app.get("/balance/:address", async (req, res) => {
  try {
    const publicKey = new PublicKey(req.params.address);
    const balanceLamports = await connection.getBalance(publicKey);

    res.json({
      balance: balanceLamports / LAMPORTS_PER_SOL,
    });
  } catch (err) {
    res.status(400).json({ error: "Invalid address" });
  }
});

// Request airdrop
app.post("/airdrop", async (req, res) => {
  try {
    const { address, amount } = req.body;
    const publicKey = new PublicKey(address);

    const signature = await connection.requestAirdrop(
      publicKey,
      amount * LAMPORTS_PER_SOL
    );

    await connection.confirmTransaction(signature);

    res.json({
      success: true,
      signature,
      message: `Airdropped ${amount} SOL`,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Send SOL
app.post("/send", async (req, res) => {
  try {
    const { privateKey, toAddress, amount } = req.body;

    const fromKeypair = Keypair.fromSecretKey(
      Buffer.from(privateKey, "hex")
    );
    const toPublicKey = new PublicKey(toAddress);

    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: fromKeypair.publicKey,
        toPubkey: toPublicKey,
        lamports: amount * LAMPORTS_PER_SOL,
      })
    );

    const signature = await sendAndConfirmTransaction(
      connection,
      transaction,
      [fromKeypair]
    );

    res.json({
      success: true,
      signature,
      message: `Sent ${amount} SOL`,
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.listen(3001, () => {
  console.log("Server running on http://localhost:3001");
});
