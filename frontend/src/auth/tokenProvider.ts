import { PublicClientApplication, InteractionRequiredAuthError } from '@azure/msal-browser';
import { msalConfig, apiTokenRequest } from './msalConfig';

export const msalInstance = new PublicClientApplication(msalConfig);

let initialized: Promise<void> | null = null;
const ensureInitialized = (): Promise<void> => {
  if (!initialized) initialized = msalInstance.initialize();
  return initialized;
};

export async function acquireApiAccessToken(): Promise<string | null> {
  if (!apiTokenRequest.scopes.length) return null;

  await ensureInitialized();
  const account = msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0];
  if (!account) return null;

  try {
    const result = await msalInstance.acquireTokenSilent({
      ...apiTokenRequest,
      account,
    });
    return result.accessToken;
  } catch (err) {
    if (err instanceof InteractionRequiredAuthError) {
      const result = await msalInstance.acquireTokenPopup(apiTokenRequest);
      return result.accessToken;
    }
    console.error('Failed to acquire API access token:', err);
    return null;
  }
}
