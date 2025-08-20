BigInt.prototype.toJSON = function() {
  return Number(this);
};
BigInt.prototype.valueOf = function() {
  return this;
};


