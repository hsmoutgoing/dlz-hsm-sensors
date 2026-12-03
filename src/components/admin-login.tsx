"use client";

import { Alert, Button, Input } from "antd";
import { useState, type FormEvent } from "react";
import { useTranslations } from "@/lib/i18n/client";
import styles from "@/app/admin/desk.module.css";

export function AdminLogin() {
  const tx = useTranslations();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/session", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(typeof data?.error === "string" ? data.error : "Could not sign in.");
        setBusy(false);
        return;
      }
      window.location.reload();
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
    }
  }

  return <section className={styles.login}>
    <h1>{tx("Operator sign-in")}</h1>
    <p>{tx("Enter the admin password to open the workbench.")}</p>
    <form onSubmit={submit} className={styles.form}>
      <label htmlFor="admin-password">{tx("Password")}</label>
      <Input.Password id="admin-password" name="password" value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" required maxLength={200} />
      {error && <Alert type="error" showIcon title={tx(error)} />}
      <Button type="primary" htmlType="submit" loading={busy} disabled={!password}>{tx("Sign in")}</Button>
    </form>
  </section>;
}
