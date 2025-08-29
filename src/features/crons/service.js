import { Prisma } from '@prisma/client';
import prisma from "../../database/prisma/client.js";
import { formatUTC, dateToYMD } from '../../core/utils/datetime.js';


const userIds = [
  40, 46, 59, 167, 2, 16554, 16821, 17562, 17486, 17563, 18210, 17667, 17708, 17874, 18009, 18004, 18005, 18206,
  22422, 22418, 22496, 22898, 29521, 29406, 78316, 298316, 2147487348, 2147489242, 2147489564, 2147489757,
  2147491346, 2147492932, 2147488970
];

export async function processCountryQuantityViewsReaders() {
  const notIncludedCountry = [
    "CEN", "Content Ed Net", "DE", "Dove Medical", "EU", "Mandatory registration",
    "Smith & Nephew", "Swiss", "Tafamidis (Vyndaqel)", "International", "Global", "Partners"
  ];

  for (const duid of userIds) {
    const clientsData = await prisma.pdfs.findMany({
      select: {
        id: true,
        country: true,
        created: true,
        limit: true,
        exp_datetime: true
      },
      where: {
        country: { not: '' },
        OR: [
          { uploaded_by: duid },
          { multiple_publisher: { contains: `"${duid}"` } }
        ]
      },
      orderBy: { country: 'asc' }
    });

    if (clientsData.length === 0) continue;

    const filteredPdfs = clientsData.filter(pdf => !notIncludedCountry.includes(pdf.country));
    if (filteredPdfs.length === 0) continue;

    const pdfIds = filteredPdfs.map(pdf => pdf.id);

    const allReaderData = await prisma.static_pdfs.findMany({
      where: {
        pdf_id: { in: pdfIds },
        viewer_type: 'reader',
        campaign_name: { not: 'Reparkive' }
      },
      select: {
        pdf_id: true,
        ip_address: true
      }
    });

    const pdfToCountryMap = new Map();
    filteredPdfs.forEach(pdf => {
      pdfToCountryMap.set(pdf.id, pdf.country);
    });

    const countryStats = new Map();
    const countryIpSets = new Map();

    filteredPdfs.forEach(pdf => {
      const country = pdf.country;
      if (!countryStats.has(country)) {
        countryStats.set(country, {
          over_all_opening_readers: 0,
          over_all_unique_readers_by_ip: 0,
          limit: 0,
          pdf_ids: new Set(),
          country: country,
          created: formatUTC(pdf.created, 'yyyy-MM-dd HH:mm:ss'),
          exp_datetime: formatUTC(pdf.exp_datetime, 'yyyy-MM-dd HH:mm:ss')
        });
        countryIpSets.set(country, new Set());
      }
      const stats = countryStats.get(country);
      stats.limit += pdf.limit || 0;
      stats.pdf_ids.add(pdf.id);
    });

    allReaderData.forEach(reader => {
      const country = pdfToCountryMap.get(reader.pdf_id);
      if (country && countryStats.has(country)) {
        const stats = countryStats.get(country);
        const ipSet = countryIpSets.get(country);
        stats.over_all_opening_readers++;
        if (!ipSet.has(reader.ip_address)) {
          ipSet.add(reader.ip_address);
          stats.over_all_unique_readers_by_ip++;
        }
      }
    });

    const details = {};
    countryStats.forEach((stats, country) => {
      details[country] = {
        ...stats,
        pdf_id: Array.from(stats.pdf_ids)[0]
      };
      delete details[country].pdf_ids;
    });
    await upsertGraphData('country_quantity_views_readers', duid, details)
  }
  return;
}

