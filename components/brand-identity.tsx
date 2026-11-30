import Image from "next/image";
import styles from "./brand-identity.module.css";

/** Decorative artwork; the adjacent live wordmark supplies the accessible name. */
export default function BrandIdentity({ subtitle = "Research Management System" }: { subtitle?: string }) {
  return (
    <span className={styles.identity}>
      <span className={styles.mark} aria-hidden="true">
        <Image className={styles.light} src="/branding/thesishs-mark.svg" width={64} height={64} alt="" unoptimized />
        <Image className={styles.dark} src="/branding/thesishs-mark-dark.svg" width={64} height={64} alt="" unoptimized />
      </span>
      <span className={styles.text}>
        <span className={styles.wordmark} translate="no">ThesiSHS <span>AI</span></span>
        <span className={styles.description}>{subtitle}</span>
      </span>
    </span>
  );
}
