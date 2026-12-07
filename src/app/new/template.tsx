import type { ReactNode } from "react";
import styles from "./new-fresh.module.css";

/**
 * Remounts on every /new/* route navigation while PersistentNewFreshChrome
 * in layout.tsx stays mounted — delivering seamless route entrance choreography
 * (ABB easeOutQuart lift + eyebrow dash draw) with zero header flicker.
 */
export default function NewFreshTemplate({ children }: { children: ReactNode }) {
  return <div className={styles.routeStage}>{children}</div>;
}