export async function processResellerQuantityViewReaders() {
  const notIncludedReseller = ["Demo_inforMed", "medarkive"];
  const excludedPublisherIds = ["88", "40", "16554"];

  for (const duid of userIds) {
    const details = {};
    let publisherData;
    if (duid === 2147491346) {
      publisherData = await prisma.$queryRawUnsafe(`
        SELECT DISTINCT ON (multiple_publisher)
          id,
          multiple_publisher,
          created,
          limit,
          CASE
            WHEN exp_datetime = '0000-00-00 00:00:00' THEN NULL
            ELSE DATE_FORMAT(exp_datetime, '%Y-%m-%d %H:%i:%s')
          END AS exp_datetime
        FROM pdfs
        WHERE multiple_publisher NOT LIKE '%[''/'']%'
          AND (
            uploaded_by = ${duid}
            OR multiple_publisher LIKE '%' || ${duid} || '%'
          )
          AND multiple_publisher NOT LIKE '%"88"%'
          AND multiple_publisher NOT LIKE '%"40"%'
          AND multiple_publisher NOT LIKE '%"16554"%'
        ORDER BY multiple_publisher ASC
      `);
    } else {
      publisherData = await prisma.$queryRaw(Prisma.sql`
        SELECT
          id,
          multiple_publisher,
          DATE_FORMAT(created, '%Y-%m-%d %H:%i:%s') AS created,
          "limit",
          CASE
            WHEN exp_datetime = '0000-00-00 00:00:00' THEN NULL
            ELSE DATE_FORMAT(exp_datetime, '%Y-%m-%d %H:%i:%s')
          END AS exp_datetime
        FROM
          pdfs
        WHERE
          multiple_publisher NOT LIKE '%/%'
          AND (
            uploaded_by = ${duid}
            OR multiple_publisher LIKE ${`%"${duid}"%`}
          )
        GROUP BY
          multiple_publisher
        ORDER BY
          multiple_publisher ASC;
      `);
    }

    if (publisherData.length === 0) continue;
    const allPublisherIds = new Set();
    const pdfsByPublisherId = new Map();

    for (let pdfPubData of publisherData) {
      try {
        const decodePublisher = JSON.parse(pdfPubData.multiple_publisher || '[]');

        if (Array.isArray(decodePublisher) && decodePublisher.length > 0) {
          for (const publisherId of decodePublisher) {
            if (publisherId === '' || (duid === 2 && [2147489757, 2147489242].includes(publisherId))) {
              continue;
            }

            allPublisherIds.add(publisherId);

            if (!pdfsByPublisherId.has(publisherId)) {
              pdfsByPublisherId.set(publisherId, []);
            }
            pdfsByPublisherId.get(publisherId).push(pdfPubData);
          }
        }
      } catch (error) {
        console.error('Error parsing multiple_publisher:', error);
      }
    }

    if (allPublisherIds.size === 0) continue;

    const allMultipublishers = [...new Set(Array.from(allPublisherIds).map(id => Number(id)))];
    for (let i = 0; i < allMultipublishers.length; i++) {

      const uniquePublisherIds = [allMultipublishers?.[i]];
      const batchSize = 100;
      const allClientsData = [];

      for (let i = 0; i < uniquePublisherIds.length; i += batchSize) {
        const batchIds = uniquePublisherIds.slice(i, i + batchSize);

        const batchQuery = Prisma.sql`
          SELECT
            users.username,
            users.name,
            pdfs.id,
            pdfs.multiple_publisher,
            pdfs.created,
            pdfs.limit,
            CASE
              WHEN pdfs.exp_datetime = '0000-00-00 00:00:00' THEN NULL
              ELSE pdfs.exp_datetime
            END as exp_datetime
          FROM
            pdfs
          LEFT JOIN
            users ON users.id IN (${Prisma.join(batchIds)})
          WHERE
            (
              ${Prisma.join(
          batchIds.map(id => Prisma.sql`pdfs.multiple_publisher LIKE ${`%${id}%`}`),
          ' OR '
        )}
              AND ${Prisma.join(
          excludedPublisherIds.map(id => Prisma.sql`pdfs.multiple_publisher NOT LIKE ${`%"${id}"%`}`),
          ' AND '
        )}
            ) OR pdfs.uploaded_by = ${duid}
          ORDER BY
            users.name ASC, pdfs.multiple_publisher ASC;
        `;

        const batchResults = await prisma.$queryRaw(batchQuery);
        allClientsData.push(...batchResults);
      }
      const clientsByUsername = {};
      for (const clientData of allClientsData) {
        if (notIncludedReseller.includes(clientData?.name)) continue;

        if (!clientsByUsername[clientData.name]) {
          clientsByUsername[clientData.name] = [];
        }
        clientsByUsername[clientData.name].push(clientData);
      }

      for (const [username, clientPdfs] of Object.entries(clientsByUsername)) {
        const pdfIds = clientPdfs.map(pdf => pdf.id);

        if (pdfIds.length === 0) continue;

        // Batch query for overall opening readers
        const openingReadersResult = await prisma.static_pdfs.groupBy({
          by: ['pdf_id'],
          where: {
            pdf_id: { in: pdfIds },
            viewer_type: 'reader',
            campaign_name: { not: 'Reparkive' }
          },
          _count: {
            id: true
          }
        });

        const openingReadersMap = new Map();
        openingReadersResult.forEach(result => {
          openingReadersMap.set(result.pdf_id, result._count.id);
        });

        // CORRECTED: Get unique IPs per PDF
        // First get all reader records for these PDFs
        const allReaderRecords = await prisma.static_pdfs.findMany({
          where: {
            pdf_id: { in: pdfIds },
            viewer_type: 'reader',
            campaign_name: { not: 'Reparkive' }
          },
          select: {
            pdf_id: true,
            ip_address: true
          }
        });

        // Count unique IPs per PDF
        const uniqueReadersByPdf = new Map();
        const ipCacheByPdf = new Map();

        // Initialize the map
        pdfIds.forEach(pdfId => {
          uniqueReadersByPdf.set(pdfId, 0);
          ipCacheByPdf.set(pdfId, new Set());
        });

        // Count unique IPs
        allReaderRecords.forEach(record => {
          const ipSet = ipCacheByPdf.get(record.pdf_id);
          if (ipSet && !ipSet.has(record.ip_address)) {
            ipSet.add(record.ip_address);
            uniqueReadersByPdf.set(record.pdf_id, ipSet.size);
          }
        });

        // 6. Process results
        for (const pdfData of clientPdfs) {
          if (!details[username]) {
            details[username] = {};
          }

          if (!details[username][pdfData.id]) {
            details[username][pdfData.id] = {
              over_all_opening_readers: openingReadersMap.get(pdfData.id) || 0,
              over_all_unique_readers_by_ip: uniqueReadersByPdf.get(pdfData.id) || 0,
              limit: pdfData.limit || 0,
              pdf_id: pdfData.id,
              username: username,
              created: formatUTC(new Date(pdfData.created), "yyyy-MM-dd HH:mm:ss"),
              exp_datetime: formatUTC(new Date(pdfData.exp_datetime), "yyyy-MM-dd HH:mm:ss"),
            };
          }
        }
      }
    }
    await upsertGraphData('reseller_quantity_views_readers', duid, details)
  }
  return "DATA SAVE";
}

