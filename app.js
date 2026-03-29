let records = JSON.parse(localStorage.getItem('hostelDebt') || '[]');

function getAmPmTime() {
  const now = new Date();
  let h = now.getHours();
  const m = String(now.getMinutes()).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return h + ':' + m + ' ' + ampm;
}

function convertTo12hr(time24) {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  let h = parseInt(hStr, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return h + ':' + mStr + ' ' + ampm;
}

(function init() {
  const now = new Date();
  document.getElementById('date').value = now.toISOString().split('T')[0];
  document.getElementById('time').value = now.toTimeString().slice(0, 5);
  document.getElementById('submitBtn').addEventListener('click', addRecord);
  renderTable();
})();

function addRecord() {
  const student = document.getElementById('studentName').value.trim();
  const lender  = document.getElementById('lenderName').value.trim();
  const amount  = parseFloat(document.getElementById('amount').value);
  const date    = document.getElementById('date').value;
  const timeRaw = document.getElementById('time').value;
  const time    = convertTo12hr(timeRaw);
  const reason  = document.getElementById('reason').value.trim();

  if (!student) { alert('Plz enter your name.'); return; }
  if (!lender)  { alert('Plz enter next name.'); return; }
  if (!amount || amount <= 0) { alert('Plz enter a valid amount.'); return; }
  if (!date)    { alert('Plz select a date.'); return; }
  if (!reason)  { alert('Plz enter a reason .'); return; }

  records.unshift({ id: Date.now(), student, lender, amount, date, time, reason });
  save();
  renderTable();
  resetForm();
  showToast();
}

function save() {
  localStorage.setItem('hostelDebt', JSON.stringify(records));
}

function deleteRecord(id) {
  if (!confirm('Delete this record?')) return;
  records = records.filter(r => r.id !== id);
  save();
  renderTable();
}

function renderTable() {
  const area  = document.getElementById('tableArea');
  const badge = document.getElementById('countBadge');
  const bar   = document.getElementById('totalBar');
  const dlBtn = document.getElementById('downloadAllBtn');

  badge.textContent = records.length + ' Records';

  if (records.length === 0) {
    area.innerHTML = '<div class="empty-state">No records added yet.</div>';
    bar.style.display = 'none';
    dlBtn.style.display = 'none';
    return;
  }

  const total = records.reduce((s, r) => s + r.amount, 0);
  document.getElementById('totalAmount').textContent = 'Rs. ' + total.toLocaleString('en-PK');
  bar.style.display = 'flex';
  dlBtn.style.display = 'inline-block';

  let rows = '';
  records.forEach((r, i) => {
    const serial = records.length - i; // oldest record = 1
    rows += `<tr>
      <td class="td-muted">${serial}</td>
      <td class="td-bold">${esc(r.student)}</td>
      <td>${esc(r.lender)}</td>
      <td class="td-amount">Rs. ${r.amount.toLocaleString('en-PK')}</td>
      <td class="td-reason" title="${esc(r.reason)}">${esc(r.reason)}</td>
      <td class="td-muted" style="white-space:nowrap;">${r.date} &nbsp; ${r.time}</td>
      <td><button class="btn-del" onclick="deleteRecord(${r.id})">Delete</button></td>
    </tr>`;
  });

  area.innerHTML = `<div class="table-wrap"><table>
    <thead><tr>
      <th>#</th><th>name</th><th>nextname</th>
      <th>Amount</th><th>Reason</th><th>Date / Time</th><th></th>
    </tr></thead>
    <tbody>${rows}</tbody>
  </table></div>`;
}

function resetForm() {
  // studentName and lenderName intentionally kept
  document.getElementById('amount').value = '';
  document.getElementById('reason').value = '';
  const now = new Date();
  document.getElementById('date').value = now.toISOString().split('T')[0];
  document.getElementById('time').value = now.toTimeString().slice(0, 5);
}

function showToast() {
  const t = document.getElementById('toast');
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2400);
}

