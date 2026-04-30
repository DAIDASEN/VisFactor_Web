document.addEventListener('DOMContentLoaded', function() {
  var burger = document.querySelector('.navbar-burger');
  var menu = document.getElementById('site-nav');

  if (burger && menu) {
    burger.addEventListener('click', function() {
      burger.classList.toggle('is-active');
      menu.classList.toggle('is-active');
    });
  }

  document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
    anchor.addEventListener('click', function(event) {
      var target = document.querySelector(this.getAttribute('href'));
      if (!target) {
        return;
      }

      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });

      if (burger && menu) {
        burger.classList.remove('is-active');
        menu.classList.remove('is-active');
      }
    });
  });

  setupResultsTable();
  setupComparisonTable();
});

var HUMAN_RESULTS = {
  Model: 'Human (Undergraduate Avg.)',
  CF1: 0.617,
  CF2: 0.567,
  CF3: 0.983,
  CS1: 0.55,
  CS2: 0.767,
  CS3: 0.75,
  I3: 0.717,
  MA1: 1.0,
  MV1: 0.933,
  MV2: 0.933,
  MV3: 0.983,
  P3: 0.917,
  RL2: 0.517,
  S1: 0.833,
  S2: 0.983,
  SS2: 0.55,
  SS3: 0.967,
  VZ1: 0.583,
  VZ2: 0.633,
  VZ3: 0.95,
  'Total Score': 0.788,
  __group: 'human'
};

function setupResultsTable() {
  if (window.VISFACTOR_RESULTS) {
    renderResultsTable(window.VISFACTOR_RESULTS);
  }
}

function renderResultsTable(data) {
  var mainColumns = ['Rank', 'Model', 'Total Score'].concat(data.subtests || []);
  var mainHeadRow = document.getElementById('main-results-head-row');
  var mainBody = document.getElementById('main-results-body');
  var rows = (data.results || []).slice();
  renderMainResultsTable(rows, mainColumns, mainHeadRow, mainBody);
}

