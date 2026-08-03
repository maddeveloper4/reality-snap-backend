const { Client } = require('@elastic/elasticsearch');

const esClient = new Client({
  node: process.env.ELASTICSEARCH_URL || 'http://localhost:9200',
});

const createPropertyIndex = async () => {
  const indexExists = await esClient.indices.exists({ index: process.env.ELASTICSEARCH_INDEX_PROPERTIES });
  if (!indexExists) {
    await esClient.indices.create({
      index: process.env.ELASTICSEARCH_INDEX_PROPERTIES,
      body: {
        mappings: {
          properties: {
            title: { type: 'text', analyzer: 'standard' },
            description: { type: 'text', analyzer: 'standard' },
            propertyType: { type: 'keyword' },
            listingType: { type: 'keyword' },
            price: { type: 'float' },
            size: { type: 'float' },
            bedrooms: { type: 'integer' },
            bathrooms: { type: 'integer' },
            city: { type: 'keyword' },
            locality: { type: 'text' },
            state: { type: 'keyword' },
            location: { type: 'geo_point' },
            amenities: { type: 'keyword' },
            furnishing: { type: 'keyword' },
            possessionStatus: { type: 'keyword' },
            isVerified: { type: 'boolean' },
            status: { type: 'keyword' },
            createdAt: { type: 'date' },
          },
        },
      },
    });
    console.log('Elasticsearch property index created');
  }
};

const createProjectIndex = async () => {
  const indexExists = await esClient.indices.exists({ index: process.env.ELASTICSEARCH_INDEX_PROJECTS });
  if (!indexExists) {
    await esClient.indices.create({
      index: process.env.ELASTICSEARCH_INDEX_PROJECTS,
      body: {
        mappings: {
          properties: {
            name: { type: 'text', analyzer: 'standard' },
            description: { type: 'text', analyzer: 'standard' },
            builderName: { type: 'text' },
            propertyType: { type: 'keyword' },
            priceMin: { type: 'float' },
            priceMax: { type: 'float' },
            city: { type: 'keyword' },
            locality: { type: 'text' },
            location: { type: 'geo_point' },
            possessionDate: { type: 'date' },
            reraRegistered: { type: 'boolean' },
            status: { type: 'keyword' },
            createdAt: { type: 'date' },
          },
        },
      },
    });
    console.log('Elasticsearch project index created');
  }
};

const initElasticsearch = async () => {
  try {
    await esClient.ping();
    console.log('Elasticsearch connected');
    await createPropertyIndex();
    await createProjectIndex();
  } catch (err) {
    console.log('Elasticsearch not available, search will fallback to MongoDB');
  }
};

module.exports = { esClient, initElasticsearch };
