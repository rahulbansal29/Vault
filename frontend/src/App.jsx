import { useState } from "react";
import "./App.css";

function App() {
  // Session state only (no localStorage)
  const [wallet, setWallet] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [currentAccount, setCurrentAccount] = useState(null);
  const [balance, setBalance] = useState(null);
  
  // UI state
  const [loading, setLoading] = useState(false);
  const [showAccountSelector, setShowAccountSelector] = useState(false);
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [showImportWallet, setShowImportWallet] = useState(false);
  
  // Form state
  const [seedPhraseInput, setSeedPhraseInput] = useState("");
  const [accountCountInput, setAccountCountInput] = useState(1);
  const [privateKeyInput, setPrivateKeyInput] = useState("");
  const [sendAddress, setSendAddress] = useState("");
  const [sendAmount, setSendAmount] = useState("");
  const [airdropAmount, setAirdropAmount] = useState("1");
  const [checkAddress, setCheckAddress] = useState("");
  const [checkedBalance, setCheckedBalance] = useState(null);

  // ============ WALLET OPERATIONS ============

  const generateNewWallet = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:3001/wallet/generate");
      const data = await res.json();
      
      // Set wallet with seed phrase (can add accounts)
      setWallet({
        mnemonic: data.mnemonic,
        canAddAccounts: true, // Flag to show "Add Account" button
      });
      
      // Create Account 1 automatically
      setAccounts([{ ...data, accountIndex: 0 }]);
      setCurrentAccount({ ...data, accountIndex: 0 });
      checkBalance(data.publicKey);
    } catch (_error) {
      alert("Error generating wallet");
    }
    setLoading(false);
  };

  // ============ LOGIN WITH SEED PHRASE ============

  const loadAccountsFromSeedPhrase = async () => {
    if (!seedPhraseInput.trim()) {
      alert("Please enter your seed phrase");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("http://localhost:3001/wallet/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          mnemonic: seedPhraseInput.trim(), 
          count: 1  // Load only 1 account
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        alert(error.error || "Invalid seed phrase");
        setLoading(false);
        return;
      }

      const accountsData = await res.json();
      setAccounts(accountsData);
      setWallet({
        mnemonic: seedPhraseInput.trim(),
        canAddAccounts: true,
      });
      setCurrentAccount(accountsData[0]);
      checkBalance(accountsData[0].publicKey);
      setSeedPhraseInput(""); // Clear input after loading
    } catch (_error) {
      alert("Error loading accounts");
    }
    setLoading(false);
  };

  // ============ ADD NEW ACCOUNT ============

  const addNewAccount = async () => {
    if (!wallet || !wallet.mnemonic) {
      alert("No seed phrase available");
      return;
    }

    setLoading(true);
    try {
      const nextIndex = accounts.length;
      const res = await fetch("http://localhost:3001/wallet/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          mnemonic: wallet.mnemonic, 
          accountIndex: nextIndex 
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        alert(error.error || "Error creating account");
        setLoading(false);
        return;
      }

      const newAccount = await res.json();
      const updatedAccounts = [...accounts, newAccount];
      setAccounts(updatedAccounts);
      setShowAddAccount(false);
      alert(`Account ${nextIndex + 1} created successfully!`);
    } catch (_error) {
      alert("Error adding account");
    }
    setLoading(false);
  };

  // ============ BALANCE & TRANSACTIONS ============

  const checkBalance = async (address = currentAccount?.publicKey) => {
    if (!address) return;

    setLoading(true);
    try {
      const res = await fetch(`http://localhost:3001/balance/${address}`);
      const data = await res.json();
      setBalance(data.balance);
    } catch (error) {
      alert("Error checking balance");
    }
    setLoading(false);
  };

  const requestAirdrop = async () => {
    if (!currentAccount) return;

    setLoading(true);
    try {
      const res = await fetch("http://localhost:3001/airdrop", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: currentAccount.publicKey,
          amount: parseFloat(airdropAmount),
        }),
      });

      const data = await res.json();
      if (data.success) {
        alert(data.message);
        checkBalance();
      } else {
        alert(data.error || "Airdrop failed");
      }
    } catch (_error) {
      alert("Error requesting airdrop");
    }
    setLoading(false);
  };

  const sendSol = async () => {
    if (!currentAccount || !sendAddress.trim() || !sendAmount) return;

    setLoading(true);
    try {
      const res = await fetch("http://localhost:3001/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          privateKey: currentAccount.privateKey,
          toAddress: sendAddress.trim(),
          amount: parseFloat(sendAmount),
        }),
      });

      const data = await res.json();
      if (data.success) {
        alert(data.message);
        setSendAddress("");
        setSendAmount("");
        checkBalance();
      } else {
        alert(data.error || "Transaction failed");
      }
    } catch (_error) {
      alert("Error sending SOL");
    }
    setLoading(false);
  };

  const checkAnyBalance = async () => {
    if (!checkAddress.trim()) return;

    setLoading(true);
    try {
      const res = await fetch(`http://localhost:3001/balance/${checkAddress.trim()}`);
      const data = await res.json();
      setCheckedBalance(data.balance);
    } catch (error) {
      alert("Error checking balance");
    }
    setLoading(false);
  };

  // ============ LOGOUT ============

  const logout = () => {
    setWallet(null);
    setAccounts([]);
    setCurrentAccount(null);
    setBalance(null);
    setSeedPhraseInput("");
    setAccountCountInput(1);
    setPrivateKeyInput("");
    setSendAddress("");
    setSendAmount("");
    setAirdropAmount("1");
    setCheckAddress("");
    setCheckedBalance(null);
    setShowAccountSelector(false);
    setShowAddAccount(false);
    setShowImportWallet(false);
  };

  // ============ LANDING PAGE (NOT LOGGED IN) ============

  if (!wallet) {
    return (
      <div className="landing-container">
        <div className="vault-header">
          <div className="vault-logo">💎</div>
          <h1 className="vault-title">VAULT</h1>
          <p className="vault-subtitle">The next generation of secure, multi-chain web3 wallets.</p>
          <p className="vault-tagline">Simple. Secure. Beautiful.</p>
        </div>

        <div className="button-group">
          <button 
            className="primary-btn" 
            onClick={generateNewWallet} 
            disabled={loading}
          >
            {loading ? <span><span className="loader"></span>Creating...</span> : '+ Create New Wallet'}
          </button>
          <button 
            className="primary-btn" 
            onClick={() => setShowImportWallet(!showImportWallet)}
          >
            ↓ Import Wallet
          </button>
        </div>

        {/* Import Wallet Section */}
        {showImportWallet && (
          <div style={{ marginTop: 40 }}>
            {/* Import Seed Phrase */}
            <div className="card">
              <div className="card-title">🔑 Import with Seed Phrase</div>
              <div className="card-content">
                <p style={{ marginBottom: 15, color: '#ccc', fontSize: '0.9rem' }}>
                  Enter your 12-word seed phrase to load your account
                </p>
                <textarea
                  className="form-textarea"
                  placeholder="Enter your 12-word seed phrase (words separated by spaces)"
                  value={seedPhraseInput}
                  onChange={(e) => setSeedPhraseInput(e.target.value)}
                  style={{ marginBottom: 15 }}
                />
                
                <button 
                  className="primary-btn"
                  onClick={loadAccountsFromSeedPhrase} 
                  disabled={loading || !seedPhraseInput.trim()}
                  style={{ width: '100%', marginBottom: 10 }}
                >
                  {loading ? <span><span className="loader"></span>Loading...</span> : 'Load My Account'}
                </button>
                <button 
                  className="secondary-btn"
                  onClick={() => setShowImportWallet(false)}
                  style={{ width: '100%' }}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    );
  }

  // ============ DASHBOARD (LOGGED IN) ============

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1 className="dashboard-title">💎 VAULT</h1>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {accounts.length > 1 && (
            <button 
              className="secondary-btn" 
              onClick={() => setShowAccountSelector(true)}
              style={{ padding: '12px 20px', minWidth: 'auto' }}
            >
              👥 Accounts ({accounts.length})
            </button>
          )}
          {wallet.canAddAccounts && (
            <button 
              className="secondary-btn" 
              onClick={() => setShowAddAccount(true)}
              style={{ padding: '12px 20px', minWidth: 'auto' }}
            >
              ➕ Add Account
            </button>
          )}
          <button className="logout-btn" onClick={logout}>← Logout</button>
        </div>
      </div>

      {/* Account Selector Modal */}
      {showAccountSelector && accounts.length > 1 && (
        <div className="modal-overlay">
          <div className="card" style={{ maxWidth: 700, maxHeight: '80vh', overflowY: 'auto' }}>
            <div className="card-title">👥 Select Account</div>
            <div className="card-content">
              {accounts.map((account, index) => (
                <div 
                  key={account.publicKey}
                  className="account-item"
                  onClick={() => {
                    setCurrentAccount(account);
                    setShowAccountSelector(false);
                    checkBalance(account.publicKey);
                  }}
                  style={{
                    borderColor: currentAccount.publicKey === account.publicKey ? 'rgba(255, 255, 255, 0.6)' : 'rgba(255, 255, 255, 0.15)',
                    background: currentAccount.publicKey === account.publicKey ? 'rgba(255, 255, 255, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                  }}
                >
                  <div className="account-info">
                    <div className="account-label">
                      Account {index + 1} {currentAccount.publicKey === account.publicKey && '(Current)'}
                    </div>
                    <div className="account-address">{account.publicKey}</div>
                  </div>
                </div>
              ))}
              <button 
                className="secondary-btn" 
                onClick={() => setShowAccountSelector(false)}
                style={{ marginTop: 20, width: '100%' }}
              >
                ✕ Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Account Modal */}
      {showAddAccount && (
        <div className="modal-overlay">
          <div className="card" style={{ maxWidth: 600 }}>
            <div className="card-title">➕ Create New Account</div>
            <div className="card-content">
              <p style={{ marginBottom: 20, color: '#ccc' }}>
                This will create Account {accounts.length + 1} from your seed phrase.
              </p>
              <button 
                className="primary-btn"
                onClick={addNewAccount} 
                disabled={loading}
                style={{ width: '100%', marginBottom: 10 }}
              >
                {loading ? <span><span className="loader"></span>Creating...</span> : 'Create Account'}
              </button>
              <button 
                className="secondary-btn"
                onClick={() => setShowAddAccount(false)}
                style={{ width: '100%' }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Current Account Info */}
      <div className="card">
        <div className="card-title">👛 Current Account</div>
        <div className="card-content">
          <div className="info-row">
            <span className="info-label">Account</span>
            <span className="info-value">Account {accounts.indexOf(currentAccount) + 1} of {accounts.length}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Public Address</span>
            <span className="info-value">{currentAccount?.publicKey}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Private Key</span>
            <span className="info-value" style={{ fontFamily: 'monospace', fontSize: '0.75rem', wordBreak: 'break-all' }}>
              {currentAccount?.privateKey}
            </span>
          </div>
          {wallet.mnemonic && (
            <div className="info-row">
              <span className="info-label">Seed Phrase</span>
              <span className="info-value" style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>
                {wallet.mnemonic}
              </span>
            </div>
          )}
          <div className="info-row">
            <span className="info-label">Balance</span>
            <div>
              <div className="balance-display">
                {balance !== null ? `${balance.toFixed(4)} SOL` : "Loading..."}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Request Airdrop */}
      <div className="card">
        <div className="card-title">💰 Request Airdrop</div>
        <div className="card-content">
          <div className="input-group">
            <input 
              type="number"
              className="form-input"
              placeholder="Amount (SOL)"
              value={airdropAmount}
              onChange={(e) => setAirdropAmount(e.target.value)}
            />
            <button 
              className="primary-btn"
              onClick={requestAirdrop}
              disabled={loading}
            >
              {loading ? <span><span className="loader"></span>Airdropping...</span> : 'Request'}
            </button>
          </div>
        </div>
      </div>

      {/* Send SOL */}
      <div className="card">
        <div className="card-title">📤 Send SOL</div>
        <div className="card-content">
          <input 
            type="text"
            className="form-input"
            placeholder="Recipient Address"
            value={sendAddress}
            onChange={(e) => setSendAddress(e.target.value)}
            style={{ marginBottom: 10 }}
          />
          <div className="input-group">
            <input 
              type="number"
              className="form-input"
              placeholder="Amount (SOL)"
              value={sendAmount}
              onChange={(e) => setSendAmount(e.target.value)}
            />
            <button 
              className="primary-btn"
              onClick={sendSol}
              disabled={loading}
            >
              {loading ? <span><span className="loader"></span>Sending...</span> : 'Send'}
            </button>
          </div>
        </div>
      </div>

      {/* Check Balance */}
      <div className="card">
        <div className="card-title">🔍 Check Balance</div>
        <div className="card-content">
          <div className="input-group">
            <input 
              type="text"
              className="form-input"
              placeholder="Enter Address"
              value={checkAddress}
              onChange={(e) => setCheckAddress(e.target.value)}
            />
            <button 
              className="secondary-btn"
              onClick={checkAnyBalance}
              disabled={loading}
            >
              Check
            </button>
          </div>
          {checkedBalance !== null && (
            <div style={{ marginTop: 15, padding: '15px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', color: '#ccc' }}>
              Balance: <strong style={{ color: '#fff' }}>{checkedBalance.toFixed(4)} SOL</strong>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
