import { MEDIA_CATALOG } from './media-catalog';
import { IPropertyData } from './properties.data';

export interface LocalityConfig {
  name: string;
  pincode: string;
  basePricePerSqFt: number;
  centroid: [number, number]; // [lng, lat]
  landmarks: string[];
  streets: string[];
  vibe: string;
  city?: string;
  state?: string;
  country?: string;
}

export const LOCALITIES_CONFIG: LocalityConfig[] = [
  {
    name: 'Jubilee Hills',
    pincode: '500033',
    basePricePerSqFt: 17500,
    centroid: [78.4073, 17.4319],
    landmarks: ['Near Durgam Cheruvu Cable Bridge', 'Opposite KBR National Park', 'Near Jubilee Hills International Centre', 'Journalist Colony Phase 2'],
    streets: ['Road No. 36', 'Road No. 45', 'Road No. 10', 'Nandagiri Hills Enclave'],
    vibe: 'ultra-luxury Beverly Hills of Hyderabad with upscale estates, high-profile lounges, and elite residences',
  },
  {
    name: 'Banjara Hills',
    pincode: '500034',
    basePricePerSqFt: 15500,
    centroid: [78.4482, 17.4156],
    landmarks: ['Near GVK One Mall', 'Close to Care Hospitals', 'Adjacent to Taj Krishna', 'Near Mithila Nagar Park'],
    streets: ['Road No. 1', 'Road No. 12', 'Road No. 3 Banjara Avenue', 'Aurora Colony Boulevard'],
    vibe: 'prestigious diplomatic enclave surrounded by renowned hospitals, luxury boutiques, and five-star establishments',
  },
  {
    name: 'Gachibowli',
    pincode: '500032',
    basePricePerSqFt: 10500,
    centroid: [78.3489, 17.4401],
    landmarks: ['Next to Gachibowli Stadium', 'Behind DLF Cyber City', 'Near IIIT Hyderabad', 'Close to Bio-Diversity Park'],
    streets: ['ISB Road', 'Old Mumbai Highway', 'Telecom Nagar Boulevard', 'Gachibowli Financial Link'],
    vibe: 'hyper-connected tech gateway and sports capital with rapid corporate development and lifestyle complexes',
  },
  {
    name: 'HITEC City',
    pincode: '500081',
    basePricePerSqFt: 12000,
    centroid: [78.3772, 17.4435],
    landmarks: ['Directly opposite Cyber Towers', 'Adjacent to Inorbit Mall', 'Near Mindspace IT SEZ', 'Close to Metro Terminal'],
    streets: ['Hitech City Main Road', 'Silicon Valley Boulevard', 'Mindspace Circle', 'Knowledge City Link'],
    vibe: 'the beating heart of Cyberabad tech industry featuring Fortune 500 tech parks and dynamic nightlife',
  },
  {
    name: 'Madhapur',
    pincode: '500081',
    basePricePerSqFt: 11000,
    centroid: [78.3908, 17.4483],
    landmarks: ['Near Durgam Cheruvu Lake Front', 'Close to Shilparamam Craft Village', 'Near Metro Station', 'Ayyappa Society Hub'],
    streets: ['Mega Hills Boulevard', 'Kavuri Hills 100ft Road', 'Ayyappa Society Main Road', 'Madhapur Central Road'],
    vibe: 'energetic urban residential and co-working epicenter beloved by young professionals and families alike',
  },
  {
    name: 'Kondapur',
    pincode: '500084',
    basePricePerSqFt: 9200,
    centroid: [78.3615, 17.4699],
    landmarks: ['Opposite Kotla Vijayabhaskara Botanical Garden', 'Behind Sarath City Capital Mall', 'Near AMB Cinemas', 'Whitefields Greenzone'],
    streets: ['Botanical Garden Road', 'Whitefields Avenue', 'Raghavendra Colony Road', 'Kothaguda X Roads'],
    vibe: 'prime residential haven bordering the botanical reserves with unrivaled retail and entertainment access',
  },
  {
    name: 'Kokapet',
    pincode: '500075',
    basePricePerSqFt: 12500,
    centroid: [78.3245, 17.4019],
    landmarks: ['Directly in Neopolis Commercial SEZ', 'Overlooking Gandipet Lake', 'Near Outer Ring Road Exit 1', 'Golden Mile Entrance'],
    streets: ['Neopolis Expressway', 'Golden Mile Boulevard', 'Gandipet Main Road', 'Kokapet Lake Road'],
    vibe: 'Hyderabad’s premier Manhattan-style skyscraper district with state-of-the-art infrastructure and lake vistas',
  },
  {
    name: 'Financial District',
    pincode: '500032',
    basePricePerSqFt: 11800,
    centroid: [78.3428, 17.4138],
    landmarks: ['Next to WaveRock Technology Park', 'Opposite Continental Hospital', 'Adjacent to US Consulate campus', 'Near Capstone Hub'],
    streets: ['Financial District Expressway', 'ISB Link Boulevard', 'Waverock Loop Road', 'Capstone Road'],
    vibe: 'global financial core home to international banking giants, multinational headquarters, and luxury towers',
  },
  {
    name: 'Nanakramguda',
    pincode: '500032',
    basePricePerSqFt: 10800,
    centroid: [78.3533, 17.4190],
    landmarks: ['Overlooking Hyderabad Golf Club', 'Near Jayabheri Silicon Valley', 'Close to Khajaguda Junction', 'Behind Waverock SEZ'],
    streets: ['Golf View Boulevard', 'Nanakramguda Circle', 'Khajaguda Hills Road', 'Silicon Valley Street'],
    vibe: 'exclusive green IT neighborhood with private golf view residences and direct access to Outer Ring Road',
  },
  {
    name: 'Manikonda',
    pincode: '500089',
    basePricePerSqFt: 7800,
    centroid: [78.3842, 17.4045],
    landmarks: ['Beside Lanco Hills Tower', 'Near Puppalguda Main Market', 'Close to Secretariat Colony Park', 'Adjacent to Delhi Public School'],
    streets: ['Lanco Hills Road', 'Puppalguda Ring Road', 'OU Colony Main Street', 'Secretariat Colony 2nd Avenue'],
    vibe: 'flourishing high-rise micro-market with serene rock hills, outstanding schools, and family communities',
  },
  {
    name: 'Begumpet',
    pincode: '500016',
    basePricePerSqFt: 8800,
    centroid: [78.4717, 17.4447],
    landmarks: ['Near Old Begumpet Airport Runway', 'Close to Shoppers Stop Junction', 'Next to Begumpet Railway Station', 'Near Lifestyle Building'],
    streets: ['Sardar Patel Road', 'Mayur Marg', 'Prakash Nagar Avenue', 'Airport Road'],
    vibe: 'central heritage commercial and residential bastion with wide avenues, lush greenery, and central rail connectivity',
  },
  {
    name: 'Shamshabad',
    pincode: '501218',
    basePricePerSqFt: 4800,
    centroid: [78.4294, 17.2543],
    landmarks: ['Close to Rajiv Gandhi International Airport', 'Near ORR Exit 16', 'Adjacent to GMR Aerospace Park', 'Near Novotel Hyderabad Airport'],
    streets: ['Bangalore Highway NH 44', 'Airport Approach Boulevard', 'Satamrai Village Road', 'Aerospace Parkway'],
    vibe: 'booming aero-city transit corridor with sprawling HMDA villa layouts, logistics parks, and green farm plots',
  },
  {
    name: 'Tellapur',
    pincode: '502032',
    basePricePerSqFt: 8200,
    centroid: [78.2917, 17.4611],
    landmarks: ['Overlooking Tellapur Lake', 'Adjacent to BHEL Township', 'Near Osmannagar Junction', 'Close to Citizen Hospital'],
    streets: ['Tellapur Main Boulevard', 'Osmannagar Link Road', 'Gopanpally Highway', 'Township Radial Road'],
    vibe: 'peaceful luxury villa township haven boasting modern international schools and expansive gated layouts',
  },
  {
    name: 'Kollur',
    pincode: '502300',
    basePricePerSqFt: 6500,
    centroid: [78.2572, 17.4839],
    landmarks: ['Directly at ORR Exit 2', 'Near Edulanagulapally Multi-modal Terminal', 'Close to Velimela Junction', 'Behind Neopolis West Corridor'],
    streets: ['ORR Growth Corridor Road', 'Edulanagulapally Highway', 'Kollur Lake Road', 'Velimela Expressway'],
    vibe: 'the fastest-growing western real-estate hotspot with master-planned high-rises and seamless ORR connectivity',
  },
  {
    name: 'Narsingi',
    pincode: '500075',
    basePricePerSqFt: 9800,
    centroid: [78.3583, 17.3871],
    landmarks: ['Overlooking Osman Sagar & Gandipet Waters', 'Near Narsingi ORR Toll Plaza', 'Close to Alkapur Township', 'Near Manchirevula Bridge'],
    streets: ['Narsingi-Gandipet Main Road', 'Alkapur Township Boulevard', 'Manchirevula Link', 'ORR Service Way'],
    vibe: 'picturesque lakefront luxury residential belt with scenic riverside jogging tracks and elite gated duplexes',
  },
  {
    name: 'Bachupally',
    pincode: '500090',
    basePricePerSqFt: 6200,
    centroid: [78.3638, 17.5367],
    landmarks: ['Near Silver Oaks International School', 'Close to VNR VJIET Engineering College', 'Near Pragathi Nagar Lake', 'Near Mallampet X Roads'],
    streets: ['Bachupally-Miyapur Main Road', 'Bollaram Industrial Link', 'Silver Oaks Avenue', 'Mallampet Radial Road'],
    vibe: 'premier education district and family-friendly residential corridor with pristine air and open community living',
  },
  {
    name: 'Miyapur',
    pincode: '500049',
    basePricePerSqFt: 7200,
    centroid: [78.3578, 17.4968],
    landmarks: ['At Miyapur Metro Terminal Depot', 'Opposite Allwyn X Roads', 'Near Talkie Town Multiplex', 'Close to Janapriya Lake View'],
    streets: ['Miyapur-Kukatpally Highway', 'Allwyn Colony Road', 'Hafeezpet Road', 'Mayuri Nagar Avenue'],
    vibe: 'vital transit hub with unmatched metro connectivity, bustling markets, and modern family apartment high-rises',
  },
  {
    name: 'Kukatpally',
    pincode: '500072',
    basePricePerSqFt: 8500,
    centroid: [78.4111, 17.4849],
    landmarks: ['Opposite Forum Sujana Mall', 'Near JNTU University Metro Station', 'Behind KPHB 7th Phase Park', 'Adjacent to Malaysian Township'],
    streets: ['KPHB Main Road', 'JNTU Campus Highway', 'Forum Mall Boulevard', 'Y-Junction Road'],
    vibe: 'vibrant mega-commercial and residential center celebrated for bustling shopping avenues, dining, and cultural buzz',
  },
  {
    name: 'Shankarpally',
    pincode: '501203',
    basePricePerSqFt: 3800,
    centroid: [78.1342, 17.4526],
    landmarks: ['Near Shankarpally Railway Station', 'Close to Mokila Villa belt', 'Near IIT Hyderabad Campus', 'Near Singapur Farm Sanctuary'],
    streets: ['Shankarpally-Hyderabad Highway', 'Mokila Link Road', 'Singapur Green Way', 'IIT Campus Radial'],
    vibe: 'green eco-haven renowned for serene weekend farmhouses, organic fruit orchards, and gated resort retreats',
  },
];

