import type { Guide } from "@/lib/schema";
import { REDIRECT_CURRENT, REDIRECT_LEGACY, hasOAuth, type ComposioFacts } from "@/lib/composio";
import { CopyBlock, CopyValue } from "./Copy";

// Composio's side of the job. Every fact here is read from Composio's docs, not from the model:
//   the toolkit page (auth schemes, managed app, redirect URI)
//   /docs/authentication/custom-app-vs-managed-app, /programmatic-auth-configs, /white-labeling-authentication
//   /docs/migration-guide/managed-to-own-app
const D = "https://docs.composio.dev/docs";

export type Need = "skip" | "own" | "no-oauth" | "unknown";
export function need(f: ComposioFacts | null | undefined): Need {
  if (!f) return "unknown";
  if (!hasOAuth(f)) return "no-oauth";
  return f.managed === "yes" ? "skip" : "own";
}
export const NEED_LABEL: Record<Need, string> = {
  skip: "Managed app exists",
  own: "Own app required",
  "no-oauth": "No OAuth app",
  unknown: "Not on Composio",
};

/** The first thing on the page: does a Composio developer need this guide at all? */
export function ComposioVerdict({ g }: { g: Guide }) {
  const f = g.composio;
  const n = need(f);
  const body: Record<Need, React.ReactNode> = {
    skip: (
      <>
        <b>You can skip this guide today.</b> Composio runs a managed {g.name} OAuth app, so you can connect users with
        no provider setup. Come back when you need your name on the consent screen, a scope outside Composio&apos;s
        approved set, or your own rate limit. Users reconnect once when you move, so move early if you expect volume.
      </>
    ),
    own: (
      <>
        <b>You need this guide.</b> Composio has no managed {g.name} OAuth app. Your users cannot connect until you
        register your own app and put its credentials in a custom auth config.
      </>
    ),
    "no-oauth": (
      <>
        <b>There is no OAuth app to set up.</b> Composio connects {g.name} with {f?.authSchemes.join(" or ")}. Create
        the credential and put it in an auth config. Nothing goes to a provider for review.
      </>
    ),
    unknown: (
      <>
        <b>{g.name} has no Composio toolkit page.</b> The provider steps below apply to any OAuth client. Check the
        toolkit catalog before you plan around Composio.
      </>
    ),
  };
  return (
    <div className={`cv cv-${n}`}>
      <span className="lab">On Composio · {NEED_LABEL[n]}</span>
      <p>{body[n]}</p>
      {f ? (
        <p className="small">
          Read from{" "}
          <a href={f.url} target="_blank" rel="noreferrer noopener">
            Composio&apos;s {g.name} toolkit page
          </a>{" "}
          on {f.checkedAt}: auth {f.authSchemes.join(", ")}; managed OAuth app: {f.managed}. <a href="#composio">Jump to the auth config</a>.
        </p>
      ) : null}
    </div>
  );
}

