import {
  Hero,
  ServicesSection,
  SplitFeature,
  PopularProducts,
  PastCustomPieces,
  ContactCTA,
} from "@/components/home";

export default function Home() {
  return (
    <div className="flex flex-col">
      <Hero />
      <ServicesSection />
      <SplitFeature />
      <PopularProducts />
      <PastCustomPieces />
      <ContactCTA />
    </div>
  );
}