export async function processClientQuantityViewReaders() {
  const notIncludedReseller = ["inforMed.pro", "MedArkive", "Sample", "Sample Ebook", "Wiley", "?", "??"];
  const baseSelect = {
    id: true,
    sales_id: true,
    company: true,
    created: true,
    limit: true,
    pdf_thumb: true,
    code: true,
    folder_name: true,
    ibu: true,
    exp_datetime: true
  };
  let whereCondition = {};
  let orCondition = [];

  for (const duid of userIds) {
    if (duid === 2147492932) {
      whereCondition = { company: { not: '' } };
      orCondition = [
        { uploaded_by: duid },
        { pharma_id: { contains: `"${duid}"` } }
      ];
    } else if (duid === 29406) {
      whereCondition = { company: { notIn: ['', 'Elsevier', 'Docintel', 'MMS'] } };
      orCondition = [
        { uploaded_by: duid },
        { pharma_id: { contains: `"${duid}"` } }
      ];
    } else if (duid === 18206) {
      whereCondition = { company: { notIn: ['', 'Springer'] } };
      orCondition = [
        { uploaded_by: duid },
        { multiple_publisher: { contains: `"${duid}"` } }
      ];
    } else {
      whereCondition = { company: { not: '' } };
      orCondition = [
        { uploaded_by: duid },
        { multiple_publisher: { contains: `"${duid}"` } }
      ];
    }

    const clients_data = await prisma.pdfs.findMany({
      select: baseSelect,
      where: {
        ...whereCondition,
        OR: orCondition
      },
      orderBy: [{ company: 'asc' }, { id: 'desc' }]
    });

    if (!clients_data?.length) continue;
    const pdfIds = clients_data.map(p => p.id);

    const readersData = await prisma.static_pdfs.findMany({
      where: {
        pdf_id: { in: pdfIds },
        viewer_type: "reader",
        campaign_name: { not: "Reparkive" }
      },
      select: { pdf_id: true, ip_address: true }
    });

    const readersByPdf = readersData.reduce((acc, r) => {
      if (!acc[r.pdf_id]) acc[r.pdf_id] = [];
      acc[r.pdf_id].push(r.ip_address);
      return acc;
    }, {});

    const details = {};
    const companyIpSets = {};
    for (const pdf of clients_data) {
      if (!pdf.company || notIncludedReseller.includes(pdf.company)) continue;

      const readers = readersByPdf[pdf.id] || [];

      if (!details[pdf.company]) {
        details[pdf.company] = {
          over_all_opening_readers: 0,
          over_all_unique_readers_by_ip: 0,
          limit: 0,
          pdf_id: String(pdf.id),
          company: pdf.company,
          created: formatUTC(new Date(pdf.created), "yyyy-MM-dd HH:mm:ss"),
          exp_datetime: formatUTC(new Date(pdf.exp_datetime), "yyyy-MM-dd HH:mm:ss"),
        };
        companyIpSets[pdf.company] = new Set();
      }

      details[pdf.company].over_all_opening_readers += readers.length;
      for (const ip of readers) {
        if (!companyIpSets[pdf.company].has(ip)) {
          companyIpSets[pdf.company].add(ip);
          details[pdf.company].over_all_unique_readers_by_ip += 1;
        }
      }

      details[pdf.company].limit += pdf.limit;
    }
    await upsertGraphData("clients_quantity_views_readers", duid, details);
  }
  return "DATA SAVE";
}

export async function processCountryStats() {
  for (const duid of userIds) {
    let all_pdf_data;
    if (duid === 2147492932) {
      all_pdf_data = await prisma.pdfs.findMany({
        select: { id: true, limit: true },
        where: {
          OR: [
            { uploaded_by: duid },
            { pharma_id: { contains: `"${duid}"` } }
          ]
        },
        orderBy: { limit: 'desc' }
      });
    } else {
      all_pdf_data = await prisma.pdfs.findMany({
        select: { id: true, limit: true },
        where: {
          OR: [
            { uploaded_by: duid },
            { multiple_publisher: { contains: `"${duid}"` } }
          ]
        },
        orderBy: { limit: 'desc' }
      });
    }
    all_pdf_data = all_pdf_data?.length ? all_pdf_data : [];

    let details = {};
    for (const dd of all_pdf_data) {
      const pdf_id = dd.id;
      const limit = dd.limit;

      // Query 1: Opening readers grouped by country
      const openingReaders = await prisma.static_pdfs.groupBy({
        by: ['countryname'],
        where: {
          pdf_id,
          viewer_type: 'reader',
          campaign_name: { not: 'Reparkive' },
          browsername: { not: 'app' },
          countryname: { notIn: ['', '(null)'], not: null }
        },
        _count: { _all: true },
        orderBy: { countryname: 'asc' }
      });

      if (!openingReaders.length) continue;

      // Query 2: Unique readers grouped by (country, ip_address)
      const uniqueReaders = await prisma.static_pdfs.groupBy({
        by: ['countryname', 'ip_address'],
        where: {
          pdf_id,
          viewer_type: 'reader',
          campaign_name: { not: 'Reparkive' },
          ip_address: { not: '' },
          countryname: { notIn: ['', '(null)'], not: null }
        }
      });

      // Reduce uniqueReaders into counts per country
      const uniqueCounts = uniqueReaders.reduce((acc, row) => {
        acc[row.countryname] = (acc[row.countryname] || 0) + 1;
        return acc;
      }, {});

      // Merge results into details
      for (const opening of openingReaders) {
        const { countryname } = opening;
        const openCount = opening._count._all;
        const uniqueCount = uniqueCounts[countryname] || 0;

        if (!details[countryname]) {
          details[countryname] = {
            countryname,
            limit: 0,
            over_all_opening_readers: 0,
            over_all_unique_readers_by_ip: 0
          };
        }

        details[countryname].limit += limit;
        details[countryname].over_all_opening_readers += openCount;
        details[countryname].over_all_unique_readers_by_ip += uniqueCount;
      }
    }
    await upsertGraphData("willy_uk_country_stats", duid, details);
  }
  return "DATA SAVE";
}