export const PROPERTY_TYPES = [
  'apartment',
  'villa',
  'plot',
  'commercial',
  'office',
  'land',
  'house',
  'independent_house',
  'penthouse',
  'studio',
  'shop',
  'warehouse',
  'residential_plot',
  'commercial_plot',
  'agricultural_land',
  'residential',
  'factory',
  'industrial_plot',
  'cold_storage',
  'hotel_resort',
  'serviced_apartment',
  'builder_floor',
] as const;

export type PropertyType = typeof PROPERTY_TYPES[number];

const AGENT_EMAILS = [
  'neha.sharma@mailinator.com',
  'agent@mailinator.com',
  'jason.shaw@mailinator.com',
  'sanjay.kumar@mailinator.com',
  'priya.patel@mailinator.com',
  'arjun.reddy@mailinator.com',
  'owner@mailinator.com',
  'builder@mailinator.com',
];

interface TypeMeta {
  subType: string;
  category: 'residential' | 'commercial' | 'land' | 'industrial' | 'hospitality';
  areaSqFtMultiplier: number;
  bedrooms: number[];
  bathrooms: number[];
  amenities: string[];
  exteriorImages: string[];
  interiorImages: string[];
  titleTemplates: string[];
}

const TYPE_METADATA: Record<PropertyType, TypeMeta> = {
  apartment: {
    subType: 'High-Rise Apartment',
    category: 'residential',
    areaSqFtMultiplier: 1.0,
    bedrooms: [2, 3, 4],
    bathrooms: [2, 3, 4],
    amenities: ['Clubhouse', 'Swimming Pool', 'Gymnasium', '24/7 Security & CCTV', 'Power Backup', 'Covered Car Parking', 'Intercom'],
    exteriorImages: [MEDIA_CATALOG.exteriors[2], MEDIA_CATALOG.exteriors[7], MEDIA_CATALOG.exteriors[1]],
    interiorImages: [MEDIA_CATALOG.livingRooms[0], MEDIA_CATALOG.kitchens[0], MEDIA_CATALOG.bedrooms[0], MEDIA_CATALOG.bathrooms[0]],
    titleTemplates: ['Luxury {bhk}BHK Apartment in {loc}', 'Skyline Heights {bhk}BHK Flat in {loc}', 'Urban Oasis Premium {bhk}BHK in {loc}'],
  },
  villa: {
    subType: 'Gated Villa',
    category: 'residential',
    areaSqFtMultiplier: 2.2,
    bedrooms: [4, 5],
    bathrooms: [4, 5],
    amenities: ['Private Plunge Pool', 'Landscaped Courtyard', 'Smart Home Automation', 'Clubhouse Access', 'Solar Water Heating', '2 Car Garage'],
    exteriorImages: [MEDIA_CATALOG.exteriors[0], MEDIA_CATALOG.exteriors[1], MEDIA_CATALOG.exteriors[3]],
    interiorImages: [MEDIA_CATALOG.livingRooms[0], MEDIA_CATALOG.kitchens[1], MEDIA_CATALOG.bedrooms[0], MEDIA_CATALOG.bathrooms[0]],
    titleTemplates: ['Palatial 4BHK Luxury Villa in {loc}', 'Grand Mediterranean Villa in {loc}', 'Contemporary Waterfront Villa in {loc}'],
  },
  house: {
    subType: 'Residential House',
    category: 'residential',
    areaSqFtMultiplier: 1.6,
    bedrooms: [3, 4],
    bathrooms: [3, 4],
    amenities: ['Private Terrace', 'Modular Kitchen', 'Borewell & Manjeera Water', 'Covered Parking', 'Solar Inverter Ready'],
    exteriorImages: [MEDIA_CATALOG.exteriors[6], MEDIA_CATALOG.exteriors[5], MEDIA_CATALOG.exteriors[7]],
    interiorImages: [MEDIA_CATALOG.livingRooms[1], MEDIA_CATALOG.kitchens[2], MEDIA_CATALOG.bedrooms[1]],
    titleTemplates: ['Spacious {bhk}BHK Individual House in {loc}', 'Classic Family House in {loc}', 'Architectural Duplex House in {loc}'],
  },
  independent_house: {
    subType: 'Independent Bungalow',
    category: 'residential',
    areaSqFtMultiplier: 1.8,
    bedrooms: [3, 4, 5],
    bathrooms: [3, 4, 5],
    amenities: ['Independent Gated Compound', 'Private Borewell', 'Rooftop Gazebo', 'Custom Woodwork', 'CCTV Surveillance'],
    exteriorImages: [MEDIA_CATALOG.exteriors[5], MEDIA_CATALOG.exteriors[6], MEDIA_CATALOG.exteriors[4]],
    interiorImages: [MEDIA_CATALOG.livingRooms[2], MEDIA_CATALOG.kitchens[0], MEDIA_CATALOG.bedrooms[2]],
    titleTemplates: ['Custom Built Independent House in {loc}', 'Triplex Independent Residence in {loc}', 'Vastu Compliant Independent House in {loc}'],
  },
  penthouse: {
    subType: 'Luxury Sky Penthouse',
    category: 'residential',
    areaSqFtMultiplier: 2.5,
    bedrooms: [4, 5],
    bathrooms: [4, 5],
    amenities: ['Private Sky Deck', 'Jacuzzi with Panoramic City View', 'Double-Height Living Hall', 'Private Keyed Elevator', 'Italian Marble Flooring'],
    exteriorImages: [MEDIA_CATALOG.exteriors[2], MEDIA_CATALOG.exteriors[4], MEDIA_CATALOG.exteriors[1]],
    interiorImages: [MEDIA_CATALOG.livingRooms[4], MEDIA_CATALOG.kitchens[1], MEDIA_CATALOG.bedrooms[0], MEDIA_CATALOG.bathrooms[0]],
    titleTemplates: ['Ultra-Luxury Sky Penthouse in {loc}', 'Crown Jewel Duplex Penthouse in {loc}', 'Panoramic Sunset Penthouse in {loc}'],
  },
  studio: {
    subType: 'Modern Studio Apartment',
    category: 'residential',
    areaSqFtMultiplier: 0.45,
    bedrooms: [1],
    bathrooms: [1],
    amenities: ['Smart Space Optimization', 'Fully Furnished Living Suite', 'High Speed Wi-Fi Ready', 'Cafeteria in Complex', 'Co-Working Lounge'],
    exteriorImages: [MEDIA_CATALOG.exteriors[2], MEDIA_CATALOG.exteriors[7]],
    interiorImages: [MEDIA_CATALOG.livingRooms[1], MEDIA_CATALOG.kitchens[3], MEDIA_CATALOG.bedrooms[2]],
    titleTemplates: ['Chic Designer Studio Apartment in {loc}', 'Compact Executive Studio in {loc}', 'Furnished Tech Professional Studio in {loc}'],
  },
  commercial: {
    subType: 'Commercial Property',
    category: 'commercial',
    areaSqFtMultiplier: 2.0,
    bedrooms: [],
    bathrooms: [2, 4],
    amenities: ['Central HVAC Air Conditioning', '100% DG Power Backup', 'High Speed Passenger & Service Lifts', 'Fire Suppression System', 'Ample Visitor Parking'],
    exteriorImages: [MEDIA_CATALOG.exteriors[8], MEDIA_CATALOG.exteriors[9]],
    interiorImages: [MEDIA_CATALOG.commercial[0], MEDIA_CATALOG.commercial[1]],
    titleTemplates: ['Prime Commercial Complex Space in {loc}', 'High-Yield Commercial Property in {loc}', 'Grade-A Commercial Building in {loc}'],
  },
  office: {
    subType: 'Corporate IT Office',
    category: 'commercial',
    areaSqFtMultiplier: 1.8,
    bedrooms: [],
    bathrooms: [2, 3],
    amenities: ['Fitted Workstations & Executive Cabins', 'Boardroom with AV System', 'Pantry & Breakout Area', 'Biometric Access Control', 'Server Room with Dedicated AC'],
    exteriorImages: [MEDIA_CATALOG.exteriors[8], MEDIA_CATALOG.exteriors[9]],
    interiorImages: [MEDIA_CATALOG.commercial[0], MEDIA_CATALOG.commercial[1], MEDIA_CATALOG.commercial[2]],
    titleTemplates: ['Plug & Play Corporate Office in {loc}', 'Modern Tech Park Office Suite in {loc}', 'Boutique Office Floor in {loc}'],
  },
  shop: {
    subType: 'Retail Showroom / Shop',
    category: 'commercial',
    areaSqFtMultiplier: 0.7,
    bedrooms: [],
    bathrooms: [1],
    amenities: ['High-Footfall Main Road Facing', 'Glass Facade Frontage', 'Provision for Heavy Electric Load', 'Signage Space Included', 'Customer Parking Frontage'],
    exteriorImages: [MEDIA_CATALOG.exteriors[8], MEDIA_CATALOG.exteriors[2]],
    interiorImages: [MEDIA_CATALOG.commercial[0], MEDIA_CATALOG.livingRooms[3]],
    titleTemplates: ['Premium High-Footfall Retail Shop in {loc}', 'Ground Floor Commercial Showroom in {loc}', 'Prime Corner Retail Space in {loc}'],
  },
  warehouse: {
    subType: 'Industrial Logistics Warehouse',
    category: 'industrial',
    areaSqFtMultiplier: 6.0,
    bedrooms: [],
    bathrooms: [2],
    amenities: ['Multi-Bay Heavy Truck Docks', '12-Meter Clear Ceiling Height', 'FM2 Industrial Flooring', 'Fire Sprinklers & Hydrants', 'Dedicated Weighbridge Area'],
    exteriorImages: [MEDIA_CATALOG.exteriors[8], MEDIA_CATALOG.exteriors[9]],
    interiorImages: [MEDIA_CATALOG.commercial[2]],
    titleTemplates: ['Grade-A Logistics Warehouse in {loc}', 'Multi-Bay Industrial Storage Facility in {loc}', 'Heavy Commercial Logistics Hub in {loc}'],
  },
  plot: {
    subType: 'Open Property Plot',
    category: 'land',
    areaSqFtMultiplier: 2.0,
    bedrooms: [],
    bathrooms: [],
    amenities: ['HMDA & RERA Approved Layout', '60ft CC Approach Roads', 'Underground Electricity Cabling', 'Overhead Water Tank Supply', 'Avenue Plantation & Park'],
    exteriorImages: [MEDIA_CATALOG.exteriors[7], MEDIA_CATALOG.floorPlans[0]],
    interiorImages: [MEDIA_CATALOG.floorPlans[0]],
    titleTemplates: ['HMDA Approved Prime Plot in {loc}', 'Corner Residential Plot in {loc}', 'Clear Title Investment Plot in {loc}'],
  },
  residential_plot: {
    subType: 'HMDA Gated Residential Plot',
    category: 'land',
    areaSqFtMultiplier: 2.2,
    bedrooms: [],
    bathrooms: [],
    amenities: ['Gated Villa Plot Community', 'Underground Drainage & Water Lines', 'LED Street Lights', 'Compound Wall with Security Gate', 'Children Play Park'],
    exteriorImages: [MEDIA_CATALOG.exteriors[7], MEDIA_CATALOG.floorPlans[1]],
    interiorImages: [MEDIA_CATALOG.floorPlans[1]],
    titleTemplates: ['Luxury Gated Community Plot in {loc}', 'East Facing HMDA Residential Plot in {loc}', 'Premium Villa Plot in {loc}'],
  },
  commercial_plot: {
    subType: 'Commercial Highway Plot',
    category: 'land',
    areaSqFtMultiplier: 3.5,
    bedrooms: [],
    bathrooms: [],
    amenities: ['100ft Masterplan Road Facing', 'Commercial Zone Land Clearance', 'High Voltage Power Proximity', 'Zero Waterlogging Elevation', 'Clear Title Ready for Construction'],
    exteriorImages: [MEDIA_CATALOG.exteriors[8], MEDIA_CATALOG.floorPlans[2]],
    interiorImages: [MEDIA_CATALOG.commercial[2]],
    titleTemplates: ['Prime Commercial Highway Plot in {loc}', 'High-Visibility Commercial Land Parcel in {loc}', 'Commercial Development Site in {loc}'],
  },
  agricultural_land: {
    subType: 'Farmland & Agro Estate',
    category: 'land',
    areaSqFtMultiplier: 10.0,
    bedrooms: [],
    bathrooms: [],
    amenities: ['Clear Rythu Bandhu Registered Title', 'Drip Irrigation Infrastructure', 'Solar Fenced Perimeter', 'High-Yield Fruit Orchard Trees', 'Farmhouse Construction Permission'],
    exteriorImages: [MEDIA_CATALOG.exteriors[3], MEDIA_CATALOG.floorPlans[3]],
    interiorImages: [MEDIA_CATALOG.amenities[3]],
    titleTemplates: ['Fertile Organic Farmland in {loc}', 'Scenic Weekend Agro Estate in {loc}', 'Fruit Plantation Farm Land in {loc}'],
  },
  land: {
    subType: 'Freehold Land Parcel',
    category: 'land',
    areaSqFtMultiplier: 5.0,
    bedrooms: [],
    bathrooms: [],
    amenities: ['Clear Title 30-Year Search Report', 'Survey Demarcated Boundary Pillars', 'Wide Blacktop Road Connectivity', 'Immediate Registration Available'],
    exteriorImages: [MEDIA_CATALOG.exteriors[7], MEDIA_CATALOG.floorPlans[0]],
    interiorImages: [MEDIA_CATALOG.floorPlans[0]],
    titleTemplates: ['Expansive Freehold Land Parcel in {loc}', 'Prime Development Land in {loc}', 'Multi-Purpose Investment Land in {loc}'],
  },
  residential: {
    subType: 'Gated Residential Community',
    category: 'residential',
    areaSqFtMultiplier: 1.1,
    bedrooms: [2, 3],
    bathrooms: [2, 3],
    amenities: ['Landscaped Gardens', 'Jogging Track', 'Tennis & Badminton Courts', 'Community Banquet Hall', 'Solar Powered Common Areas'],
    exteriorImages: [MEDIA_CATALOG.exteriors[2], MEDIA_CATALOG.exteriors[7]],
    interiorImages: [MEDIA_CATALOG.livingRooms[2], MEDIA_CATALOG.kitchens[0], MEDIA_CATALOG.bedrooms[1]],
    titleTemplates: ['Serene Residential Haven {bhk}BHK in {loc}', 'Park-Facing Residential Flat in {loc}', 'Modern Family Residential Unit in {loc}'],
  },
  builder_floor: {
    subType: 'Independent Builder Floor',
    category: 'residential',
    areaSqFtMultiplier: 1.4,
    bedrooms: [3, 4],
    bathrooms: [3, 4],
    amenities: ['One Apartment Per Floor', 'Private Keycard Elevator Entry', 'Stilt Covered Parking Bay', 'Italian Kitchen Fittings', '100% Vastu Optimized'],
    exteriorImages: [MEDIA_CATALOG.exteriors[6], MEDIA_CATALOG.exteriors[2]],
    interiorImages: [MEDIA_CATALOG.livingRooms[3], MEDIA_CATALOG.kitchens[1], MEDIA_CATALOG.bedrooms[0]],
    titleTemplates: ['Exclusive Builder Floor in {loc}', 'Private Stilt-Floor Residence in {loc}', 'Luxury Single-Floor Home in {loc}'],
  },
  serviced_apartment: {
    subType: 'Furnished Serviced Apartment',
    category: 'hospitality',
    areaSqFtMultiplier: 0.8,
    bedrooms: [1, 2],
    bathrooms: [1, 2],
    amenities: ['Daily Housekeeping Services', 'Fully Equipped Kitchenette', 'Complimentary High Speed Wi-Fi', '24/7 Front Desk & Concierge', 'Rooftop Cafe & Swimming Pool'],
    exteriorImages: [MEDIA_CATALOG.exteriors[2], MEDIA_CATALOG.exteriors[1]],
    interiorImages: [MEDIA_CATALOG.livingRooms[1], MEDIA_CATALOG.bedrooms[3], MEDIA_CATALOG.bathrooms[2]],
    titleTemplates: ['Boutique Serviced Apartment in {loc}', 'Luxury Executive Serviced Suite in {loc}', 'Modern Turnkey Serviced Flat in {loc}'],
  },
  factory: {
    subType: 'Manufacturing Factory & Industrial Shed',
    category: 'industrial',
    areaSqFtMultiplier: 5.0,
    bedrooms: [],
    bathrooms: [2],
    amenities: ['Heavy Industrial Power Load Capacity', 'Overhead EOT Crane Runway', 'Effluent Treatment Provision', 'Dedicated Administrative Office Wing', 'Heavy Vehicle Turnaround Yard'],
    exteriorImages: [MEDIA_CATALOG.exteriors[8], MEDIA_CATALOG.exteriors[9]],
    interiorImages: [MEDIA_CATALOG.commercial[2]],
    titleTemplates: ['Modern Industrial Factory Facility in {loc}', 'Heavy Industrial Manufacturing Shed in {loc}', 'Engineered Production Plant in {loc}'],
  },
  industrial_plot: {
    subType: 'TSIIC Industrial Plot',
    category: 'industrial',
    areaSqFtMultiplier: 4.5,
    bedrooms: [],
    bathrooms: [],
    amenities: ['TSIIC Approved Industrial Zone', 'High-Tension Power Feeder Line', 'Heavy-Duty Concrete Industrial Roads', 'Drainage & Storm Water Canalization', 'Fire Hydrant Coverage'],
    exteriorImages: [MEDIA_CATALOG.exteriors[8], MEDIA_CATALOG.floorPlans[2]],
    interiorImages: [MEDIA_CATALOG.floorPlans[2]],
    titleTemplates: ['TSIIC Approved Industrial Plot in {loc}', 'Heavy Industrial Development Plot in {loc}', 'Manufacturing Zone Land in {loc}'],
  },
  cold_storage: {
    subType: 'Multi-Chamber Cold Storage',
    category: 'industrial',
    areaSqFtMultiplier: 4.0,
    bedrooms: [],
    bathrooms: [2],
    amenities: ['Multi-Temperature Climate Zones (-25°C to +15°C)', 'Ammonia Refrigeration Compressors', 'Insulated PUF Panel Chambers', 'Reefer Truck Dock Levelers', 'Triple Redundant Power Generators'],
    exteriorImages: [MEDIA_CATALOG.exteriors[9], MEDIA_CATALOG.exteriors[8]],
    interiorImages: [MEDIA_CATALOG.commercial[2]],
    titleTemplates: ['Temperature-Controlled Cold Storage in {loc}', 'Multi-Commodity Cold Chain Hub in {loc}', 'Advanced Refrigerated Logistics Facility in {loc}'],
  },
  hotel_resort: {
    subType: 'Boutique Hotel & Eco Resort',
    category: 'hospitality',
    areaSqFtMultiplier: 7.0,
    bedrooms: [10, 20],
    bathrooms: [12, 22],
    amenities: ['Infinity Horizon Pool', 'Multi-Cuisine Fine Dine Restaurant', 'Lush Event Banquet Lawn', 'Ayurvedic Wellness Spa', 'Commercial Kitchen & Bakery Wing'],
    exteriorImages: [MEDIA_CATALOG.exteriors[3], MEDIA_CATALOG.exteriors[0], MEDIA_CATALOG.amenities[0]],
    interiorImages: [MEDIA_CATALOG.amenities[0], MEDIA_CATALOG.amenities[2], MEDIA_CATALOG.bedrooms[0]],
    titleTemplates: ['Boutique Luxury Resort in {loc}', 'Eco-Friendly Heritage Resort in {loc}', 'Scenic Countryside Hotel & Retreat in {loc}'],
  },
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Procedural generation function that generates 3 real, robust mock properties
 * for every property type in every locality.
 */
export function generateMockProperties(): IPropertyData[] {
  const generated: IPropertyData[] = [];
  let reraCounter = 5000;

  LOCALITIES_CONFIG.forEach((locality, locIdx) => {
    PROPERTY_TYPES.forEach((pType, typeIdx) => {
      const meta = TYPE_METADATA[pType];

      for (let variant = 1; variant <= 3; variant++) {
        reraCounter++;
        const bhk = meta.bedrooms.length > 0
          ? meta.bedrooms[(variant - 1) % meta.bedrooms.length]
          : 0;
        const baths = meta.bathrooms.length > 0
          ? meta.bathrooms[(variant - 1) % meta.bathrooms.length]
          : 0;

        // Base area calculation
        const baseArea = Math.round(1400 * meta.areaSqFtMultiplier);
        const areaSqFt = Math.round(baseArea * (0.9 + variant * 0.1));

        // Listing type logic:
        // Variant 1: Sale (Premium)
        // Variant 2: Sale (Featured or Basic)
        // Variant 3: Rent (or Lease for commercial/industrial)
        let listingType: 'sale' | 'rent' | 'lease' = 'sale';
        let listingTier: 'basic' | 'featured' | 'premium' = 'basic';
        let isFeatured = false;

        if (variant === 1) {
          listingType = 'sale';
          listingTier = 'premium';
          isFeatured = true;
        } else if (variant === 2) {
          listingType = 'sale';
          listingTier = 'featured';
          isFeatured = (locIdx + typeIdx) % 2 === 0;
        } else {
          // Variant 3: Rent or Lease
          if (['commercial', 'office', 'shop', 'warehouse', 'factory', 'industrial_plot', 'cold_storage'].includes(pType)) {
            listingType = 'lease';
            listingTier = 'featured';
          } else if (['plot', 'residential_plot', 'commercial_plot', 'agricultural_land', 'land'].includes(pType)) {
            listingType = 'sale'; // Plots are always for sale
            listingTier = 'basic';
          } else {
            listingType = 'rent';
            listingTier = 'featured';
          }
        }

        // Realistic Price Calculation
        let price = 0;
        if (listingType === 'sale') {
          // Sale Price = area * basePricePerSqFt (calibrated to locality)
          const multiplier = pType === 'penthouse' ? 1.25 : pType === 'villa' ? 1.15 : pType === 'commercial' ? 1.3 : 1.0;
          price = Math.round((areaSqFt * locality.basePricePerSqFt * multiplier) / 50000) * 50000;
        } else if (listingType === 'rent') {
          // Monthly rent = ~0.25% to 0.35% of property asset value
          const assetVal = areaSqFt * locality.basePricePerSqFt;
          price = Math.round((assetVal * 0.003) / 1000) * 1000;
          if (price < 15000) price = 15000;
        } else {
          // Commercial / Industrial lease: monthly rate per sqft
          const leaseRatePerSqFt = locality.basePricePerSqFt > 10000 ? 75 : 45;
          price = Math.round((areaSqFt * leaseRatePerSqFt) / 5000) * 5000;
        }

        // Title generation
        const template = meta.titleTemplates[(variant - 1) % meta.titleTemplates.length];
        const title = template
          .replace('{bhk}', String(bhk))
          .replace('{loc}', locality.name);

        const street = locality.streets[(variant + typeIdx) % locality.streets.length];
        const landmark = locality.landmarks[(variant + typeIdx) % locality.landmarks.length];
        const slug = slugify(`${title}-${locality.name}-v${variant}-${locIdx * 100 + typeIdx}`);

        // Geospatial coordinates with realistic micro-offsets around centroid
        const offsetLng = ((variant * 3 + typeIdx * 2) % 11 - 5) * 0.0019;
        const offsetLat = ((variant * 2 + typeIdx * 3) % 9 - 4) * 0.0017;
        const propLng = Number((locality.centroid[0] + offsetLng).toFixed(6));
        const propLat = Number((locality.centroid[1] + offsetLat).toFixed(6));

        // Closed 5-point counter-clockwise polygon ring for MongoDB 2dsphere
        const half = 0.00035;
        const parcelPolygon = {
          type: 'Polygon' as const,
          coordinates: [
            [
              [Number((propLng - half).toFixed(6)), Number((propLat - half).toFixed(6))], // Bottom-Left
              [Number((propLng + half).toFixed(6)), Number((propLat - half).toFixed(6))], // Bottom-Right
              [Number((propLng + half).toFixed(6)), Number((propLat + half).toFixed(6))], // Top-Right
              [Number((propLng - half).toFixed(6)), Number((propLat + half).toFixed(6))], // Top-Left
              [Number((propLng - half).toFixed(6)), Number((propLat - half).toFixed(6))], // Closed
            ],
          ],
        };

        // Media items
        const extImg = meta.exteriorImages[(variant - 1) % meta.exteriorImages.length];
        const media = [
          { url: extImg, caption: `${title} - Exterior View`, order: 0 },
          ...meta.interiorImages.map((img, i) => ({
            url: img,
            caption: `${title} - Interior Perspective ${i + 1}`,
            order: i + 1,
          })),
        ];

        // Owner assignment
        const ownerEmail = AGENT_EMAILS[(locIdx + typeIdx + variant) % AGENT_EMAILS.length];

        // Rich realistic description
        const description = `${title} presents an exceptional real estate opportunity situated along ${street}, ${landmark} in the high-demand micro-market of ${locality.name}, Hyderabad. ` +
          `Spanning ${areaSqFt.toLocaleString('en-IN')} sq.ft., this ${meta.subType.toLowerCase()} is meticulously planned with ${locality.vibe}. ` +
          `The property offers ${bhk > 0 ? `${bhk} well-ventilated bedrooms, ${baths} bathrooms, ` : ''}` +
          `premium fixtures, high-grade flooring, ample natural ventilation, and seamless access to key arterial transit routes, educational institutions, and healthcare centers. ` +
          `Key highlights include ${meta.amenities.slice(0, 4).join(', ')}. Registered under Telangana RERA: P0240000${reraCounter}.`;

        const propertyItem: IPropertyData = {
          title,
          slug,
          description,
          price,
          listingType,
          propertyType: pType,
          propertySubType: meta.subType,
          status: 'available',
          listingTier,
          address: {
            line1: `${street}, ${landmark}`,
            locality: locality.name,
            city: locality.city || 'Hyderabad',
            state: locality.state || 'Telangana',
            pincode: locality.pincode,
            country: locality.country || 'India',
          },
          location: {
            type: 'Point',
            coordinates: [propLng, propLat],
          },
          parcelPolygon,
          parcelAreaSqFt: areaSqFt,
          features: {
            ...(bhk > 0 ? { bedrooms: bhk } : {}),
            ...(baths > 0 ? { bathrooms: baths } : {}),
            balconies: bhk > 2 ? 2 : 1,
            areaSqFt,
            furnishing: variant === 1 ? 'fully-furnished' : variant === 2 ? 'semi-furnished' : 'unfurnished',
            parking: variant === 1 ? 2 : 1,
            floorNumber: ['apartment', 'penthouse', 'studio', 'serviced_apartment', 'office'].includes(pType) ? variant * 4 + 2 : undefined,
            totalFloors: ['apartment', 'penthouse', 'studio', 'serviced_apartment', 'office'].includes(pType) ? 24 : 3,
            facing: variant === 1 ? 'East' : variant === 2 ? 'North-East' : 'North',
            age: variant === 1 ? '0-1 Years' : variant === 2 ? '1-3 Years' : 'New Construction',
            possessionStatus: variant === 3 ? 'Ready to Move' : 'Ready to Move',
          },
          amenities: meta.amenities,
          media,
          videoUrl: MEDIA_CATALOG.videos[(locIdx + variant) % MEDIA_CATALOG.videos.length],
          virtualTourUrl: MEDIA_CATALOG.virtualTours[(locIdx + variant) % MEDIA_CATALOG.virtualTours.length],
          ownerEmail,
          reraNumber: `P0240000${reraCounter}`,
          views: Math.floor(850 + Math.random() * 4200),
          isVerified: true,
          isFeatured,
        };

        generated.push(propertyItem);
      }
    });
  });

  return generated;
}
