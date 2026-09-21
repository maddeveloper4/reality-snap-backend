import { Counter } from '../modules/common/counter.model';

export interface SequenceConfig {
  prefix: string;
  startSeq: number; // Base offset (first generated ID will be startSeq + 1)
  padding: number;  // Minimum zero-padding length
}

export const ROLE_SEQUENCE_CONFIGS: Record<string, SequenceConfig> = {
  vendor: { prefix: 'VND', startSeq: 1000, padding: 4 },   // First is VND-1001
  agent: { prefix: 'AGT', startSeq: 1000, padding: 4 },    // First is AGT-1001
  builder: { prefix: 'BLD', startSeq: 1000, padding: 4 },  // First is BLD-1001
  owner: { prefix: 'OWN', startSeq: 1000, padding: 4 },    // First is OWN-1001
  buyer: { prefix: 'BYR', startSeq: 10000, padding: 5 },   // First is BYR-10001
  admin: { prefix: 'ADM', startSeq: 1000, padding: 4 },    // First is ADM-1001
};

export class IdGeneratorService {
  /**
   * Generates the next sequential, collision-proof ID for a given role or entity.
   * Atomically increments the sequence in MongoDB, guaranteeing 100% uniqueness
   * even across concurrent requests and multi-instance environments.
   *
   * @param sequenceType Role or entity type (e.g., 'vendor', 'agent', 'buyer', etc.)
   * @returns Formatted ID string (e.g., 'VND-1042')
   */
  public static async getNextId(sequenceType: string | any): Promise<string> {
    const rawKey =
      typeof sequenceType === 'string'
        ? sequenceType
        : sequenceType && typeof sequenceType === 'object' && 'slug' in sequenceType
        ? sequenceType.slug
        : String(sequenceType || 'buyer');
    const key = rawKey.toLowerCase();
    const config = ROLE_SEQUENCE_CONFIGS[key] || {
      prefix: key.toUpperCase().slice(0, 3),
      startSeq: 1000,
      padding: 4,
    };

    // Atomically increment counter
    const counter = await Counter.findOneAndUpdate(
      { _id: key },
      {
        $inc: { seq: 1 },
        $setOnInsert: {
          prefix: config.prefix,
          padding: config.padding,
        },
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: false,
      }
    );

    let currentSeq = counter.seq;

    // If counter was newly created with seq = 1, adjust to the desired startSeq offset + 1
    if (currentSeq <= config.startSeq) {
      const targetSeq = config.startSeq + 1;
      const adjusted = await Counter.findOneAndUpdate(
        { _id: key, seq: { $lte: config.startSeq } },
        { $set: { seq: targetSeq } },
        { new: true }
      );
      if (adjusted) {
        currentSeq = adjusted.seq;
      }
    }

    const padding = counter.padding || config.padding;
    const prefix = counter.prefix || config.prefix;
    const paddedNumber = String(currentSeq).padStart(padding, '0');

    return `${prefix}-${paddedNumber}`;
  }

  /**
   * Validates if an ID string matches the expected pattern for a specific role or entity.
   */
  public static isValidId(id: string, sequenceType?: string): boolean {
    if (!id || typeof id !== 'string') return false;

    if (sequenceType) {
      const config = ROLE_SEQUENCE_CONFIGS[sequenceType.toLowerCase()];
      if (!config) return false;
      const regex = new RegExp(`^${config.prefix}-\\d{${config.padding},}$`);
      return regex.test(id);
    }

    // Generic check for PREFIX-NUMBER (at least 3 uppercase letters, hyphen, 4+ digits)
    return /^[A-Z]{2,4}-\d{4,}$/.test(id);
  }
}