export function ComposioPanel({ g }: { g: Guide }) {
  const f = g.composio;
  const n = need(f);
  if (!f || n === "unknown") return null;
  const redirect = f.redirectUri ?? REDIRECT_CURRENT;
  const upper = f.slug.toUpperCase();
  const scheme = n === "no-oauth" ? f.authSchemes[0] : "OAUTH2";
  const body =
    n === "no-oauth"
      ? `curl -X POST https://backend.composio.dev/api/v3.1/auth_configs \\
  -H "x-api-key: $COMPOSIO_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "toolkit": {"slug": "${f.slug}"},
    "auth_config": {
      "type": "use_custom_auth",
      "authScheme": "${scheme}",
      "name": "${g.name}",
      "credentials": {}
    }
  }'`
      : `curl -X POST https://backend.composio.dev/api/v3.1/auth_configs \\
  -H "x-api-key: $COMPOSIO_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "toolkit": {"slug": "${f.slug}"},
    "auth_config": {
      "type": "use_custom_auth",
      "authScheme": "OAUTH2",
      "name": "${g.name}",
      "credentials": {
        "client_id": "'"$${upper}_CLIENT_ID"'",
        "client_secret": "'"$${upper}_CLIENT_SECRET"'",
        "oauth_redirect_uri": "${redirect}"
      }
    }
  }'`;
  const session = `const session = await composio.create("user_123", {
  authConfigs: { ${f.slug}: "ac_your_${f.slug}_config" },
});`;

  return (
    <section className="block" id="composio">
      <h2>Finish in Composio</h2>
      <p className="sub">
        {n === "no-oauth"
          ? "The credential is half the job. Composio must know about it, and the session must use it."
          : "The provider app is half the job. Composio must know about it, and the session must use it."}
      </p>
      <div className="cmp">
        <div className="cmp-head">
          <b>Custom auth config for {g.name}</b>
          <span className="lab">Source: Composio docs, {f.checkedAt}</span>
        </div>
        <div className="cmp-body">
          {n !== "no-oauth" ? (
            <div>
              <h4>1. Two URLs, two jobs</h4>
              <div className="cmp-why">
                <div>
                  <b>Provider redirect URI</b>
                  Paste this into the provider&apos;s console. It must equal <code className="in">oauth_redirect_uri</code>{" "}
                  in the auth config, character for character, or the provider answers{" "}
                  <code className="in">redirect_uri_mismatch</code>.
                  <br />
                  <CopyValue value={redirect} label="redirect URI" />
                  <span className="small muted">
                    {redirect === REDIRECT_LEGACY
                      ? ` Composio's ${g.name} page uses this legacy URL, which stays supported. The current one is ${REDIRECT_CURRENT}. Pick one and set it in both places.`
                      : ` Some toolkit pages still show the legacy ${REDIRECT_LEGACY}. Pick one and set it in both places.`}
                  </span>
                </div>
                <div>
                  <b>Your app&apos;s callback URL</b>
                  This sends the browser back to your product after the connection. You pass it as{" "}
                  <code className="in">callbackUrl</code> when you create the Connect Link. It never goes into the
                  provider&apos;s console.
                </div>
              </div>
            </div>
          ) : null}
          <div>
            <h4>{n === "no-oauth" ? "1" : "2"}. Create the auth config</h4>
            <p className="small muted" style={{ marginBottom: 8 }}>
              {n === "no-oauth"
                ? `Pass empty credentials when each user supplies their own ${scheme} at connect time.`
                : "Keep the client secret in your server environment. The response holds an id that starts with ac_."}
            </p>
            <CopyBlock text={body} label="auth config request" />
          </div>
          <div>
            <h4>{n === "no-oauth" ? "2" : "3"}. Pass the id in the session</h4>
            <p className="small muted" style={{ marginBottom: 8 }}>
              An auth config that no session names does nothing. Toolkits you leave out keep using managed auth.
            </p>
            <CopyBlock text={session} label="session code" />
          </div>
          {n !== "no-oauth" ? (
            <div>
              <h4>4. What breaks on day two</h4>
              <ul className="plainlist">
                {n === "skip" ? (
                  <li>
                    Existing users must reconnect when you move off the managed app. The provider issued their tokens to
                    Composio&apos;s client id. Run both configs side by side until they do.
                  </li>
                ) : null}
                {n === "skip" ? <li>Triggers belong to a connected account. Recreate them on each new connection.</li> : null}
                <li>A scope change applies to new connections only. Existing users keep the old grant until they reconnect.</li>
                <li>
                  Your own app changes the name on the provider&apos;s consent screen. It does not remove Composio&apos;s
                  hosted connect page or callback from the browser&apos;s path.
                </li>
                <li>Start the provider&apos;s review before you plan the switch. Keep users on the working config until it passes.</li>
              </ul>
            </div>
          ) : null}
          <p className="small muted">
            Sources: <a href={f.url} target="_blank" rel="noreferrer noopener">toolkit page</a> ·{" "}
            <a href={`${D}/authentication/custom-app-vs-managed-app`} target="_blank" rel="noreferrer noopener">managed vs custom auth</a> ·{" "}
            <a href={`${D}/authentication/programmatic-auth-configs`} target="_blank" rel="noreferrer noopener">auth configs in code</a> ·{" "}
            <a href={`${D}/authentication/white-labeling-authentication`} target="_blank" rel="noreferrer noopener">white-labeling</a> ·{" "}
            <a href={`${D}/migration-guide/managed-to-own-app`} target="_blank" rel="noreferrer noopener">moving to your own app</a>
          </p>
        </div>
      </div>
    </section>
  );
}
