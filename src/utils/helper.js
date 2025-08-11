import prisma from '../prisma/client.js';

export function getImageUrl(path, folderName) {
  if (!path) return null;
  // If it's already a full URL
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  return `https://onesourcedoc.s3.eu-west-1.amazonaws.com/${folderName}/${path.replace(/^\/+/, '')}`;
}


export const getBaseSearchQuery = async (req, query, searchColumns = []) => {
  const page = Math.max(parseInt(req.query.page || 1), 1);
  const perPage = Math.max(parseInt(req.query.per_page || 10), 10);
  const search = req.query.q || '';

  const where = search
    ? {
        OR: searchColumns.map(col => ({
          [col]: { contains: search, mode: 'insensitive' }
        }))
      }
    : {};

  const skip = (page - 1) * perPage;
  const take = perPage;

  // const [data, total] = await Promise.all([
  //   prisma.highlight.findMany({ ...query, where, skip, take, orderBy: { created_at: 'desc' } }),
  //   // prisma.highlight.count({ where })
  // ]);
  const data =[]
  const total = 0

  
  return [query, {
    current_page: page,
    per_page: perPage,
    total,
    last_page: Math.ceil(total / perPage)
  }];
};

// Mock top viewed data
export const getTopViewedItem = async (items, action) => {
  const groupedCounts = {};
  const allCounts = {};

  items.forEach(post => {
    groupedCounts[post.id] = Math.floor(Math.random() * 50);
    allCounts[post.id] = Math.floor(Math.random() * 100);
  });

  return {
    groupedCounts,
    allCountsData: allCounts
  };
};