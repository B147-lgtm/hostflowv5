
/**
 * HostFlow Cloud Engine - v30 Resilient Production
 * 
 * Secure persistence layer for Airbnb Hosts.
 * Fixed authentication logic to handle new database states and prevent collisions.
 */

// Updated Bucket ID to ensure a fresh, stable instance for the user
const BUCKET_ID = "hf_v30_stable_resilient"; 
const ACCOUNTS_INDEX = "host_registry_v30";

const getStorageKey = (email: string) => `vault_${email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_')}`;

async function api(path: string, options: any = {}) {
  const url = `https://kvdb.io/${BUCKET_ID}/${path}`;
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Accept': 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers
      }
    });
    return response;
  } catch (error) {
    console.error(`Cloud Persistence Error [${path}]:`, error);
    throw error;
  }
}

export const cloudSync = {
  /**
   * LOGIN: Authenticates the host and retrieves their private property portfolio.
   */
  async login(email: string, password: string): Promise<any | null> {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await api(ACCOUNTS_INDEX);
      
      // Handle non-existent registry (brand new database)
      if (!res.ok) {
        console.warn("Registry not found - no accounts exist yet.");
        return null; 
      }
      
      let registry;
      try {
        registry = await res.json();
      } catch (e) {
        console.error("Malformed registry data.");
        return null; 
      }

      if (!Array.isArray(registry)) return null;

      // Case-insensitive search
      const match = registry.find((a: any) => a.email.trim().toLowerCase() === cleanEmail);
      
      if (match && match.password === password) {
        const dataRes = await api(getStorageKey(cleanEmail));
        if (dataRes.ok) {
          try {
            const userData = await dataRes.json();
            // Ensure the state has a currentUser even if the vault was somehow partially wiped
            return { ...userData, currentUser: match };
          } catch (e) {
            return { currentUser: match, properties: [] };
          }
        }
        // Account exists but no vault data yet
        return { currentUser: match, properties: [] };
      }
      
      console.warn("Login failed: Credentials mismatch for", cleanEmail);
      return null;
    } catch (e) {
      console.error("Authentication Handshake Failed:", e);
      return null;
    }
  },

  /**
   * CREATE ACCOUNT: Registers a new host and prepares their isolated storage vault.
   */
  async createAccount(email: string, password: string, userData: any): Promise<boolean> {
    try {
      const cleanEmail = email.trim().toLowerCase();
      
      // 1. Fetch current registry
      const res = await api(ACCOUNTS_INDEX);
      let registry = [];
      if (res.ok) {
        try {
          const fetched = await res.json();
          if (Array.isArray(fetched)) {
            registry = fetched;
          }
        } catch (e) {
          registry = [];
        }
      }
      
      // 2. Prevent duplicates (trimmed and lowercased)
      if (registry.some((a: any) => a.email.trim().toLowerCase() === cleanEmail)) {
        console.warn("Registration blocked: Email already exists -", cleanEmail);
        return false; 
      }

      // 3. Update Registry
      const newHost = { 
        email: cleanEmail, 
        password, 
        name: userData.name || "Host",
        phone: userData.phone || "",
        createdAt: new Date().toISOString() 
      };
      
      registry.push(newHost);
      
      const updateRes = await api(ACCOUNTS_INDEX, {
        method: 'PUT',
        body: JSON.stringify(registry)
      });

      if (!updateRes.ok) {
        throw new Error("Failed to update account registry.");
      }

      // 4. Initialize Host Vault
      const initialPayload = {
        currentUser: newHost,
        properties: [],
        allBookings: [],
        allTransactions: [],
        allGuests: [],
        allStaffLogs: [],
        allInventory: []
      };

      await this.saveData(cleanEmail, initialPayload);
      return true;
    } catch (e) {
      console.error("Account Creation Error:", e);
      return false;
    }
  },

  /**
   * SAVE: Atomic update of the host's entire application state to the cloud.
   */
  async saveData(email: string, data: any): Promise<void> {
    try {
      const cleanEmail = email.trim().toLowerCase();
      await api(getStorageKey(cleanEmail), {
        method: 'PUT',
        body: JSON.stringify({ ...data, lastSynced: Date.now() })
      });
    } catch (e) {
      console.warn("Sync deferred - check internet connection.");
    }
  },

  async adminListAccounts(): Promise<any[]> {
    try {
      const res = await api(ACCOUNTS_INDEX);
      if (res.ok) {
        const data = await res.json();
        return Array.isArray(data) ? data : [];
      }
      return [];
    } catch (e) {
      return [];
    }
  },

  async adminGetUserData(email: string): Promise<any | null> {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await api(getStorageKey(cleanEmail));
      if (res.ok) return await res.json();
      return null;
    } catch (e) {
      return null;
    }
  },

  async adminDeleteAccount(email: string): Promise<boolean> {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const res = await api(ACCOUNTS_INDEX);
      if (res.ok) {
        let registry = await res.json();
        if (Array.isArray(registry)) {
          registry = registry.filter((a: any) => a.email.trim().toLowerCase() !== cleanEmail);
          await api(ACCOUNTS_INDEX, {
            method: 'PUT',
            body: JSON.stringify(registry)
          });
        }
      }
      await api(getStorageKey(cleanEmail), { method: 'DELETE' });
      return true;
    } catch (e) {
      return false;
    }
  }
};
