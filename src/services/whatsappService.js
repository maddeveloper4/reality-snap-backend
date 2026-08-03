const axios = require('axios');

const sendWhatsAppMessage = async (to, templateName, parameters = []) => {
  const response = await axios.post(
    `${process.env.WHATSAPP_API_URL}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      messaging_product: 'whatsapp',
      to,
      type: 'template',
      template: {
        name: templateName,
        language: { code: 'en' },
        components: parameters.length
          ? [{ type: 'body', parameters: parameters.map((p) => ({ type: 'text', text: p })) }]
          : [],
      },
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
    }
  );
  return response.data;
};

const sendWhatsAppText = async (to, message) => {
  const response = await axios.post(
    `${process.env.WHATSAPP_API_URL}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
    {
      messaging_product: 'whatsapp',
      to,
      type: 'text',
      text: { body: message },
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json',
      },
    }
  );
  return response.data;
};

module.exports = { sendWhatsAppMessage, sendWhatsAppText };
