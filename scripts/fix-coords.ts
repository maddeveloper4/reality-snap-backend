import mongoose from 'mongoose';
import { Property } from '../src/modules/property/property.model';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const CITY_COORDS: Record<string, [number, number]> = {
  'Mumbai': [72.8777, 19.0760],
  'Bangalore': [77.5946, 12.9716],
  'Chennai': [80.2707, 13.0827],
  'Hyderabad': [78.4867, 17.3850],
  'Delhi NCR': [77.2090, 28.6139],
  'Pune': [73.8567, 18.5204],
};

const LOCALITY_COORDS: Record<string, [number, number]> = {
  'Bandra West': [72.8333, 19.0596],
  'Andheri West': [72.8362, 19.1363],
  'Juhu': [72.8276, 19.1075],
  'Powai': [72.9051, 19.1176],
  'Koramangala': [77.6271, 12.9352],
  'Indiranagar': [77.6412, 12.9784],
  'Whitefield': [77.7499, 12.9698],
  'T Nagar': [80.2316, 13.0418],
  'Adyar': [80.2573, 13.0012],
  'Banjara Hills': [78.4398, 17.4156],
  'Jubilee Hills': [78.4069, 17.4311],
  'Gachibowli': [78.3615, 17.4401],
  'Gurgaon': [77.0266, 28.4595],
  'Noida': [77.3910, 28.5355],
  'Koregaon Park': [73.8968, 18.5362],
  'Viman Nagar': [73.9143, 18.5679],
};

async function fixCoordinates() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/reality_snap';
    console.log(`Connecting to ${mongoUri}...`);
    await mongoose.connect(mongoUri);
    console.log('Connected to DB');

    const properties = await Property.find({});
    let updatedCount = 0;

    for (const prop of properties) {
      let needsUpdate = false;
      
      // If coordinates are missing, [0,0], or improperly formatted
      if (
        !prop.location || 
        !prop.location.coordinates || 
        prop.location.coordinates.length !== 2 ||
        (prop.location.coordinates[0] === 0 && prop.location.coordinates[1] === 0)
      ) {
        needsUpdate = true;
      }

      if (needsUpdate) {
        const city = prop.address?.city;
        const locality = prop.address?.locality;
        
        let newCoords = null;
        
        if (locality && LOCALITY_COORDS[locality]) {
          newCoords = LOCALITY_COORDS[locality];
        } else if (city && CITY_COORDS[city]) {
          newCoords = CITY_COORDS[city];
        } else {
          // Fallback to center of India if unknown
          newCoords = [78.9629, 20.5937];
        }

        await Property.updateOne(
          { _id: prop._id },
          { $set: { location: { type: 'Point', coordinates: newCoords } } }
        );
        updatedCount++;
        console.log(`Updated property ${prop._id} (${city} - ${locality}) to ${newCoords}`);
      }
    }

    console.log(`Successfully updated ${updatedCount} properties.`);
  } catch (error) {
    console.error('Error fixing coordinates:', error);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected from DB');
  }
}

fixCoordinates();