export async function processSalesQuantity() {
  for (const duid of userIds) {
    let salesData;
    if (duid == 2147492932) {
      salesData = await prisma.$queryRawUnsafe(`
        SELECT
          pdfs.id,
          pdfs.sales_id,
          pdfs.title,
          pdfs.created,
          pdfs.limit,
          pdfs.pdf_thumb,
          pdfs.code,
          pdfs.folder_name,
          pdfs.ibu,
          pdfs.exp_datetime,
          role.name,
          role.email
        FROM pdfs
        INNER JOIN user_roles AS role ON role.id = pdfs.sales_id
        WHERE pdfs.sales_id != 0
          AND (
            pdfs.uploaded_by = ${duid}
            OR pdfs.pharma_id LIKE '%"${duid}"%'
          )
        ORDER BY pdfs.id DESC
      `);
    } else {
      salesData = await prisma.$queryRawUnsafe(`
        SELECT
          pdfs.id,
          pdfs.sales_id,
          pdfs.title,
          pdfs.created,
          pdfs.limit,
          pdfs.pdf_thumb,
          pdfs.code,
          pdfs.folder_name,
          pdfs.ibu,
          pdfs.exp_datetime,
          role.name,
          role.email
        FROM pdfs
        INNER JOIN user_roles AS role ON role.id = pdfs.sales_id
        WHERE pdfs.sales_id != 0
          AND (
            pdfs.uploaded_by = ${duid}
            OR pdfs.multiple_publisher LIKE '%"${duid}"%'
          )
        ORDER BY pdfs.id DESC
      `);
    }

    if (!salesData.length) return [];

    const pdfIds = salesData.map((pdf) => pdf.id);

    const openingReaders = await prisma.static_pdfs.groupBy({
      by: ["pdf_id"],
      where: {
        pdf_id: { in: pdfIds },
        viewer_type: "reader",
        campaign_name: { not: "Reparkive" },
      },
      _count: { pdf_id: true },
    });

    const uniqueReaders = await prisma.$queryRaw`
      SELECT pdf_id, COUNT(DISTINCT ip_address) AS unique_readers
      FROM static_pdfs
      WHERE pdf_id IN (${Prisma.join(pdfIds)})
        AND campaign_name <> 'Reparkive'
        AND viewer_type = 'reader'
      GROUP BY pdf_id
    `;

    const details = {};
    const openingMap = Object.fromEntries(
      openingReaders.map((r) => [r.pdf_id, r._count.pdf_id])
    );
    const uniqueMap = Object.fromEntries(
      uniqueReaders.map((r) => [r.pdf_id, Number(r.unique_readers)])
    );

    for (const pdf of salesData) {
      const sid = pdf.sales_id;

      details[sid] ??= {
        over_all_opening_readers: 0,
        over_all_unique_readers_by_ip: 0,
        limit: 0,
        sales_id: String(sid),
        pdf_id: String(pdf.id),
        name: pdf.name,
        email: pdf.email,
        created: formatUTC(pdf.created, 'yyyy-MM-dd HH:mm:ss'),
        exp_datetime: formatUTC(pdf.exp_datetime, 'yyyy-MM-dd HH:mm:ss'),
      };
      details[sid].over_all_opening_readers += openingMap[pdf.id] || 0;
      details[sid].over_all_unique_readers_by_ip += uniqueMap[pdf.id] || 0;
      details[sid].limit += pdf.limit;
    }
    await upsertGraphData("sales_quantity_views_readers", duid, details);
  }
  return "Data Save"
}

