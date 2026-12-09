(() => {
  const config = window.STUDYFLOW_CONFIG;
  const STORAGE_KEY = "studyflow-sbhs-auth";
  const STATE_KEY = "studyflow-oauth-state";
  const VERIFIER_KEY = "studyflow-pkce-verifier";

  function base64url(bytes) {
    let binary = "";
    bytes.forEach(byte => binary += String.fromCharCode(byte));
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function randomString(length = 64) {
    return base64url(crypto.getRandomValues(new Uint8Array(length)));
  }

  async function makeChallenge(verifier) {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
    return base64url(new Uint8Array(digest));
  }

  function readTokens() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); }
    catch { return null; }
  }

  function saveTokens(tokens) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tokens));
  }

  function clearTokens() {
    localStorage.removeItem(STORAGE_KEY);
  }

  function ensureConfig() {
    if (!config?.clientId || config.clientId === "PASTE_YOUR_SBHS_APP_ID_HERE") {
      throw new Error("Add the App ID from My SBHS Apps to config.js first.");
    }
  }

  async function connect() {
    ensureConfig();
    const state = randomString(32);
    const verifier = randomString(64);
    const challenge = await makeChallenge(verifier);
    sessionStorage.setItem(STATE_KEY, state);
    sessionStorage.setItem(VERIFIER_KEY, verifier);

    const url = new URL(config.authorizeEndpoint);
    const params = new URLSearchParams({
      response_type: "code",
      client_id: config.clientId,
      redirect_uri: config.redirectUri,
      scope: "all-ro",
      state,
      code_challenge: challenge,
      code_challenge_method: "S256"
    });
    url.search = params.toString();
    location.assign(url.toString());
  }

  async function tokenRequest(body) {
    const response = await fetch(config.tokenEndpoint, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.error_description || result.error || `Token request failed (HTTP ${response.status}).`);
    }
    if (!result.access_token) throw new Error("SBHS did not return an access token.");
    return result;
  }

  async function getAccessToken(forceRefresh = false) {
    ensureConfig();
    const tokens = readTokens();
    if (!tokens) throw new Error("Connect your SBHS account first.");

    if (!forceRefresh && tokens.accessToken && tokens.expiresAt > Date.now() + 60000) {
      return tokens.accessToken;
    }
    if (!tokens.refreshToken) {
      clearTokens();
      throw new Error("Your SBHS session has expired. Please reconnect.");
    }

    const body = new URLSearchParams({
      grant_type: "refresh_token",
      client_id: config.clientId,
      refresh_token: tokens.refreshToken
    });
    const result = await tokenRequest(body);
    const updated = {
      accessToken: result.access_token,
      refreshToken: result.refresh_token || tokens.refreshToken,
      expiresAt: Date.now() + Number(result.expires_in || 3600) * 1000
    };
    saveTokens(updated);
    return updated.accessToken;
  }

  async function get(endpoint) {
    let token = await getAccessToken();
    const request = () => fetch(config.apiBase + endpoint.replace(/^\/+/, ""), {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }
    });

    let response = await request();
    if (response.status === 401) {
      token = await getAccessToken(true);
      response = await request();
    }
    if (!response.ok) {
      throw new Error(`SBHS API returned HTTP ${response.status} for ${endpoint}.`);
    }
    return response.json();
  }

  window.StudyFlowPortal = {
    connect,
    get,
    isConnected: () => Boolean(readTokens()?.accessToken || readTokens()?.refreshToken),
    disconnect: clearTokens
  };
})();
