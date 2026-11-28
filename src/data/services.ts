export interface Service {
  slug: string;
  icon: string;
  name: string;
  summary: string;
  includes: string[];
}

export const services: Service[] = [
  { slug: 'cockroach-control', icon: '🪳', name: 'Cockroach Control', summary: 'Targeted gel baiting and residual treatment for kitchens, drains and concealed harbourages.', includes: ['Gel baiting', 'Crack-and-crevice treatment', 'Drain sanitising', 'Written warranty'] },
  { slug: 'rodent-control', icon: '🐀', name: 'Rodent Control', summary: 'Integrated trapping, monitoring and entry-point proofing for lasting rat and mice control.', includes: ['Entry-point survey', 'Traps and bait stations', 'Proofing advice', 'Follow-up monitoring'] },
  { slug: 'termite-control', icon: '🏠', name: 'Termite Control', summary: 'Pre-construction soil barriers and post-construction drill-and-inject treatments.', includes: ['Termite risk inspection', 'Targeted application', 'Annual inspection options', 'Warranty documentation'] },
  { slug: 'bedbug-control', icon: '🛏️', name: 'Bedbug Control', summary: 'A planned treatment for mattresses, bed frames and furnishings with follow-up visits.', includes: ['Room inspection', 'Low-odour treatment', 'Preparation guidance', 'Two-visit plan'] },
  { slug: 'mosquito-control', icon: '🦟', name: 'Mosquito Control', summary: 'Breeding-site removal, larviciding and fogging for homes, societies and outdoor areas.', includes: ['Source identification', 'Larvicide treatment', 'Fogging where appropriate', 'Seasonal plans'] },
  { slug: 'fumigation', icon: '💨', name: 'Fumigation', summary: 'Certified fumigation for warehouses, cargo, godowns and regulated commercial properties.', includes: ['Site assessment', 'Certified application', 'Gas monitoring', 'Clearance certificate'] },
  { slug: 'wood-borer-control', icon: '🪵', name: 'Wood Borer Control', summary: 'Injection and surface treatments designed to protect furniture and structural joinery.', includes: ['Infestation survey', 'Injection treatment', 'Surface coating', 'Preservative advice'] },
  { slug: 'general-pest-control', icon: '🛡️', name: 'General Pest Control', summary: 'Quarterly or annual programmes covering the common pests affecting homes and workplaces.', includes: ['Initial inspection', 'Targeted application', 'Quarterly visits', 'Free re-service window'] }
];
