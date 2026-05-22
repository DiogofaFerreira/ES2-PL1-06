const { v4: uuidv4 } = require('uuid');

/**
 * Regista uma ação no log de auditoria
 */
function logAction(userId, action, details = {}, auditLogArray) {
  if (!auditLogArray) return; 

  const entry = {
    id: uuidv4(),
    userId,
    action,
    details,
    timestamp: new Date().toISOString()
  };

  auditLogArray.push(entry);
  return entry;
}

/**
 * Pesquisa logs com filtros e ordenação
 */
function searchLogs(filters, auditLogArray) {
  const { userId, action, from, to } = filters;
  let result = [...auditLogArray];

  if (userId) result = result.filter(e => e.userId === userId);
  if (action) result = result.filter(e => e.action === action);

  if (from) {
    const fromDate = new Date(from);
    if (!isNaN(fromDate)) result = result.filter(e => new Date(e.timestamp) >= fromDate);
  }

  if (to) {
    const toDate = new Date(to);
    if (!isNaN(toDate)) result = result.filter(e => new Date(e.timestamp) <= toDate);
  }

  // Mais recente primeiro
  return result.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
}

module.exports = {
  logAction,
  searchLogs
};
