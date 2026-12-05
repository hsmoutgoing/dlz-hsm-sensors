import { localizeMetadata } from "@/lib/i18n/metadata";
import { getI18n } from "@/lib/i18n/server";
import Link from "next/link";
import Image from "next/image";
import type { Metadata } from "next";
import { categories } from "@/lib/categories";
import { getPublicProducts, isPublicProductImage, productPath } from "@/lib/catalogue/published";
import { site } from "@/lib/site";
import styles from "./about.module.css";
import { FilmPlayer } from "@/components/catalogue-film";
import { catalogueFilm } from "@/lib/product-media";

export async function generateMetadata(): Promise<Metadata> {
  const [{ t, locale }, products] = await Promise.all([getI18n(), getPublicProducts()]);
  return localizeMetadata({
    title: "About HSM Sensors — Sensor Manufacturer in Xiamen, China",
    description: t("HSM Sensors Technology (Xiamen) Co., Ltd. designs, assembles and calibrates industrial flow, level, pressure, temperature and gas instrumentation at its facility in Jimei District, Xiamen. {count} catalogue models plus custom builds.", { count: products.length }),
    alternates: { canonical: "/about" },
  }, t, locale);
}

const gallery = [
  { src: "/images/products/hsm10-thermal-flow-switch.jpg", alt: "HSM10 thermal flow switch" },
  { src: "/images/products/hps10-submersible-level-transmitter.jpg", alt: "HPS10 submersible level transmitter" },
  { src: "/images/products/pcc100-pressure-controller.jpg", alt: "PCC100 pressure controller" },
  { src: "/images/products/hsm300-wearable-methane-detector.jpg", alt: "HSM300 wearable laser methane detector" },
];

export default async function AboutPage() {
  const [{ t: tx }, products] = await Promise.all([getI18n(), getPublicProducts()]);
  const visibleGallery = gallery.filter(image => isPublicProductImage(products, image.src));
  const paths = new Set(products.map(productPath));
  const showFilm = ["/products/flow/hsm10-thermal-flow-switch", "/products/level/hws10-float-level-switch", "/products/level/hps10-submersible-level-transmitter", "/products/pressure/pcc100-pressure-controller"].every(path => paths.has(path));
  return (
    <div className={styles.about}>
      <section className={styles.intro}>
        <div className={styles.introImage}>
          <Image src="/images/about-illustrations/hero.webp" alt="" fill priority sizes="100vw" />
        </div>
        <div className={styles.introCopy}>
          <h1>{tx("A sensor factory in Jimei District, Xiamen")}</h1>
          <p>{tx("We are a sensor manufacturer based in Xiamen, Fujian. The product range spans flow, level, pressure, temperature, ultrasonic, gas, displacement, analytical, motion and wireless instrumentation — the instruments that sit between a process and the control system that has to know what the process is doing.")}</p>
          <Link href="/products">{tx("Browse the catalogue")}</Link>
        </div>
      </section>

      <section className={styles.story}>
        <div className={styles.storyHeader}>
          <h2>{tx("Factory-direct")}</h2>
          <p>{tx("Our factory configures measuring ranges, threads, probe lengths, materials and output signals to suit each application.")}</p>
        </div>
        <div className={styles.storyImages}>
          <div className={styles.storyImage}><Image src="/images/about-illustrations/materials.webp" alt="" fill sizes="(max-width: 767px) 100vw, 35vw" /></div>
          <div className={styles.storyImage}><Image src="/images/about-illustrations/workbench.webp" alt="" fill sizes="(max-width: 767px) 100vw, 60vw" /></div>
        </div>
        <div className={styles.storyEnd}>
          <h2>{tx("Custom ranges")}</h2>
          <p>{tx("We build to order with custom lengths, threads, materials and output ranges.")}</p>
          <Link href="/custom">{tx("Talk to an engineer →")}</Link>
        </div>
      </section>

      <section className={styles.location}>
        <div className={styles.locationImage}><Image src="/images/about-illustrations/wide.webp" alt="" fill sizes="100vw" /></div>
        <div className={styles.locationCopy}>
          <h2>{tx("Factory")}</h2>
          <p>{tx(site.legalName)}</p>
          <address>{tx(site.address.street)}<br />{tx(site.address.city)}, {tx(site.address.region)}, {tx(site.address.countryName)}</address>
        </div>
      </section>

      <section className={styles.products}>
        <div className={styles.sectionHeading}>
          <h2>{tx("Ten measurement families")}</h2>
          <Link href="/products">{tx("View all products →")}</Link>
        </div>
        {!!visibleGallery.length && <div className={styles.gallery}>
          {visibleGallery.map((image) => <div key={image.src} className={styles.productImage}><Image src={image.src} alt={tx(image.alt)} fill sizes="(max-width: 767px) 50vw, 25vw" /></div>)}
        </div>}
        <div className={styles.categoryLinks}>{categories.map((category) => <Link key={category.slug} href={`/products/${category.slug}`}>{tx(category.name)} <span aria-hidden="true">↗</span></Link>)}</div>
      </section>

      {showFilm && <section lang="en" aria-labelledby="film-title" className="mx-auto grid max-w-[1440px] items-start gap-7 px-[5%] pb-20 lg:grid-cols-[1fr_2fr] lg:gap-14">
        <div><h2 id="film-title">{catalogueFilm.title}</h2><p className="mt-4 max-w-prose">A 24-second introduction to flow, level and pressure sensing, told through catalogue images and on-screen text. No audio.</p></div>
        <FilmPlayer film={catalogueFilm} />
      </section>}

      <section className={styles.trust}>
        <div><h2>{tx("Documentation supplied per project")}</h2><p>{tx("Every unit is assembled and calibrated in our own facility. Test records, material certificates and CE or RoHS scans are supplied on request with the quotation, matched to the revision you are buying.")}</p></div>
        <div><h2>{tx("Factory tour and project documents")}</h2><p>{tx("Ask for a video walk-through of the assembly and calibration areas, or request the documentation relevant to your project — standards conformity, material certificates or the certificate scans you need for import.")}</p><Link href="/contact?intent=quote">{tx("Request a quote")}</Link></div>
      </section>
    </div>
  );
}
