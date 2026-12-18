import { UserProfile } from "../../types";

const SESSION_KEY = "wovenbanaras_session_state";

export const sessionManager = {
  /**
   * Session state is now handled exclusively by Firebase Authentication.
   */
  saveSession(user: UserProfile): void {
    // No-op
  },

  /**
   * Retrieve saved user session state.
   */
  getSavedSession(): UserProfile | null {
    return null;
  },

  /**
   * Clear user session from storage.
   */
  clearSession(): void {
    // No-op
  }
};
