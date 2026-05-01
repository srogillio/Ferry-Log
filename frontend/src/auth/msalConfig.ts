import { Configuration, LogLevel } from '@azure/msal-browser';

const tenantId = import.meta.env.VITE_AZURE_TENANT_ID as string;
const clientId = import.meta.env.VITE_AZURE_SPA_CLIENT_ID as string;
const apiScope = import.meta.env.VITE_AZURE_API_SCOPE as string;

if (!tenantId || !clientId || !apiScope) {
  console.warn(
    'MSAL config incomplete. Set VITE_AZURE_TENANT_ID, VITE_AZURE_SPA_CLIENT_ID, and VITE_AZURE_API_SCOPE.'
  );
}

export const msalConfig: Configuration = {
  auth: {
    clientId: clientId ?? '',
    authority: tenantId ? `https://login.microsoftonline.com/${tenantId}` : '',
    redirectUri: window.location.origin,
    postLogoutRedirectUri: window.location.origin,
  },
  cache: {
    cacheLocation: 'sessionStorage',
    storeAuthStateInCookie: false,
  },
  system: {
    loggerOptions: {
      logLevel: LogLevel.Warning,
      loggerCallback: (level, message) => {
        if (level <= LogLevel.Warning) console.log(`[MSAL] ${message}`);
      },
      piiLoggingEnabled: false,
    },
  },
};

export const loginRequest = {
  scopes: ['openid', 'profile', 'email'],
};

export const apiTokenRequest = {
  scopes: apiScope ? [apiScope] : [],
};
