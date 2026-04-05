class APIFeatures {
  constructor(query, queryString) {
    this.query = query;
    this.queryString = queryString;
  }

  filter() {
    const queryObj = { ...this.queryString };
    const excludedFields = ['page', 'sort', 'limit', 'fields', 'search'];
    excludedFields.forEach((el) => delete queryObj[el]);

    // Support: ?type=income&category=food
    // Support date range: ?startDate=2024-01-01&endDate=2024-12-31
    const filters = {};
    if (queryObj.type) filters.type = queryObj.type;
    if (queryObj.category) filters.category = queryObj.category;
    if (queryObj.startDate || queryObj.endDate) {
      filters.date = {};
      if (queryObj.startDate) filters.date.$gte = new Date(queryObj.startDate);
      if (queryObj.endDate) filters.date.$lte = new Date(queryObj.endDate);
    }
    if (queryObj.minAmount || queryObj.maxAmount) {
      filters.amount = {};
      if (queryObj.minAmount) filters.amount.$gte = Number(queryObj.minAmount);
      if (queryObj.maxAmount) filters.amount.$lte = Number(queryObj.maxAmount);
    }

    this.query = this.query.find(filters);
    return this;
  }

  search() {
    if (this.queryString.search) {
      this.query = this.query.find({
        description: { $regex: this.queryString.search, $options: 'i' },
      });
    }
    return this;
  }

  sort() {
    if (this.queryString.sort) {
      const sortBy = this.queryString.sort.split(',').join(' ');
      this.query = this.query.sort(sortBy);
    } else {
      this.query = this.query.sort('-date -createdAt');
    }
    return this;
  }

  paginate() {
    const page = Math.max(1, parseInt(this.queryString.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(this.queryString.limit, 10) || 20));
    const skip = (page - 1) * limit;
    this.query = this.query.skip(skip).limit(limit);
    this.page = page;
    this.limit = limit;
    return this;
  }
}

module.exports = APIFeatures;