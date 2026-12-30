import { properties, pathFor } from "./market.mjs";
import { canonicalUrl } from "./canonicalUrl.mjs";

export const marketingRoutes = {
  "/": [
    "Digital Screen Advertising in Vijayawada | Adsrow",
    "Advertise your business on digital screens in Vijayawada’s apartment lift lobbies, gyms, cafés and supermarkets. Explore Adsrow properties and request a quote.",
    "index, follow",
  ],
  "/about": [
    "About Adsrow | Local Digital Advertising",
    "Learn how Adsrow helps businesses reach local audiences through digital screens.",
    "index, follow",
  ],
  "/network": [
    "Indoor Advertising Screens in Vijayawada | Adsrow",
    "Explore lift lobby advertising and screens in gyms, cafés and supermarkets. Request the current Vijayawada venue list and screen photos.",
    "index, follow",
  ],
  "/properties": [
    "Advertising Properties in Vijayawada | Adsrow",
    "Find residential and commercial advertising screens across Vijayawada. Compare estimated reach and 15-day or 30-day campaign prices.",
    "index, follow",
  ],
  ...Object.fromEntries(properties.map(p => [pathFor(p), [
    p.name + " Advertising | Adsrow",
    "Explore digital advertising at " + p.name + " in " + p.locality + ", Vijayawada. Compare 15-day and 30-day prices and enquire about availability.",
    "index, follow",
  ]])),
  "/how-it-works": [
    "How Digital Screen Advertising Works | Adsrow",
    "Learn how DOOH advertising works with Adsrow. Choose your audience, schedule your campaign and check when your ad played with a proof-of-play report.",
    "index, follow",
  ],
  "/why-adsrow": [
    "Why Adsrow | Local Digital Advertising",
    "See why businesses use Adsrow to reach nearby customers.",
    "index, follow",
  ],
  "/faqs": [
    "FAQs | Adsrow",
    "Answers to common questions about Adsrow advertising campaigns and screens.",
    "index, follow",
  ],
  "/blog": [
    "Blog | Adsrow · Local Advertising Ideas for Vijayawada Businesses",
    "Guides, ideas and local marketing tips for Vijayawada businesses from the Adsrow team.",
    "index, follow",
  ],
  "/contact": [
    "Request an Advertising Quote in Vijayawada | Adsrow",
    "Tell Adsrow who you want to reach in Vijayawada. Request a campaign plan and quote, ask about available screens or enquire about hosting a screen.",
    "index, follow",
  ],
  "/host-a-screen": [
    "Host a Screen | Adsrow",
    "Join the Adsrow venue network and host a digital advertising screen.",
    "index, follow",
  ],
};

export const routes = {
  ...marketingRoutes,
  "/cart": ["Campaign cart | Adsrow", "Review your selected advertising properties.", "noindex, nofollow"],
  "/terms": [
    "Terms of Service | Adsrow",
    "Adsrow Terms of Service.",
    "noindex, nofollow",
  ],
  "/privacy": [
    "Privacy Policy | Adsrow",
    "Adsrow Privacy Policy.",
    "noindex, nofollow",
  ],
  "/refund-policy": [
    "Refund and Cancellation Policy | Adsrow",
    "Adsrow Refund and Cancellation Policy.",
    "noindex, nofollow",
  ],
};

export const service = {
  "@context": "https://schema.org",
  "@type": "Service",
  "@id": canonicalUrl("/") + "#digital-screen-advertising",
  name: "Digital Screen Advertising in Vijayawada",
  serviceType: "Indoor digital screen advertising",
  provider: { "@id": canonicalUrl("/") + "#organization" },
  areaServed: {
    "@type": "City",
    name: "Vijayawada",
    containedInPlace: { "@type": "State", name: "Andhra Pradesh" },
  },
  url: canonicalUrl("/"),
};

export const accountMeta = ["Adsrow", "Sign in to or manage your Adsrow advertising account.", "noindex, nofollow"];
export const notFoundMeta = ["Page not found | Adsrow", "The requested Adsrow page could not be found.", "noindex, nofollow"];
export const serviceId = "adsrow-screen-service";
