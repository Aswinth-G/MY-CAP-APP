const cds = require('@sap/cds');
const fs = require('fs');
const path = require('path');

module.exports = cds.service.impl(async function () {
  const { Books, Projects, Costs } = this.entities;

  const loadCSV = (file) => {
    try {
      const csv = fs.readFileSync(path.join(__dirname, '..', 'db', 'data', file), 'utf8').trim();
      const [h, ...rows] = csv.split(/\r?\n/);
      const headers = h.split(',');
      return rows.map(r => {
        const values = r.split(',');
        const obj = {};
        headers.forEach((k, i) => { obj[k] = values[i]; });
        if (obj.budget) obj.budget = parseFloat(obj.budget);
        if (obj.amount) obj.amount = parseFloat(obj.amount);
        return obj;
      });
    } catch (e) {
      return [];
    }
  };

  let projects = loadCSV('Projects.csv');
  let costs = loadCSV('Costs.csv');

  this.on('READ', Books, async (req) => {
    return [
      { ID: '00000000-0000-0000-0000-000000000001', title: 'The Pragmatic Programmer', author: 'Andy Hunt', price: 39.99 },
      { ID: '00000000-0000-0000-0000-000000000002', title: 'Clean Code', author: 'Robert C. Martin', price: 34.5 },
      { ID: '00000000-0000-0000-0000-000000000003', title: "You Don't Know JS", author: 'Kyle Simpson', price: 29.95 }
    ];
  });

  // Return projects with computed actual, overrunPct and status
  this.on('READ', Projects, async (req) => {
    return projects.map(p => {
      const actual = costs.filter(c => c.projectID === p.ID).reduce((s, c) => s + (parseFloat(c.amount) || 0), 0);
      const overrunPct = p.budget ? +(actual / p.budget * 100).toFixed(2) : 0;
      let status = 'G';
      if (overrunPct >= 100) status = 'R';
      else if (overrunPct >= 90) status = 'A';
      return Object.assign({}, p, { actual, overrunPct, status });
    });
  });

  this.on('READ', Costs, async (req) => {
    return costs;
  });

  this.on('CREATE', Costs, async (req) => {
    const data = req.data || {};
    const id = 'c' + Date.now();
    const occurredAt = (new Date()).toISOString().split('T')[0];
    const rec = Object.assign({ ID: id, occurredAt }, data, { amount: parseFloat(data.amount) || 0 });
    // store in-memory
    costs.push(rec);
    // persist to CSV so entries survive restarts
    try {
      const esc = (s) => (('' + (s || '')).replace(/"/g, '""'));
      const line = `${rec.ID},${rec.projectID},"${esc(rec.description)}",${rec.amount},${rec.incurredBy},${rec.occurredAt}\n`;
      fs.appendFileSync(path.join(__dirname, '..', 'db', 'data', 'Costs.csv'), line, 'utf8');
    } catch (e) {
      // ignore persistence errors but keep in-memory behavior
      console.error('Failed to append cost to CSV', e.message);
    }
    return rec;
  });
});