const crypto = require('crypto');

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const generateSlug = (text) => {
  return text
    .toLowerCase()
    .replace(/[^\w ]+/g, '')
    .replace(/ +/g, '-');
};

const formatCurrency = (amount, currency = 'INR') => {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency }).format(amount);
};

const calculateEMI = (principal, rate, tenure) => {
  const monthlyRate = rate / 12 / 100;
  const emi = (principal * monthlyRate * Math.pow(1 + monthlyRate, tenure)) / (Math.pow(1 + monthlyRate, tenure) - 1);
  return Math.round(emi);
};

const calculateAffordability = (monthlyIncome, existingEMI, savings, interestRate = 8.5, tenure = 240) => {
  const availableEMI = monthlyIncome * 0.5 - existingEMI;
  const monthlyRate = interestRate / 12 / 100;
  const maxLoan = (availableEMI * (Math.pow(1 + monthlyRate, tenure) - 1)) / (monthlyRate * Math.pow(1 + monthlyRate, tenure));
  return Math.round(maxLoan + savings);
};

const paginationResult = (total, page, limit) => ({
  total,
  page,
  limit,
  pages: Math.ceil(total / limit),
  hasMore: page * limit < total,
});

module.exports = {
  generateOTP,
  generateSlug,
  formatCurrency,
  calculateEMI,
  calculateAffordability,
  paginationResult,
};
