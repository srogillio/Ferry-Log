import { useMsal } from '@azure/msal-react';
import { loginRequest } from './msalConfig';

export function SignInButton() {
  const { instance } = useMsal();
  return (
    <button
      type="button"
      className="primary-button"
      onClick={() => instance.loginRedirect(loginRequest).catch(console.error)}
    >
      Sign in with Microsoft
    </button>
  );
}

export function SignOutButton() {
  const { instance } = useMsal();
  return (
    <button
      type="button"
      onClick={() => instance.logoutRedirect().catch(console.error)}
    >
      Sign out
    </button>
  );
}
