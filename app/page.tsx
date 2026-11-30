import Link from "next/link";
import Image from "next/image";
import BrandIdentity from "@/components/brand-identity";
import ThemeSelector from "@/components/theme-selector";
import styles from "./page.module.css";

export default function Home() {
  return (
    <div className={styles.page}>
      <a className={styles.skipLink} href="#main-content">Skip to content</a>
      <header className={styles.header} id="top">
        <Link href="/" className={styles.brand} aria-label="ThesiSHS AI home"><BrandIdentity /></Link>
        <nav aria-label="Page sections" className={styles.sectionNavigation}>
          <a href="#workflow">Research workflow</a>
          <a href="#roles">Who it supports</a>
          <a href="#affiliation">CASAP affiliation</a>
        </nav>
        <div className={styles.headerActions}>
          <nav aria-label="Account"><Link href="/login" className={styles.primaryAction}>Log in</Link></nav>
          <ThemeSelector />
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        <section className={styles.hero} aria-labelledby="landing-heading">
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>Senior High School research / CASAP</p>
            <h1 id="landing-heading">Research with purpose.</h1>
            <p className={styles.description}>A shared workspace for every research draft, adviser conversation and milestone — from your first idea to your final manuscript.</p>
            <div className={styles.actions}>
              <Link href="/register" className={styles.primaryAction}>Create a Student account</Link>
              <a href="#workflow" className={styles.textAction}>Explore the workflow</a>
            </div>
            <p className={styles.accountNote}>Student registration requires email verification. Adviser and Admin accounts are institution-managed.</p>
          </div>
          <figure className={styles.heroPhoto}>
            <Image src="/images/landing/research-study.jpg" width={1400} height={2488} sizes="(max-width: 760px) 100vw, (max-width: 1440px) 44vw, 592px" loading="eager" fetchPriority="high" alt="Research books, handwritten notes, an open notebook and a laptop on a study desk." />
            <figcaption className={styles.photoCredit}>Illustrative study workspace. Photo by <a href="https://unsplash.com/photos/desk-with-open-book-laptop-and-study-materials-HNjWq8WPyoY">Yen Vu on Unsplash</a>.</figcaption>
          </figure>
        </section>

        <section id="workflow" className={styles.journey} aria-labelledby="journey-heading">
          <p className={styles.eyebrow}>The research journey</p>
          <h2 id="journey-heading">From first draft to final review.</h2>
          <ol className={styles.steps}>
            <li><span className={styles.stepNumber} aria-hidden="true">01</span><h3>Submit your work.</h3><p>Keep research PDFs and manuscript versions organized in one shared research workspace.</p></li>
            <li><span className={styles.stepNumber} aria-hidden="true">02</span><h3>Review and refine.</h3><p>Follow adviser feedback, track revision items and revise with a clear record of decisions.</p></li>
            <li><span className={styles.stepNumber} aria-hidden="true">03</span><h3>Track progress.</h3><p>Follow existing research milestones and organize group tasks. Milestones require Main Adviser verification.</p></li>
          </ol>
        </section>

        <section id="roles" className={styles.community} aria-labelledby="roles-heading">
          <figure className={styles.communityPhoto}>
            <Image src="/images/landing/library-study.jpg" width={1200} height={1797} sizes="(max-width: 760px) 100vw, (max-width: 1440px) 42vw, 560px" alt="Empty study tables and chairs beside bookshelves in a library." />
            <figcaption className={styles.photoCredit}>Illustrative library, not a CASAP facility. Photo by <a href="https://unsplash.com/photos/library-tables-and-chairs-7o7DqXJArf4">Tuyen Vo on Unsplash</a>.</figcaption>
          </figure>
          <div className={styles.communityCopy}>
            <p className={styles.eyebrow}>Built for your academic community</p>
            <h2 id="roles-heading">Different responsibilities. One research record.</h2>
            <dl className={styles.roleList}>
              <div><dt>Students</dt><dd>Work within your assigned group, submit and revise research, review feedback and follow project progress.</dd></div>
              <div><dt>Advisers</dt><dd>Main Advisers manage their groups, review submissions and make official decisions. Assigned Co-Advisers provide recommendations within their delegated scope.</dd></div>
              <div><dt>Administrators</dt><dd>Oversee accounts, groups and research records, and manage publication of approved work in the repository.</dd></div>
            </dl>
            <p className={styles.repositoryNote}>Sign in to search published research. Approved work becomes discoverable in the repository after an Admin publishes it.</p>
          </div>
        </section>

        <section id="affiliation" className={styles.affiliation} aria-labelledby="affiliation-heading">
          <p className={styles.eyebrow}>College of Arts &amp; Sciences of Asia &amp; the Pacific</p>
          <h2 id="affiliation-heading">For the CASAP Rodriguez Campus.</h2>
          <p>A research management workspace for Senior High School students and their academic advisers.</p>
          <p className={styles.affiliationNote}>Create a Student account, verify your email and sign in. Group access is assigned by your Adviser.</p>
          <Link href="/register" className={styles.affiliationAction}>Get started with your research <span aria-hidden="true">→</span></Link>
        </section>
      </main>

      <footer className={styles.footer}>
        <p><span translate="no">ThesiSHS AI</span> / Research Management System<span className={styles.footerInstitution}>CASAP · Senior High School Research</span></p>
        <nav aria-label="Quick Links"><ul>
          <li><a href="#top">Back to top</a></li>
          <li><Link href="/login">Log in</Link></li>
          <li><a href="https://casap.edu.ph/">CASAP website</a></li>
        </ul></nav>
      </footer>
    </div>
  );
}
