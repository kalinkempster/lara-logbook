import { makeStore } from '../lib/store.js';
import { makeVault } from '../lib/vault.js';
export const { GET, PUT } = makeVault(makeStore('vault.json'), process.env.SETUP_CODE);