export async function processReadersPrecent() {
  for (const duid of userIds) {
    let get_pdf = ``;
    if (duid === 2147491477 || duid === 2147492932) {
      get_pdf = await prisma.$queryRaw`
        SELECT
          id,
          title,
          created,
          \`limit\`,
          CASE
            WHEN exp_datetime = '0000-00-00 00:00:00' THEN NULL
            ELSE DATE_FORMAT(exp_datetime, '%Y-%m-%d %H:%i:%s')
          END AS exp_datetime,
          company,
          country
        FROM pdfs
        WHERE uploaded_by = ${duid}
           OR pharma_id LIKE ${`%"${duid}"%`}
        ORDER BY \`limit\` DESC
      `;
    } else {
      get_pdf = await prisma.$queryRaw`
        SELECT
          id,
          title,
          created,
          \`limit\`,
          CASE
            WHEN exp_datetime = '0000-00-00 00:00:00' THEN NULL
            ELSE DATE_FORMAT(exp_datetime, '%Y-%m-%d %H:%i:%s')
          END AS exp_datetime,
          company,
          country
        FROM pdfs
        WHERE uploaded_by = ${duid}
           OR multiple_publisher LIKE ${`%"${duid}"%`}
        ORDER BY \`limit\` DESC
      `;
    }
    if (!get_pdf || get_pdf.length === 0) {
      return { pdfs_id: [99999], pdf_ids: {} };
    }

    const pdfIds = get_pdf.map(p => p.id);
    const readers = await prisma.static_pdfs.groupBy({
      by: ["pdf_id", "ip_address"],
      where: {
        pdf_id: { in: pdfIds },
        campaign_name: { not: "Reparkive" },
        viewer_type: "reader"
      },
      _count: { ip_address: true }
    });

    const pdfReaderCounts = readers.reduce((acc, r) => {
      acc[r.pdf_id] = (acc[r.pdf_id] || 0) + 1;
      return acc;
    }, {});

    const pdfPercentages = get_pdf.map(pdf => {
      const count = pdfReaderCounts[pdf.id] || 0;
      const divisor = pdf.limit !== 0 ? pdf.limit : 3000;
      const percent = Math.round((count * 100) / divisor);
      return { pdf_id: pdf.id, percent };
    });

    pdfPercentages.sort((a, b) => b.percent - a.percent);
    let pdfs_id = pdfPercentages.slice(0, 60).map(p => p.pdf_id);
    pdfs_id = pdfs_id.length > 0 ? pdfs_id : [99999];

    const get_pdfs = await prisma.$queryRaw`
      SELECT
        id,
        title,
        created,
        \`limit\`,
        pdf_thumb,
        code,
        folder_name,
        ibu,
        pdf_sub_title,
        exp_datetime,
        company,
        country,
        allow_download,
        allow_print,
        first_popup,
        only_first_popup
      FROM pdfs
      WHERE id IN (${Prisma.join(pdfs_id)})
        AND \`limit\` > 0
      ORDER BY FIELD(id, ${Prisma.join(pdfs_id)})
    `;
    const Listtoignore = [99999];
    const result = get_pdfs && get_pdfs.length > 0 ? get_pdfs : [];

    const allpdfIds = get_pdfs.map(p => p.id);

    const openingReaders = await prisma.static_pdfs.groupBy({
      by: ['pdf_id'],
      where: {
        pdf_id: { in: allpdfIds },
        viewer_type: 'reader',
        campaign_name: { not: 'Reparkive' }
      },
      _count: { pdf_id: true }
    });

    const uniqueReaders = await prisma.$queryRaw`
      SELECT pdf_id, COUNT(DISTINCT ip_address) AS unique_count
      FROM static_pdfs
      WHERE pdf_id IN (${Prisma.join(allpdfIds)})
        AND campaign_name <> 'Reparkive'
        AND viewer_type = 'reader'
      GROUP BY pdf_id
    `;

    const rtrReaders = await prisma.$queryRaw`
      SELECT pdf_id, COUNT(DISTINCT ip_address) AS rtr_count
      FROM pdf_time_tracks
      WHERE pdf_id IN (${Prisma.join(allpdfIds)})
        AND interval_sec > 0
      GROUP BY pdf_id
    `;

    const openingMap = Object.fromEntries(openingReaders.map(r => [r.pdf_id, r._count.pdf_id]));
    const uniqueMap = Object.fromEntries(uniqueReaders.map(r => [r.pdf_id, Number(r.unique_count)]));
    const rtrMap = Object.fromEntries(rtrReaders.map(r => [r.pdf_id, Number(r.rtr_count)]));

    const staticPdfAll = await prisma.static_pdfs.findMany({
      where: {
        pdf_id: { in: allpdfIds },
        viewer_type: 'reader',
        campaign_name: { not: 'Reparkive' }
      },
      select: { id: true, pdf_id: true, date: true, ip_address: true }
    });

    const userPdfsAll = await prisma.user_pdfs.findMany({
      where: {
        pdf_id: { in: allpdfIds },
        user_type: 'reader',
        status: 1,
        user_id: { notIn: Listtoignore }
      },
      select: { id: true, pdf_id: true, user_id: true, created: true }
    });

    const pdfActionsAll = await prisma.pdf_action_stats.findMany({
      where: {
        pdf_id: { in: allpdfIds },
        user_id: { not: 0 },
        action_status: { in: [2, 3] }
      },
      select: { id: true, pdf_id: true, user_id: true, created: true, action_status: true }
    });

    const monthArray = {
      "01": "Jan", "02": "Feb", "03": "Mar", "04": "Apr", "05": "May",
      "06": "Jun", "07": "Jul", "08": "Aug", "09": "Sep", "10": "Oct",
      "11": "Nov", "12": "Dec"
    };

    const details = get_pdfs.map((pdfdat) => {
      const pdf_id = pdfdat.id;
      const yms = buildYms13(new Date());
      let registerReader = [], uniqueReader = [], openingReader = [];
      let downloadReader = [], printReader = [], yearMonth = [];
      let allowDownload = 0, allowPrint = 0;
      let r_r = 0, u_r = 0, o_r = 0, t_d = 0, t_p = 0;

      let openingReaderIgnore = new Set([99999]);

      yms.forEach((dd, k) => {
        const [month, year] = dd.split("-");
        const y = parseInt(year, 10);
        const m = parseInt(month, 10);

        let nameOfMonth;
        let cutoffStart, cutoffEnd;

        if (k === 0) {
          nameOfMonth = `Before ${monthArray[month]}(${year})`;
          cutoffStart = null;
          cutoffEnd = new Date(Date.UTC(y, m - 1, 1));
        } else {
          nameOfMonth = `${monthArray[month]}(${year})`;
          cutoffStart = new Date(Date.UTC(y, m - 1, 1));
          cutoffEnd = new Date(Date.UTC(y, m, 1));
        }

        const openAll = staticPdfAll.filter(sp =>
          sp.pdf_id === pdf_id &&
          (cutoffStart
            ? sp.date >= cutoffStart && sp.date < cutoffEnd
            : sp.date < cutoffEnd)
        );

        const openReader = openAll.filter(sp => !openingReaderIgnore.has(sp.ip_address));
        const uniqueIPs = new Set(openReader.map(sp => sp.ip_address));
        uniqueIPs.forEach(ip => openingReaderIgnore.add(ip));

        // === REGISTRATIONS ===
        const registered = userPdfsAll.filter(up =>
          up.pdf_id === pdf_id &&
          (cutoffStart
            ? up.created >= cutoffStart && up.created < cutoffEnd
            : up.created < cutoffEnd)
        );
        const uniqueUsers = new Set(registered.map(up => up.user_id));

        // === DOWNLOADS ===
        if (pdfdat.allow_download === 1) {
          allowDownload = 1;
          const downloads = pdfActionsAll.filter(pa =>
            pa.pdf_id === pdf_id &&
            pa.action_status === 3 && // ✅ number not string
            (cutoffStart
              ? pa.created >= cutoffStart && pa.created < cutoffEnd
              : pa.created < cutoffEnd)
          );
          const dUsers = new Set(downloads.map(pa => pa.user_id));
          t_d += dUsers.size;
          downloadReader.push(t_d);
        }

        // === PRINTS ===
        if (pdfdat.allow_print === 1) {
          allowPrint = 1;
          const prints = pdfActionsAll.filter(pa =>
            pa.pdf_id === pdf_id &&
            pa.action_status === 2 && // ✅ number not string
            (cutoffStart
              ? pa.created >= cutoffStart && pa.created < cutoffEnd
              : pa.created < cutoffEnd)
          );
          const pUsers = new Set(prints.map(pa => pa.user_id));
          t_p += pUsers.size;
          printReader.push(t_p);
        }

        // === cumulative counters ===
        r_r += uniqueUsers.size;
        u_r += uniqueIPs.size;
        o_r += openAll.length;

        registerReader.push(r_r);
        uniqueReader.push(u_r);
        openingReader.push(o_r);
        yearMonth.push(nameOfMonth);
      });

      const status =
        pdfdat.first_popup === "1" && pdfdat.only_first_popup === "1"
          ? "offline"
          : "not offline";

      return {
        pdf_id: String(pdf_id),
        pdf_title: pdfdat.title,
        pdf_thumb: pdfdat.pdf_thumb,
        pdf_limit: String(pdfdat.limit),
        over_all_opening_readers: openingMap[pdf_id] || 0,
        over_all_unique_readers: uniqueMap[pdf_id] || 0,
        over_all_rtr: rtrMap[pdf_id] || 0,
        pdf_sub_title: pdfdat.pdf_sub_title,
        folder_name: pdfdat.folder_name,
        code: pdfdat.code,
        ibu: pdfdat.ibu,
        created: formatUTC(pdfdat.created, 'yyyy-MM-dd HH:mm:ss'),
        exp_datetime: formatUTC(pdfdat.exp_datetime, 'yyyy-MM-dd HH:mm:ss'),
        company: pdfdat.company,
        country: pdfdat.country,
        series: {
          total_r: registerReader,
          unique_r: uniqueReader,
          opening_r: openingReader,
          download_r: downloadReader,
          print_r: printReader
        },
        allow_print: allowPrint,
        allow_download: allowDownload,
        status,
        month: JSON.stringify(yearMonth)
      };
    });
    await upsertGraphData('readers_percentage', duid, details)
  }
  return "Save Data"
}

