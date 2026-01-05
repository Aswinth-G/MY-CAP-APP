const cds = require('@sap/cds');
const fs = require('fs');
const path = require('path');

module.exports = cds.service.impl(async function () {
  const { Books, Customers, Accounts, Transactions, Loans } = this.entities;

  const loadCSV = (file) => {
    try {
      const csv = fs.readFileSync(path.join(__dirname, '..', 'db', 'data', file), 'utf8').trim();
      const [h, ...rows] = csv.split(/\r?\n/);
      const headers = h.split(',');
      return rows.map(r => {
        const values = r.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/); // split on commas not inside quotes
        const obj = {};
        headers.forEach((k, i) => { obj[k] = (values[i] || '').replace(/^"|"$/g, ''); });
        if (obj.amount) obj.amount = parseFloat(obj.amount);
        return obj;
      });
    } catch (e) {
      return [];
    }
  };

  let customers = loadCSV('Customers.csv');
  let accounts = loadCSV('Accounts.csv');
  let transactions = loadCSV('Transactions.csv');
  let loans = loadCSV('Loans.csv');

  this.on('READ', Customers, async (req) => customers);
  this.on('READ', Accounts, async (req) => {
    const result = accounts.map(a => {
      const txns = transactions.filter(t => t.accountID === a.ID);
      // ensure amounts are numbers
      txns.forEach(t => { t.amount = parseFloat(t.amount) || 0; });
      const balance = txns.reduce((s, t) => s + (t.type === 'DEPOSIT' ? t.amount : -t.amount), 0);
      return Object.assign({}, a, { balance });
    });
    console.log('[CatalogService] Accounts balances:', result.map(r => ({ ID: r.ID, balance: r.balance })));
    return result;
  });
  this.on('READ', Transactions, async (req) => transactions);
  this.on('READ', Loans, async (req) => loans);

  // Create transaction (deposit/withdraw) and append to CSV
  this.on('CREATE', Transactions, async (req) => {
    const data = req.data || {};
    const id = 'txn-' + Date.now();
    const occurredAt = (new Date()).toISOString().split('T')[0];
    const rec = Object.assign({ ID: id, occurredAt }, data, { amount: parseFloat(data.amount) || 0 });
    transactions.push(rec);
    try {
      const esc = (s) => (('' + (s || '')).replace(/"/g, '""'));
      const line = `${rec.ID},${rec.accountID},${rec.type},${rec.amount},"${esc(rec.by)}",${rec.occurredAt}\n`;
      fs.appendFileSync(path.join(__dirname, '..', 'db', 'data', 'Transactions.csv'), line, 'utf8');
    } catch (e) {
      console.error('Failed to append transaction to CSV', e.message);
    }
    return rec;
  });

  // Create loan request; auto-approve if bank has enough available funds
  this.on('CREATE', Loans, async (req) => {
    const data = req.data || {};
    const id = 'loan-' + Date.now();
    const requestedAt = (new Date()).toISOString().split('T')[0];
    const rec = Object.assign({ ID: id, requestedAt, status: 'PENDING' }, data, { amount: parseFloat(data.amount) || 0 });

    // compute bank available funds: sum deposits - withdrawals - approved loans
    const total = transactions.reduce((s, t) => s + (t.type === 'DEPOSIT' ? (parseFloat(t.amount)||0) : -(parseFloat(t.amount)||0)), 0);
    const outstandingLoans = loans.filter(l => l.status === 'APPROVED').reduce((s,l) => s + (parseFloat(l.amount)||0), 0);
    const available = total - outstandingLoans;

    if (rec.amount <= available) {
      rec.status = 'APPROVED';
    } else {
      rec.status = 'PENDING';
    }

    loans.push(rec);
    try {
      const esc = (s) => (('' + (s || '')).replace(/"/g, '""'));
      const line = `${rec.ID},${rec.customerID},${rec.amount},${rec.status},${rec.requestedAt}\n`;
      fs.appendFileSync(path.join(__dirname, '..', 'db', 'data', 'Loans.csv'), line, 'utf8');
    } catch (e) {
      console.error('Failed to append loan to CSV', e.message);
    }
    return rec;
  });

});