function renderMainResultsTable(rows, columns, headRow, body) {
  if (!headRow || !body) {
    return;
  }

  var extendedRows = rows.map(function(row) {
    var copy = Object.assign({}, row);
    copy.__group = classifyModel(row.Model);
    return copy;
  });
  extendedRows.push(Object.assign({}, HUMAN_RESULTS));

  var numericColumns = columns.filter(function(column) {
    return column !== 'Rank' && column !== 'Model';
  });
  var topMap = computeTopTwoMap(extendedRows, numericColumns);

  headRow.innerHTML = '';
  columns.forEach(function(column) {
    var th = document.createElement('th');
    th.textContent = column;
    headRow.appendChild(th);
  });

  body.innerHTML = '';

  var groups = [
    { key: 'human', label: 'Human' },
    { key: 'proprietary', label: 'Proprietary' },
    { key: 'open_source', label: 'Open-Source' }
  ];

  groups.forEach(function(group) {
    var groupRows = extendedRows
      .filter(function(row) { return row.__group === group.key; })
      .sort(function(a, b) { return Number(b['Total Score'] || 0) - Number(a['Total Score'] || 0); });

    if (!groupRows.length) {
      return;
    }

    var groupTr = document.createElement('tr');
    groupTr.classList.add('group-row');
    var groupTd = document.createElement('td');
    groupTd.colSpan = columns.length;
    groupTd.textContent = group.label;
    groupTr.appendChild(groupTd);
    body.appendChild(groupTr);

    groupRows.forEach(function(row, index) {
      var tr = document.createElement('tr');
      columns.forEach(function(column) {
        var td = document.createElement('td');
        if (column === 'Rank') {
          td.textContent = String(index + 1);
          td.classList.add('rank-cell');
        } else if (column === 'Model') {
          td.textContent = row.Model;
        } else {
          var rawValue = Number(row[column]);
          td.textContent = formatPct(rawValue);
          if (column === 'Total Score') {
            td.classList.add('score-cell');
          }
          applyRankHighlight(td, rawValue, topMap[column]);
        }
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
  });
}

function formatPct(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '-';
  }
  return (Number(value) * 100).toFixed(2) + '%';
}

function classifyModel(name) {
  var lower = name.toLowerCase();
  if (lower.indexOf('human') !== -1) {
    return 'human';
  }

  var proprietaryPatterns = [
    'gpt', 'gemini', 'claude', 'o1', 'o3', 'o4', 'kimi', 'glm',
    'moonshot', 'seed', 'flash-preview', 'plus', 'max', 'turbo'
  ];
  var openPatterns = ['llama', 'qwen-2', 'qwen-2.5', 'qwen3-vl-235b', 'qwen-3-vl-235b'];

  if (openPatterns.some(function(pattern) { return lower.indexOf(pattern) !== -1; })) {
    return 'open_source';
  }
  if (proprietaryPatterns.some(function(pattern) { return lower.indexOf(pattern) !== -1; })) {
    return 'proprietary';
  }
  return 'open_source';
}

function computeTopTwoMap(rows, columns) {
  var result = {};
  columns.forEach(function(column) {
    var values = rows
      .map(function(row) { return Number(row[column]); })
      .filter(function(value) { return !Number.isNaN(value); });
    var unique = Array.from(new Set(values)).sort(function(a, b) { return b - a; });
    result[column] = {
      best: unique.length ? unique[0] : null,
      second: unique.length > 1 ? unique[1] : null
    };
  });
  return result;
}

function applyRankHighlight(cell, value, topInfo) {
  if (!topInfo || Number.isNaN(value)) {
    return;
  }
  if (topInfo.best !== null && value === topInfo.best) {
    cell.classList.add('best-cell');
    return;
  }
  if (topInfo.second !== null && value === topInfo.second) {
    cell.classList.add('second-cell');
  }
}

function setupComparisonTable() {
  var table = document.getElementById('comparison-table');
  var body = document.getElementById('comparison-body');

  if (!table || !body) {
    return;
  }

  var rows = Array.from(body.querySelectorAll('tr'));
  var headers = Array.from(table.querySelectorAll('thead th'));
  var currentSortIndex = 0;
  var currentSortDirection = 'asc';

  function parseValue(text, type) {
    if (type !== 'number') {
      return text.trim().toLowerCase();
    }

    var cleaned = text.replace(/,/g, '').replace(/k$/i, '000').trim().toLowerCase();
    if (cleaned === 'n/a') {
      return Number.NEGATIVE_INFINITY;
    }
    return Number(cleaned);
  }

  function render() {
    var activeHeader = headers[currentSortIndex];
    var sortType = activeHeader ? activeHeader.dataset.sort : 'string';

    headers.forEach(function(header, index) {
      header.classList.remove('sorted-asc', 'sorted-desc');
      if (index === currentSortIndex) {
        header.classList.add(currentSortDirection === 'asc' ? 'sorted-asc' : 'sorted-desc');
      }
    });

    var visibleRows = rows.slice();
    visibleRows.sort(function(a, b) {
      var av = parseValue(a.children[currentSortIndex].textContent, sortType);
      var bv = parseValue(b.children[currentSortIndex].textContent, sortType);

      if (sortType === 'number') {
        return currentSortDirection === 'asc' ? av - bv : bv - av;
      }

      return currentSortDirection === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });

    body.innerHTML = '';
    visibleRows.forEach(function(row) {
      body.appendChild(row);
    });
  }

  headers.forEach(function(header, index) {
    if (!header.classList.contains('sortable')) {
      return;
    }

    header.addEventListener('click', function() {
      if (currentSortIndex === index) {
        currentSortDirection = currentSortDirection === 'asc' ? 'desc' : 'asc';
      } else {
        currentSortIndex = index;
        currentSortDirection = header.dataset.sort === 'number' ? 'desc' : 'asc';
      }
      render();
    });
  });

  render();
}
