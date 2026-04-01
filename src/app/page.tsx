import FontFileCompressor from "@/components/FontFileCompressor";

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Font File Compressor",
  description:
    "Compress TTF and OTF font files by subsetting glyphs and exporting WOFF2. Runs in your browser.",
  applicationCategory: "DesignApplication",
  operatingSystem: "Any",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  featureList: [
    "Subset TrueType and OpenType fonts",
    "Export compressed WOFF2",
    "Client-side processing for privacy",
  ],
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <FontFileCompressor />
    </>
  );
}