export async function processViewsPrecent() {
  for (const duid of userIds) {
    let get_pdf = ``;
    if (duid === 2147491477 || duid === 2147492932) {
      get_pdf = await prisma.$queryRaw`
        SELECT
          id,
          title,
          created,
          \`limit\`,
          CASE
            WHEN exp_datetime = '0000-00-00 00:00:00' THEN NULL
            ELSE DATE_FORMAT(exp_datetime, '%Y-%m-%d %H:%i:%s')
          END AS exp_datetime,
          company,
          country
        FROM pdfs
        WHERE uploaded_by = ${duid}
           OR pharma_id LIKE ${`%"${duid}"%`}
        ORDER BY \`limit\` DESC
      `;
    } else {
      get_pdf = await prisma.$queryRaw`
        SELECT
          id,
          title,
          created,
          \`limit\`,
          CASE
            WHEN exp_datetime = '0000-00-00 00:00:00' THEN NULL
            ELSE DATE_FORMAT(exp_datetime, '%Y-%m-%d %H:%i:%s')
          END AS exp_datetime,
          company,
          country
        FROM pdfs
        WHERE uploaded_by = ${duid}
           OR multiple_publisher LIKE ${`%${duid}%`}
        ORDER BY \`limit\` DESC
      `;
    }

    if (!get_pdf || get_pdf.length === 0) {
      return { pdfs_id: [99999], pdf_ids: {} };
    }
    const allpdfIds1 = get_pdf.map(p => p.id);
    const readers = await prisma.static_pdfs.groupBy({
      by: ["pdf_id"],
      where: {
        pdf_id: { in: allpdfIds1 },
        campaign_name: { not: "Reparkive" },
        viewer_type: "reader"
      },
      _count: { ip_address: true }
    });

    const pdfReaderCounts = readers.reduce((acc, r) => {
      acc[r.pdf_id] = r._count.ip_address;
      return acc;
    }, {});

    const pdfPercentages = get_pdf.map(pdf => {
      const count = pdfReaderCounts[pdf.id] || 0;
      const divisor = pdf.limit && pdf.limit !== 0 ? pdf.limit : 3000;
      const percent = Math.round((count * 100) / divisor);
      return { pdf_id: pdf.id, percent };
    });

    const Listtoignore = [99999];
    pdfPercentages.sort((a, b) => b.percent - a.percent);

    let pdfs_id = pdfPercentages.slice(0, 60).map(p => p.pdf_id);
    if (pdfs_id.length === 0) {
      pdfs_id = [99999];
    }
    // pdfs_id = [1396];
    const get_pdfs = await prisma.$queryRaw`
      SELECT
        id,
        title,
        created,
        \`limit\`,
        pdf_thumb,
        code,
        folder_name,
        ibu,
        pdf_sub_title,
        exp_datetime,
        company,
        country,
        allow_download,
        allow_print,
        first_popup,
        only_first_popup
      FROM pdfs
      WHERE id IN (${Prisma.join(pdfs_id)})
        AND \`limit\` > 0
      ORDER BY FIELD(id, ${Prisma.join(pdfs_id)})
    `;
    const pdfIds = get_pdfs.map(p => p.id);
    if (!pdfIds.length) return [];

    const allpdfIds = get_pdfs.map(p => p.id);

    const openingReaders = await prisma.static_pdfs.groupBy({
      by: ['pdf_id'],
      where: {
        pdf_id: { in: allpdfIds },
        viewer_type: 'reader',
        campaign_name: { not: 'Reparkive' }
      },
      _count: { pdf_id: true }
    });

    const uniqueReaders = await prisma.$queryRaw`
      SELECT pdf_id, COUNT(DISTINCT ip_address) AS unique_count
      FROM static_pdfs
      WHERE pdf_id IN (${Prisma.join(allpdfIds)})
        AND campaign_name <> 'Reparkive'
        AND viewer_type = 'reader'
      GROUP BY pdf_id
    `;

    const rtrReaders = await prisma.$queryRaw`
      SELECT pdf_id, COUNT(DISTINCT ip_address) AS rtr_count
      FROM pdf_time_tracks
      WHERE pdf_id IN (${Prisma.join(allpdfIds)})
        AND interval_sec > 0
      GROUP BY pdf_id
    `;

    const openingMap = Object.fromEntries(openingReaders.map(r => [r.pdf_id, r._count.pdf_id]));
    const uniqueMap = Object.fromEntries(uniqueReaders.map(r => [r.pdf_id, Number(r.unique_count)]));
    const rtrMap = Object.fromEntries(rtrReaders.map(r => [r.pdf_id, Number(r.rtr_count)]));

    const staticPdfAll = await prisma.static_pdfs.findMany({
      where: {
        pdf_id: { in: allpdfIds },
        viewer_type: 'reader',
        campaign_name: { not: 'Reparkive' }
      },
      select: { id: true, pdf_id: true, date: true, ip_address: true }
    });

    const userPdfsAll = await prisma.user_pdfs.findMany({
      where: {
        pdf_id: { in: allpdfIds },
        user_type: 'reader',
        status: 1,
        user_id: { notIn: Listtoignore }
      },
      select: { id: true, pdf_id: true, user_id: true, created: true }
    });

    const pdfActionsAll = await prisma.pdf_action_stats.findMany({
      where: {
        pdf_id: { in: allpdfIds },
        user_id: { not: 0 },
        action_status: { in: [2, 3] }
      },
      select: { id: true, pdf_id: true, user_id: true, created: true, action_status: true }
    });

    const monthArray = {
      "01": "Jan", "02": "Feb", "03": "Mar", "04": "Apr", "05": "May",
      "06": "Jun", "07": "Jul", "08": "Aug", "09": "Sep", "10": "Oct",
      "11": "Nov", "12": "Dec"
    };

    const details = get_pdfs.map((pdfdat) => {
      const pdf_id = pdfdat.id;
      const yms = buildYms13(new Date());
      let registerReader = [], uniqueReader = [], openingReader = [];
      let downloadReader = [], printReader = [], yearMonth = [];
      let allowDownload = 0, allowPrint = 0;
      let r_r = 0, u_r = 0, o_r = 0, t_d = 0, t_p = 0;

      let openingReaderIgnore = new Set([99999]);

      yms.forEach((dd, k) => {
        const [month, year] = dd.split("-");
        const y = parseInt(year, 10);
        const m = parseInt(month, 10);

        let nameOfMonth;
        let cutoffStart, cutoffEnd;

        if (k === 0) {
          nameOfMonth = `Before ${monthArray[month]}(${year})`;
          cutoffStart = new Date(Date.UTC(2012, 0, 1));;
          cutoffEnd = new Date(Date.UTC(y, m, 0));
        } else {
          nameOfMonth = `${monthArray[month]}(${year})`;
          cutoffStart = new Date(Date.UTC(y, m - 1, 1));
          cutoffEnd = new Date(Date.UTC(y, m, 0));
        }

        const openAll = staticPdfAll.filter(sp => {
          const spDate = dateToYMD(sp.date);

          return sp.pdf_id === pdf_id &&
            (cutoffStart
              ? spDate >= dateToYMD(cutoffStart) && spDate <= dateToYMD(cutoffEnd)
              : spDate <= dateToYMD(cutoffEnd));
        });

          // const logData = `cutoffStart => ${cutoffStart}, cutoffEnd => ${cutoffEnd}, openAll => ${openAll.length}, total => ${staticPdfAll.length}`;

          // fs.writeFileSync('log.txt', logData + '\n', { flag: 'a' });

        const openReader = openAll.filter(sp => !openingReaderIgnore.has(sp.ip_address));
        const uniqueIPs = new Set(openReader.map(sp => sp.ip_address));
        uniqueIPs.forEach(ip => openingReaderIgnore.add(ip));

        // === REGISTRATIONS ===
        const registered = userPdfsAll.filter(up =>
          up.pdf_id === pdf_id &&
          (cutoffStart
            ? up.created >= cutoffStart && up.created <= cutoffEnd
            : up.created <= cutoffEnd)
        );
        const uniqueUsers = new Set(registered.map(up => up.user_id));

        // === DOWNLOADS ===
        if (pdfdat.allow_download === 1) {
          allowDownload = 1;
          const downloads = pdfActionsAll.filter(pa =>
            pa.pdf_id === pdf_id &&
            pa.action_status === 3 &&
            (cutoffStart
              ? pa.created >= cutoffStart && pa.created <= cutoffEnd
              : pa.created <= cutoffEnd)
          );
          // const dUsers = new Set(downloads.map(pa => pa.user_id));
          t_d += downloads.length;
          downloadReader.push(t_d);
        }

        // === PRINTS ===
        if (pdfdat.allow_print === 1) {
          allowPrint = 1;
          const prints = pdfActionsAll.filter(pa =>
            pa.pdf_id === pdf_id &&
            pa.action_status === 2 &&
            (cutoffStart
              ? pa.created >= cutoffStart && pa.created <= cutoffEnd
              : pa.created <= cutoffEnd)
          );
          t_p += prints.length;
          printReader.push(t_p);
        }

        // === cumulative counters ===
        r_r += uniqueUsers.size;
        u_r += uniqueIPs.size;
        o_r += openAll.length;

        registerReader.push(r_r);
        uniqueReader.push(u_r);
        openingReader.push(o_r);
        yearMonth.push(nameOfMonth);
      });

      const status =
        pdfdat.first_popup === "1" && pdfdat.only_first_popup === "1"
          ? "offline"
          : "not offline";

      return {
        pdf_id: String(pdf_id),
        pdf_title: pdfdat.title,
        pdf_thumb: pdfdat.pdf_thumb,
        pdf_limit: String(pdfdat.limit),
        over_all_opening_readers: openingMap[pdf_id] || 0,
        over_all_unique_readers: uniqueMap[pdf_id] || 0,
        over_all_rtr: rtrMap[pdf_id] || 0,
        pdf_sub_title: pdfdat.pdf_sub_title,
        folder_name: pdfdat.folder_name,
        code: pdfdat.code,
        ibu: pdfdat.ibu,
        created: formatUTC(pdfdat.created, 'yyyy-MM-dd HH:mm:ss'),
        exp_datetime: formatUTC(pdfdat.exp_datetime, 'yyyy-MM-dd HH:mm:ss'),
        company: pdfdat.company,
        country: pdfdat.country,
        series: {
          total_r: registerReader,
          unique_r: uniqueReader,
          opening_r: openingReader,
          download_r: downloadReader,
          print_r: printReader
        },
        allow_print: allowPrint,
        allow_download: allowDownload,
        status,
        month: JSON.stringify(yearMonth)
      };
    });
    await upsertGraphData('views_percentage', duid, details)
  }
  return "Save Data";
}

function buildYms13(now = new Date()) {
  const yms = [];
  for (let x = 12; x >= 0; x--) {
    const d = new Date(now);
    d.setUTCMonth(d.getUTCMonth() - x);

    const month = String(d.getUTCMonth() + 1).padStart(2, "0");
    const year = d.getUTCFullYear();

    yms.push(`${month}-${year}`);
  }
  return yms;
}

async function upsertGraphData(graph_name, send_by, details) {
  const existing = await prisma.cis_graph_data.findFirst({
    where: { graph_name, send_by },
    orderBy: { id: 'asc' }
  });

  if (existing) {
    return prisma.cis_graph_data.update({
      where: { id: existing.id },
      data: { graph_data: JSON.stringify(details) }
    });
  } else {
    return prisma.cis_graph_data.create({
      data: {
        graph_name,
        send_by,
        graph_data: JSON.stringify(details)
      }
    });
  }
}
