const isValidAmount = (value) => Number.isFinite(Number(value)) && Number(value) > 0;

module.exports = { isValidAmount };
