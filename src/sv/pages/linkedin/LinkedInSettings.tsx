import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { linkedInApi, type LinkedInConnection } from "../../api/linkedin";
import { useSvTitle } from "../../layout/chrome";
import { Badge, Button, Card, PageHeader, SkeletonCard } from "../../ui";
import { errorText } from "../cold-email/shared";

export function LinkedInSettingsPage() {
  useSvTitle([{ label: "Settings" }, { label: "LinkedIn" }]);
  const [params, setParams] = useSearchParams();
  const [connection, setConnection] = useState<LinkedInConnection | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    // The hosted sign-in sends people back here with these.
    const accountId = params.get("account_id");
    const state = params.get("state");
    const failed = params.get("error_title");
    if (accountId || failed) setParams({}, { replace: true });
    if (failed) setError(`LinkedIn was not connected: ${failed}`);
    (accountId && state ? linkedInApi.complete(state, accountId) : linkedInApi.status())
      .then(setConnection)
      .catch((caught) => { setError(errorText(caught)); linkedInApi.status().then(setConnection).catch(() => undefined); });
  }, [params, setParams]);

  async function connect() {
    setBusy(true);
    setError("");
    try {
      window.location.assign((await linkedInApi.connect()).url);
    } catch (caught) {
      setError(errorText(caught));
      setBusy(false);
    }
  }

  async function disconnect() {
    if (!window.confirm("Disconnect LinkedIn? Running LinkedIn campaigns from this account will pause.")) return;
    setBusy(true);
    setError("");
    try {
      setConnection(await linkedInApi.disconnect());
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sv-page" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <PageHeader title="LinkedIn" subtitle="Connect your own account to find leads and reach them on LinkedIn." />
      {error ? <p className="sv-banner is-error" role="alert" style={{ margin: 0 }}>{error}</p> : null}
      {!connection && !error ? <SkeletonCard lines={3} /> : null}
      {connection && !connection.enabled ? <p className="sv-banner">LinkedIn is not available on this server yet.</p> : null}
      {connection?.enabled ? (
        <Card className="sv-pad">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div>
              <h2 className="sv-set-title">{connection.account?.name ?? "Your LinkedIn account"}</h2>
              <p className="sv-set-desc">{connection.connected ? "Campaigns you create can use this account." : connection.account ? "LinkedIn signed this account out. Connect it again to resume." : "Not connected."}</p>
            </div>
            <span className="sv-actions">
              {connection.account ? <Badge tone={connection.connected ? "green" : "red"}>{connection.connected ? "Connected" : "Disconnected"}</Badge> : null}
              {connection.connected ? null : <Button variant="primary" disabled={busy} onClick={() => void connect()}>{connection.account ? "Reconnect" : "Connect LinkedIn"}</Button>}
              {connection.account ? <Button variant="danger" disabled={busy} onClick={() => void disconnect()}>Disconnect</Button> : null}
            </span>
          </div>
          <p className="sv-hint" style={{ marginBottom: 0 }}>You sign in on a secure page run by our LinkedIn provider; SendVybe never sees your password. LinkedIn's terms do not allow automation tools, and it can restrict an account that uses one. To lower that risk we send at most {connection.limits.invitesPerDay} invitations a day and {connection.limits.invitesPerWeek} a week, spaced out, within the hours you choose.</p>
        </Card>
      ) : null}
    </div>
  );
}