function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ===== Download ALL records as one PDF =====
function downloadAllPDF() {
  if (records.length === 0) return;

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W      = doc.internal.pageSize.getWidth();
  const H      = doc.internal.pageSize.getHeight();
  const margin = 14;
  const today  = new Date().toLocaleDateString('en-PK');
  const total  = records.reduce((s, r) => s + r.amount, 0);

  // Column definitions — reason gets remaining space
  // #, Borrower, Lender, Amount, Date/Time, Reason
  const cols = [
    { x: margin,      w: 10  },  // #
    { x: margin + 10, w: 38  },  // Borrower
    { x: margin + 48, w: 38  },  // Lender
    { x: margin + 86, w: 28  },  // Amount
    { x: margin + 114,w: 28  },  // Date/Time
    { x: margin + 142,w: W - margin - 142 - margin }  // Reason — full remaining width
  ];
  const headers = ['No.', 'Name', 'Boy\'s Name', 'Amount', 'Date / Time', 'Reason'];

  // ---- Page header function (called on each new page) ----
  function pageHeader(isFirst) {
    doc.setFillColor(26, 58, 92);
    doc.rect(0, 0, W, isFirst ? 28 : 18, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(isFirst ? 16 : 11);
    doc.text('Student DEBT RECEIPT', W / 2, isFirst ? 12 : 11, { align: 'center' });
    if (isFirst) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text('List of all Records   Print Date: ' + today, W / 2, 21, { align: 'center' });
    }
  }

  pageHeader(true);

  // ---- Summary box ----
  doc.setFillColor(255, 245, 245);
  doc.setDrawColor(200, 180, 180);
  doc.setLineWidth(0.4);
  doc.roundedRect(margin, 33, W - margin * 2, 12, 2, 2, 'FD');
  doc.setTextColor(80, 80, 80);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('Total Records: ' + records.length, margin + 4, 41);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(139, 0, 0);
  doc.setFontSize(9);
  doc.text('Total Debt: Rs. ' + total.toLocaleString('en-PK'), W - margin - 4, 41, { align: 'right' });

  let y = 52;

  // ---- Draw table header row ----
  function drawTableHeader() {
    doc.setFillColor(235, 235, 235);
    doc.rect(margin, y, W - margin * 2, 8, 'F');
    doc.setDrawColor(170, 170, 170);
    doc.setLineWidth(0.3);
    doc.rect(margin, y, W - margin * 2, 8, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(60, 60, 60);
    headers.forEach((h, i) => doc.text(h, cols[i].x + 2, y + 5.5));
    y += 10;
  }

  drawTableHeader();

  // ---- Rows ---- (oldest first → serial 1,2,3,4...)
  const orderedRecords = [...records].reverse();
  orderedRecords.forEach((r, idx) => {
    // Calculate row height based on wrapped reason text
    doc.setFontSize(7.5);
    const reasonLines = doc.splitTextToSize(String(r.reason), cols[5].w - 4);
    const rowH = Math.max(9, reasonLines.length * 4.5 + 3);

    // New page check
    if (y + rowH > H - 20) {
      // Footer on current page
      drawPageFooter();
      doc.addPage();
      pageHeader(false);
      y = 24;
      drawTableHeader();
    }

    // Row background
    const bg = idx % 2 === 0 ? [255, 255, 255] : [249, 249, 249];
    doc.setFillColor(...bg);
    doc.rect(margin, y, W - margin * 2, rowH, 'F');
    doc.setDrawColor(215, 215, 215);
    doc.setLineWidth(0.2);
    doc.line(margin, y + rowH, W - margin, y + rowH);

    const midY = y + rowH / 2 + 1.5;

    // #
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(130, 130, 130);
    doc.text(String(idx + 1), cols[0].x + 2, midY);

    // Borrower
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(26, 26, 26);
    doc.text(doc.splitTextToSize(r.student, cols[1].w - 4), cols[1].x + 2, midY);

    // Lender
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(50, 50, 50);
    doc.text(doc.splitTextToSize(r.lender, cols[2].w - 4), cols[2].x + 2, midY);

    // Amount
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(139, 0, 0);
    doc.text('Rs. ' + r.amount.toLocaleString('en-PK'), cols[3].x + 2, midY);

    // Date / Time
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 100, 100);
    doc.text(r.date, cols[4].x + 2, y + rowH / 2 - 0.5);
    doc.text(r.time, cols[4].x + 2, y + rowH / 2 + 4);

    // Reason — fully wrapped, no truncation
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(26, 26, 26);
    const reasonTopY = y + (rowH - reasonLines.length * 4.5) / 2 + 3;
    doc.text(reasonLines, cols[5].x + 2, reasonTopY);

    y += rowH;
  });

  drawPageFooter();
  doc.save('Receipt list FM -' + today.replace(/\//g, '-') + '.pdf');

  function drawPageFooter() {
    doc.setDrawColor(26, 58, 92);
    doc.setLineWidth(0.4);
    doc.line(margin, H - 12, W - margin, H - 12);
    doc.setTextColor(140, 140, 140);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.text('Copyright © M.Faheem Register — ' + today, W / 2, H - 7, { align: 'center' });
  }
}
