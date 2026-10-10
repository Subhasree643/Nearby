/**
 * Automated Operational Reports & Excel Export Service
 * Powered by ExcelJS and MongoDB Aggregation Pipelines
 */

import ExcelJS from 'exceljs';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';

/**
 * Build MongoDB filter based on query parameters and user role
 */
const buildReportFilter = (query, user) => {
  const filter = {};

  // Date range filter
  if (query.from || query.to) {
    filter.createdAt = {};
    if (query.from) filter.createdAt.$gte = new Date(query.from);
    if (query.to) filter.createdAt.$lte = new Date(query.to);
  }

  // Role scoping: Shop owners can only see their shop; Agents only their assigned trips
  if (user.role === 'shop') {
    filter.shopId = user.id;
  } else if (user.role === 'agent') {
    filter.agentId = user.id;
  } else if (user.role === 'admin') {
    if (query.shopId) filter.shopId = query.shopId;
    if (query.agentId) filter.agentId = query.agentId;
  }

  if (query.status) {
    filter.status = query.status;
  }

  if (query.zoneId) {
    filter.zoneId = query.zoneId;
  }

  return filter;
};

/**
 * 1. Fetch Orders Report Dataset
 */
export const getOrdersReportData = async (query, user) => {
  const filter = buildReportFilter(query, user);

  return Order.find(filter)
    .sort({ createdAt: -1 })
    .limit(query.limit ? Number(query.limit) : 500)
    .lean();
};

/**
 * 2. Fetch Shop Sales Aggregation
 */
export const getShopSalesData = async (query, user) => {
  const matchFilter = buildReportFilter(query, user);
  matchFilter.status = { $ne: 'CANCELLED' };

  return Order.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: '$shopId',
        shopName: { $first: '$shopName' },
        totalOrders: { $sum: 1 },
        totalGrossValue: { $sum: '$totalFare' },
        codOrders: {
          $sum: { $cond: [{ $eq: ['$paymentMethod', 'COD'] }, 1, 0] }
        },
        onlineOrders: {
          $sum: { $cond: [{ $eq: ['$paymentMethod', 'ONLINE'] }, 1, 0] }
        }
      }
    },
    { $sort: { totalGrossValue: -1 } }
  ]);
};

/**
 * 3. Fetch Agent Deliveries Aggregation
 */
export const getAgentDeliveriesData = async (query, user) => {
  const matchFilter = buildReportFilter(query, user);
  matchFilter.status = 'DELIVERED';

  return Order.aggregate([
    { $match: matchFilter },
    {
      $group: {
        _id: '$agentId',
        agentName: { $first: '$agentName' },
        tripsCompleted: { $sum: 1 },
        totalFareCollected: { $sum: '$totalFare' },
        estimatedEarnings: {
          $sum: {
            $add: [{ $multiply: ['$totalFare', 0.75] }, { $ifNull: ['$priorityFee', 0] }]
          }
        },
        codCashHandled: {
          $sum: { $cond: [{ $eq: ['$paymentMethod', 'COD'] }, '$totalFare', 0] }
        }
      }
    },
    { $sort: { tripsCompleted: -1 } }
  ]);
};

/**
 * 4. Generate Styled Excel Workbook (.xlsx)
 */
export const generateExcelWorkbook = async (reportType, records, metadata = {}) => {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Nearby Hyperlocal Logistics';
  workbook.created = new Date();

  const worksheet = workbook.addWorksheet(metadata.sheetName || 'Operational Report');

  // Brand Header
  worksheet.mergeCells('A1:F1');
  const titleCell = worksheet.getCell('A1');
  titleCell.value = `NEARBY HYPERLOCAL LOGISTICS - ${reportType.toUpperCase()} REPORT`;
  titleCell.font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF0891B2' } // Cyan 600
  };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  worksheet.getRow(1).height = 30;

  // Metadata Row
  worksheet.mergeCells('A2:F2');
  const metaCell = worksheet.getCell('A2');
  metaCell.value = `Generated At: ${new Date().toLocaleString()} | Filter: ${metadata.filterDesc || 'All Records'}`;
  metaCell.font = { name: 'Arial', size: 9, italic: true, color: { argb: 'FF64748B' } };
  metaCell.alignment = { vertical: 'middle', horizontal: 'center' };
  worksheet.getRow(2).height = 18;

  worksheet.addRow([]); // Blank spacer

  if (reportType === 'orders') {
    worksheet.columns = [
      { header: 'Order ID', key: 'id', width: 18 },
      { header: 'Date', key: 'createdAt', width: 22 },
      { header: 'Customer', key: 'customerName', width: 20 },
      { header: 'Shop / Partner', key: 'shopName', width: 24 },
      { header: 'Assigned Driver', key: 'agentName', width: 20 },
      { header: 'Status', key: 'status', width: 16 },
      { header: 'Payment Method', key: 'paymentMethod', width: 16 },
      { header: 'Fare (INR)', key: 'totalFare', width: 14 }
    ];

    // Style Header Row (Row 4)
    const headerRow = worksheet.getRow(4);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F172A' }
    };
    headerRow.height = 22;

    records.forEach((r) => {
      worksheet.addRow({
        id: r.id,
        createdAt: new Date(r.createdAt).toLocaleString(),
        customerName: r.customerName || 'Customer',
        shopName: r.shopName || r.pickupAddress?.contactName || 'Direct Pickup',
        agentName: r.agentName || 'Unassigned',
        status: r.status,
        paymentMethod: r.paymentMethod || 'ONLINE',
        totalFare: r.totalFare || 0
      });
    });
  } else if (reportType === 'shop-sales') {
    worksheet.columns = [
      { header: 'Shop ID', key: '_id', width: 20 },
      { header: 'Store Name', key: 'shopName', width: 28 },
      { header: 'Total Orders', key: 'totalOrders', width: 15 },
      { header: 'Gross Value (INR)', key: 'totalGrossValue', width: 18 },
      { header: 'COD Orders', key: 'codOrders', width: 14 },
      { header: 'Online Orders', key: 'onlineOrders', width: 14 }
    ];

    const headerRow = worksheet.getRow(4);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0D9488' } // Teal 600
    };

    records.forEach((s) => {
      worksheet.addRow({
        _id: s._id || 'N/A',
        shopName: s.shopName || 'Partner Store',
        totalOrders: s.totalOrders,
        totalGrossValue: s.totalGrossValue,
        codOrders: s.codOrders,
        onlineOrders: s.onlineOrders
      });
    });
  } else if (reportType === 'agent-deliveries') {
    worksheet.columns = [
      { header: 'Rider ID', key: '_id', width: 20 },
      { header: 'Rider Name', key: 'agentName', width: 24 },
      { header: 'Completed Drops', key: 'tripsCompleted', width: 18 },
      { header: 'Total Fare Handled', key: 'totalFareCollected', width: 20 },
      { header: 'Estimated Payout', key: 'estimatedEarnings', width: 18 },
      { header: 'COD Cash Collected', key: 'codCashHandled', width: 20 }
    ];

    const headerRow = worksheet.getRow(4);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF059669' } // Emerald 600
    };

    records.forEach((a) => {
      worksheet.addRow({
        _id: a._id || 'N/A',
        agentName: a.agentName || 'Fleet Partner',
        tripsCompleted: a.tripsCompleted,
        totalFareCollected: a.totalFareCollected,
        estimatedEarnings: Math.round(a.estimatedEarnings),
        codCashHandled: a.codCashHandled
      });
    });
  }

  return workbook;
};

export default {
  getOrdersReportData,
  getShopSalesData,
  getAgentDeliveriesData,
  generateExcelWorkbook
};
