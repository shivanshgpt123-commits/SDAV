/**
 * Continuous Probability Distributions: Industry Applications
 * Modules 1 (Normal), 2 (Exponential), and 3 (Central Limit Theorem)
 * are fully implemented with interactive calculations and Canvas plots.
 */

(function () {
  const navButtons = document.querySelectorAll('.nav-btn');
  const navigateButtons = document.querySelectorAll('[data-navigate]');
  const pages = document.querySelectorAll('.page');
  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');

  function showPage(pageId) {
    pages.forEach((page) => {
      page.classList.toggle('active', page.id === `page-${pageId}`);
    });

    navButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.page === pageId);
    });

    if (mainNav.classList.contains('open')) {
      mainNav.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  navButtons.forEach((btn) => {
    btn.addEventListener('click', () => showPage(btn.dataset.page));
  });

  navigateButtons.forEach((btn) => {
    btn.addEventListener('click', () => showPage(btn.dataset.navigate));
  });

  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // Deep-link support via ?page= or #hash (e.g., #normal, #exponential, #clt)
  const urlParams = new URLSearchParams(window.location.search);
  const initialPage = urlParams.get('page') || (window.location.hash ? window.location.hash.slice(1) : '');
  if (['home', 'normal', 'exponential', 'clt'].includes(initialPage)) {
    showPage(initialPage);
  }

  // =========================================================================
  // Math Helpers: Normal PDF & CDF
  // =========================================================================

  /** Error function erf(x) approximation (Abramowitz & Stegun 7.1.26) */
  function erf(x) {
    const sign = x < 0 ? -1 : 1;
    const absX = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * absX);
    const poly =
      t *
      (0.254829592 +
        t *
          (-0.284496736 +
            t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
    return sign * (1 - poly * Math.exp(-absX * absX));
  }

  function normalPdf(x, mu, sigma) {
    const z = (x - mu) / sigma;
    return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
  }

  function normalCdf(x, mu, sigma) {
    const z = (x - mu) / (sigma * Math.SQRT2);
    return 0.5 * (1 + erf(z));
  }

  // =========================================================================
  // Module 1: Normal Distribution — Manufacturing Quality Control
  // =========================================================================
  const normalInputs = {
    mu: document.getElementById('normal-mean'),
    sigma: document.getElementById('normal-sd'),
    lsl: document.getElementById('normal-lsl'),
    usl: document.getElementById('normal-usl'),
    x: document.getElementById('normal-x'),
  };

  const normalOutputs = {
    error: document.getElementById('normal-error'),
    xLabel: document.getElementById('normal-x-label'),
    pdf: document.getElementById('normal-res-pdf'),
    pass: document.getElementById('normal-res-pass'),
    below: document.getElementById('normal-res-below'),
    above: document.getElementById('normal-res-above'),
    defect: document.getElementById('normal-res-defect'),
    z: document.getElementById('normal-res-z'),
    interpretation: document.getElementById('normal-interpretation'),
    canvas: document.getElementById('normal-canvas'),
  };

  function formatPct(prob) {
    return `${(prob * 100).toFixed(2)}%`;
  }

  function clearNormalOutputs(message) {
    normalOutputs.error.textContent = message;
    normalOutputs.error.hidden = false;

    normalOutputs.pdf.textContent = '--';
    normalOutputs.pass.textContent = '--';
    normalOutputs.below.textContent = '--';
    normalOutputs.above.textContent = '--';
    normalOutputs.defect.textContent = '--';
    normalOutputs.z.textContent = '--';

    normalOutputs.interpretation.className = 'interpretation-box status-bad';
    normalOutputs.interpretation.innerHTML = `<p><strong>Invalid Input:</strong> ${message}</p>`;

    drawPlaceholderCanvas('normal-canvas', 'Fix input parameters to view distribution');
  }

  function drawNormalChart(mu, sigma, lsl, usl, xSel) {
    const canvas = normalOutputs.canvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    const pad = { top: 24, right: 24, bottom: 42, left: 52 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    ctx.clearRect(0, 0, w, h);

    // Determine visible x-axis bounds
    const minX = Math.min(mu - 4 * sigma, lsl - sigma, xSel - 0.5 * sigma);
    const maxX = Math.max(mu + 4 * sigma, usl + sigma, xSel + 0.5 * sigma);
    const maxY = normalPdf(mu, mu, sigma) * 1.12;

    const toPxX = (xVal) => pad.left + ((xVal - minX) / (maxX - minX)) * plotW;
    const toPxY = (yVal) => pad.top + plotH - (yVal / maxY) * plotH;
    const baseY = toPxY(0);

    // Helper to shade an interval [a, b] under the Normal curve
    function shadeRegion(a, b, fillStyle) {
      const startX = Math.max(a, minX);
      const endX = Math.min(b, maxX);
      if (endX <= startX) return;

      const steps = 120;
      ctx.beginPath();
      ctx.moveTo(toPxX(startX), baseY);
      for (let i = 0; i <= steps; i++) {
        const xv = startX + (i / steps) * (endX - startX);
        ctx.lineTo(toPxX(xv), toPxY(normalPdf(xv, mu, sigma)));
      }
      ctx.lineTo(toPxX(endX), baseY);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }

    // 1. Shaded regions: below LSL, acceptable [LSL, USL], above USL
    shadeRegion(minX, lsl, 'rgba(239, 68, 68, 0.35)');
    shadeRegion(lsl, usl, 'rgba(16, 185, 129, 0.32)');
    shadeRegion(usl, maxX, 'rgba(245, 158, 11, 0.38)');

    // 2. Axes
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, baseY);
    ctx.lineTo(w - pad.right, baseY);
    ctx.stroke();

    // X-axis ticks (5 evenly spaced ticks)
    ctx.fillStyle = '#475569';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const tickXVal = minX + (i / 4) * (maxX - minX);
      const px = toPxX(tickXVal);
      ctx.beginPath();
      ctx.moveTo(px, baseY);
      ctx.lineTo(px, baseY + 5);
      ctx.strokeStyle = '#94a3b8';
      ctx.stroke();
      ctx.fillText(`${tickXVal.toFixed(2)}`, px, baseY + 18);
    }

    // Axis titles
    ctx.fillStyle = '#334155';
    ctx.font = '11px sans-serif';
    ctx.fillText('Shaft Diameter (mm)', pad.left + plotW / 2, h - 6);

    ctx.save();
    ctx.translate(14, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Density f(x) [1/mm]', 0, 0);
    ctx.restore();

    // 3. Bell curve outline
    ctx.beginPath();
    const curveSteps = 240;
    for (let i = 0; i <= curveSteps; i++) {
      const xv = minX + (i / curveSteps) * (maxX - minX);
      const px = toPxX(xv);
      const py = toPxY(normalPdf(xv, mu, sigma));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 4. Vertical markers for LSL, USL, Mean, and Selected x
    function drawMarker(xVal, color, label, dashed = true) {
      if (xVal < minX || xVal > maxX) return;
      const px = toPxX(xVal);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      if (dashed) ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, baseY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = color;
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, px, pad.top - 7);
    }

    drawMarker(lsl, '#dc2626', 'LSL');
    drawMarker(usl, '#d97706', 'USL');
    drawMarker(mu, '#64748b', 'μ');

    // Selected x point on the curve
    if (xSel >= minX && xSel <= maxX) {
      const px = toPxX(xSel);
      const py = toPxY(normalPdf(xSel, mu, sigma));
      ctx.save();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([2, 2]);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px, baseY);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#2563eb';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function updateNormalModule() {
    const mu = parseFloat(normalInputs.mu.value);
    const sigma = parseFloat(normalInputs.sigma.value);
    const lsl = parseFloat(normalInputs.lsl.value);
    const usl = parseFloat(normalInputs.usl.value);
    const xSel = parseFloat(normalInputs.x.value);

    if ([mu, sigma, lsl, usl, xSel].some((v) => Number.isNaN(v))) {
      clearNormalOutputs('Please enter valid numbers for all parameters.');
      return;
    }
    if (sigma <= 0) {
      clearNormalOutputs('Standard deviation (σ) must be greater than 0 mm.');
      return;
    }
    if (lsl >= usl) {
      clearNormalOutputs('Lower specification limit (LSL) must be strictly less than upper limit (USL).');
      return;
    }

    normalOutputs.error.hidden = true;

    const pdfVal = normalPdf(xSel, mu, sigma);
    const pBelow = normalCdf(lsl, mu, sigma);
    const pAbove = 1 - normalCdf(usl, mu, sigma);
    const pPass = Math.max(0, normalCdf(usl, mu, sigma) - pBelow);
    const pDefect = pBelow + pAbove;

    const zLsl = (lsl - mu) / sigma;
    const zUsl = (usl - mu) / sigma;

    normalOutputs.xLabel.textContent = `${xSel.toFixed(2)} mm`;
    normalOutputs.pdf.textContent = `${pdfVal.toFixed(4)} mm⁻¹`;
    normalOutputs.pass.textContent = `${pPass.toFixed(4)} (${formatPct(pPass)})`;
    normalOutputs.below.textContent = `${pBelow.toFixed(4)} (${formatPct(pBelow)})`;
    normalOutputs.above.textContent = `${pAbove.toFixed(4)} (${formatPct(pAbove)})`;
    normalOutputs.defect.textContent = `${formatPct(pDefect)}`;
    normalOutputs.z.textContent = `${zLsl.toFixed(2)} / ${zUsl.toFixed(2)}`;

    // Plain-language quality-control interpretation
    const defectPct = pDefect * 100;
    const passPct = pPass * 100;
    const midpoint = (lsl + usl) / 2;
    const offset = mu - midpoint;

    let statusClass = 'status-good';
    let headline = 'Process is well within specification limits.';
    if (defectPct > 5) {
      statusClass = 'status-bad';
      headline = 'High defect rate detected — process adjustment recommended.';
    } else if (defectPct > 0.5) {
      statusClass = 'status-warn';
      headline = 'Moderate defect rate — monitor process variation closely.';
    }

    let driftNote = 'The process mean is well-centered between the lower and upper limits.';
    if (Math.abs(offset) > 0.1 * sigma) {
      const direction = offset > 0 ? 'above' : 'below';
      driftNote = `Note that the mean (${mu.toFixed(2)} mm) is shifted ${direction} the specification midpoint (${midpoint.toFixed(2)} mm), creating more defects on one side.`;
    }

    normalOutputs.interpretation.className = `interpretation-box ${statusClass}`;
    normalOutputs.interpretation.innerHTML = `
      <p>
        <strong>${headline}</strong> About <strong>${passPct.toFixed(2)}%</strong> of shafts are
        expected to meet the [${lsl.toFixed(2)} mm, ${usl.toFixed(2)} mm] specification, while
        <strong>${defectPct.toFixed(2)}%</strong> will be defective
        (${formatPct(pBelow)} too small, ${formatPct(pAbove)} too large). ${driftNote}
      </p>
    `;

    drawNormalChart(mu, sigma, lsl, usl, xSel);
  }

  Object.values(normalInputs).forEach((inputEl) => {
    if (inputEl) {
      inputEl.addEventListener('input', updateNormalModule);
      inputEl.addEventListener('change', updateNormalModule);
    }
  });

  // Initialize Module 1 on load
  updateNormalModule();

  // =========================================================================
  // Module 2: Exponential Distribution — Cloud Request Inter-arrival Time
  // =========================================================================
  const expInputs = {
    lambdaMin: document.getElementById('exp-lambda'),
    t: document.getElementById('exp-time'),
    t1: document.getElementById('exp-t1'),
    t2: document.getElementById('exp-t2'),
  };

  const expOutputs = {
    error: document.getElementById('exp-error'),
    lambdaSecLabel: document.getElementById('exp-lambda-sec-label'),
    mean: document.getElementById('exp-res-mean'),
    variance: document.getElementById('exp-res-var'),
    le: document.getElementById('exp-res-le'),
    gt: document.getElementById('exp-res-gt'),
    cond: document.getElementById('exp-res-cond'),
    interpretation: document.getElementById('exp-interpretation'),
    canvas: document.getElementById('exp-canvas'),
  };

  function expPdf(t, lambdaSec) {
    return t < 0 ? 0 : lambdaSec * Math.exp(-lambdaSec * t);
  }

  function clearExpOutputs(message) {
    expOutputs.error.textContent = message;
    expOutputs.error.hidden = false;

    expOutputs.lambdaSecLabel.textContent = '-- req/s';
    expOutputs.mean.textContent = '--';
    expOutputs.variance.textContent = '--';
    expOutputs.le.textContent = '--';
    expOutputs.gt.textContent = '--';
    expOutputs.cond.textContent = '--';

    expOutputs.interpretation.className = 'interpretation-box status-bad';
    expOutputs.interpretation.innerHTML = `<p><strong>Invalid Input:</strong> ${message}</p>`;

    drawPlaceholderCanvas('exp-canvas', 'Fix input parameters to view distribution');
  }

  function drawExpChart(lambdaSec, tVal, meanSec) {
    const canvas = expOutputs.canvas;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    const pad = { top: 24, right: 24, bottom: 42, left: 54 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    ctx.clearRect(0, 0, w, h);

    const maxT = Math.max(meanSec * 4.5, tVal * 1.4, 1);
    const maxY = lambdaSec * 1.12;

    const toPxX = (xVal) => pad.left + (xVal / maxT) * plotW;
    const toPxY = (yVal) => pad.top + plotH - (yVal / maxY) * plotH;
    const baseY = toPxY(0);

    function shadeExpRegion(a, b, fillStyle) {
      const startT = Math.max(0, a);
      const endT = Math.min(maxT, b);
      if (endT <= startT) return;

      const steps = 120;
      ctx.beginPath();
      ctx.moveTo(toPxX(startT), baseY);
      for (let i = 0; i <= steps; i++) {
        const tv = startT + (i / steps) * (endT - startT);
        ctx.lineTo(toPxX(tv), toPxY(expPdf(tv, lambdaSec)));
      }
      ctx.lineTo(toPxX(endT), baseY);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }

    // Shade P(T <= t) and P(T > t)
    shadeExpRegion(0, tVal, 'rgba(37, 99, 235, 0.30)');
    shadeExpRegion(tVal, maxT, 'rgba(245, 158, 11, 0.28)');

    // Axes
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, baseY);
    ctx.lineTo(w - pad.right, baseY);
    ctx.stroke();

    // X-axis ticks
    ctx.fillStyle = '#475569';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i <= 4; i++) {
      const tickT = (i / 4) * maxT;
      const px = toPxX(tickT);
      ctx.beginPath();
      ctx.moveTo(px, baseY);
      ctx.lineTo(px, baseY + 5);
      ctx.strokeStyle = '#94a3b8';
      ctx.stroke();
      ctx.fillText(`${tickT.toFixed(1)}`, px, baseY + 18);
    }

    // Axis titles
    ctx.fillStyle = '#334155';
    ctx.font = '11px sans-serif';
    ctx.fillText('Inter-arrival Time t (seconds)', pad.left + plotW / 2, h - 6);

    ctx.save();
    ctx.translate(14, pad.top + plotH / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText('Density f(t) [1/s]', 0, 0);
    ctx.restore();

    // Exponential curve
    ctx.beginPath();
    const steps = 200;
    for (let i = 0; i <= steps; i++) {
      const tv = (i / steps) * maxT;
      const px = toPxX(tv);
      const py = toPxY(expPdf(tv, lambdaSec));
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Vertical marker for t
    if (tVal <= maxT) {
      const px = toPxX(tVal);
      ctx.save();
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, baseY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#2563eb';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(`t=${tVal.toFixed(1)}s`, px, pad.top - 7);
    }

    // Vertical marker for mean (1/lambda)
    if (meanSec <= maxT) {
      const px = toPxX(meanSec);
      ctx.save();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(px, pad.top + 10);
      ctx.lineTo(px, baseY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px sans-serif';
      ctx.fillText(`Mean=${meanSec.toFixed(1)}s`, px, pad.top + 8);
    }
  }

  function updateExpModule() {
    const lambdaMin = parseFloat(expInputs.lambdaMin.value);
    const t = parseFloat(expInputs.t.value);
    const t1 = parseFloat(expInputs.t1.value);
    const t2 = parseFloat(expInputs.t2.value);

    if ([lambdaMin, t, t1, t2].some((v) => Number.isNaN(v))) {
      clearExpOutputs('Please enter valid numbers for all parameters.');
      return;
    }
    if (lambdaMin <= 0) {
      clearExpOutputs('Arrival rate (λ) must be greater than 0 requests/minute.');
      return;
    }
    if (t < 0 || t1 < 0) {
      clearExpOutputs('Time thresholds (t and t₁) must be 0 seconds or greater.');
      return;
    }
    if (t2 < t1) {
      clearExpOutputs('Conditional end time (t₂) must be greater than or equal to t₁.');
      return;
    }

    expOutputs.error.hidden = true;

    const lambdaSec = lambdaMin / 60;
    const meanSec = 1 / lambdaSec;
    const varSec2 = 1 / (lambdaSec * lambdaSec);
    const pLe = 1 - Math.exp(-lambdaSec * t);
    const pGt = Math.exp(-lambdaSec * t);
    const deltaT = t2 - t1;
    const pCond = Math.exp(-lambdaSec * deltaT);

    expOutputs.lambdaSecLabel.textContent = `${lambdaSec.toFixed(4)} req/s`;
    expOutputs.mean.textContent = `${meanSec.toFixed(2)} s`;
    expOutputs.variance.textContent = `${varSec2.toFixed(2)} s²`;
    expOutputs.le.textContent = `${pLe.toFixed(4)} (${formatPct(pLe)})`;
    expOutputs.gt.textContent = `${pGt.toFixed(4)} (${formatPct(pGt)})`;
    expOutputs.cond.textContent = `${pCond.toFixed(4)} (${formatPct(pCond)})`;

    expOutputs.interpretation.className = 'interpretation-box status-good';
    expOutputs.interpretation.innerHTML = `
      <p>
        <strong>Traffic Summary:</strong> At <strong>${lambdaMin.toFixed(1)} req/min</strong>
        (${lambdaSec.toFixed(3)} req/s), a new request arrives every <strong>${meanSec.toFixed(2)} s</strong>
        on average (variance <strong>${varSec2.toFixed(2)} s²</strong>). There is a
        <strong>${formatPct(pLe)}</strong> chance the next request arrives within <strong>${t.toFixed(1)} s</strong>,
        and a <strong>${formatPct(pGt)}</strong> chance the gap exceeds ${t.toFixed(1)} s.
      </p>
      <p style="margin-top: 0.5rem;">
        <strong>Memoryless Property:</strong> Even if the server has already waited
        <strong>${t1.toFixed(1)} s</strong> without a request, the chance of waiting past
        <strong>${t2.toFixed(1)} s</strong> (${deltaT.toFixed(1)} s longer) is
        <strong>${formatPct(pCond)}</strong>—identical to waiting ${deltaT.toFixed(1)} s from scratch!
        Past idle time does not make the next arrival "overdue" under a constant-rate Poisson process.
        (Remember: this models time <em>between</em> arrivals, not server response time.)
      </p>
    `;

    drawExpChart(lambdaSec, t, meanSec);
  }

  Object.values(expInputs).forEach((inputEl) => {
    if (inputEl) {
      inputEl.addEventListener('input', updateExpModule);
      inputEl.addEventListener('change', updateExpModule);
    }
  });

  // Initialize Module 2 on load
  updateExpModule();

  // =========================================================================
  // Module 3: Central Limit Theorem (Warehouse Processing Time)
  // =========================================================================
  const cltInputs = {
    popMean: document.getElementById('clt-pop-mean'),
    popSd: document.getElementById('clt-pop-sd'),
    sampleSize: document.getElementById('clt-sample-size'),
    numBatches: document.getElementById('clt-num-samples'),
  };

  const cltOutputs = {
    error: document.getElementById('clt-error'),
    runBtn: document.getElementById('clt-run-btn'),
    nLabel: document.getElementById('clt-n-label'),
    mean: document.getElementById('clt-res-mean'),
    seTh: document.getElementById('clt-res-se-th'),
    seEmp: document.getElementById('clt-res-se-emp'),
    compare: document.getElementById('clt-res-compare'),
    interpretation: document.getElementById('clt-interpretation'),
    canvas: document.getElementById('clt-canvas'),
  };

  function sampleStandardNormal() {
    let u1 = 0;
    let u2 = 0;
    while (u1 === 0) u1 = Math.random();
    while (u2 === 0) u2 = Math.random();
    return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  }

  function sampleGamma(shape, scale) {
    if (shape < 1) {
      const u = Math.random() || 1e-12;
      return sampleGamma(1 + shape, scale) * Math.pow(u, 1 / shape);
    }
    const d = shape - 1 / 3;
    const c = 1 / Math.sqrt(9 * d);
    while (true) {
      let x = sampleStandardNormal();
      let v = 1 + c * x;
      if (v <= 0) continue;
      v = v * v * v;
      const u = Math.random();
      if (u < 1 - 0.0331 * x * x * x * x) return d * v * scale;
      if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v * scale;
    }
  }

  function sampleSkewedOrderTime(popMean, popSd) {
    // When popMean == popSd, exact Exponential(mean = popMean)
    if (Math.abs(popMean - popSd) < 1e-9) {
      const u = Math.random() || 1e-12;
      return -popMean * Math.log(u);
    }
    // General positively skewed Gamma with matching mean and SD
    const shape = (popMean * popMean) / (popSd * popSd);
    const scale = (popSd * popSd) / popMean;
    return sampleGamma(shape, scale);
  }

  function simulateBatchMeans(popMean, popSd, n, numBatches) {
    const means = new Array(numBatches);
    let sumMeans = 0;
    for (let b = 0; b < numBatches; b++) {
      let batchSum = 0;
      for (let i = 0; i < n; i++) {
        batchSum += sampleSkewedOrderTime(popMean, popSd);
      }
      const m = batchSum / n;
      means[b] = m;
      sumMeans += m;
    }
    const meanOfMeans = sumMeans / numBatches;
    let sqDiff = 0;
    for (let b = 0; b < numBatches; b++) {
      const diff = means[b] - meanOfMeans;
      sqDiff += diff * diff;
    }
    const empSe = Math.sqrt(sqDiff / Math.max(1, numBatches - 1));
    const thSe = popSd / Math.sqrt(n);
    return { n, means, meanOfMeans, empSe, thSe };
  }

  function drawCltPanel(ctx, sim, popMean, x0, y0, pw, ph, isHighlighted) {
    const pad = { top: 24, right: 10, bottom: 28, left: 32 };
    const plotW = pw - pad.left - pad.right;
    const plotH = ph - pad.top - pad.bottom;

    // Panel card background
    ctx.save();
    ctx.fillStyle = isHighlighted ? '#f0f7ff' : '#ffffff';
    ctx.strokeStyle = isHighlighted ? '#2563eb' : '#e2e8f0';
    ctx.lineWidth = isHighlighted ? 1.6 : 1;
    ctx.fillRect(x0, y0, pw, ph);
    ctx.strokeRect(x0, y0, pw, ph);
    ctx.restore();

    const vals = sim.means;
    let minV = Infinity;
    let maxV = -Infinity;
    for (let i = 0; i < vals.length; i++) {
      if (vals[i] < minV) minV = vals[i];
      if (vals[i] > maxV) maxV = vals[i];
    }
    minV = Math.max(0, Math.min(minV, popMean - 3.5 * sim.thSe));
    maxV = Math.max(maxV, popMean + 3.5 * sim.thSe);
    if (maxV <= minV) maxV = minV + 1;

    const bins = 24;
    const binW = (maxV - minV) / bins;
    const counts = new Array(bins).fill(0);
    for (let i = 0; i < vals.length; i++) {
      let idx = Math.floor((vals[i] - minV) / binW);
      if (idx < 0) idx = 0;
      if (idx >= bins) idx = bins - 1;
      counts[idx]++;
    }
    const densities = counts.map((c) => c / (vals.length * binW));
    let maxY = Math.max(...densities);
    const normPeak = normalPdf(popMean, popMean, sim.thSe);
    maxY = Math.max(maxY, normPeak) * 1.15;

    const toPxX = (v) => x0 + pad.left + ((v - minV) / (maxV - minV)) * plotW;
    const toPxY = (d) => y0 + pad.top + plotH - (d / maxY) * plotH;
    const baseY = toPxY(0);

    // Histogram bars
    ctx.fillStyle = 'rgba(41, 128, 185, 0.65)';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < bins; i++) {
      const bx = toPxX(minV + i * binW);
      const bx2 = toPxX(minV + (i + 1) * binW);
      const by = toPxY(densities[i]);
      ctx.fillRect(bx, by, Math.max(1, bx2 - bx), baseY - by);
      ctx.strokeRect(bx, by, Math.max(1, bx2 - bx), baseY - by);
    }

    // Theoretical Normal curve overlay
    ctx.beginPath();
    const steps = 100;
    for (let i = 0; i <= steps; i++) {
      const xv = minV + (i / steps) * (maxV - minV);
      const yv = normalPdf(xv, popMean, sim.thSe);
      const px = toPxX(xv);
      const py = toPxY(yv);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Population mean line
    const meanPx = toPxX(popMean);
    ctx.save();
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(meanPx, y0 + pad.top);
    ctx.lineTo(meanPx, baseY);
    ctx.stroke();
    ctx.restore();

    // Axes
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0 + pad.left, y0 + pad.top);
    ctx.lineTo(x0 + pad.left, baseY);
    ctx.lineTo(x0 + pad.left + plotW, baseY);
    ctx.stroke();

    // Title
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 10.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`n = ${sim.n} (Th SE=${sim.thSe.toFixed(2)}, Emp=${sim.empSe.toFixed(2)})`, x0 + pad.left + plotW / 2, y0 + 14);

    // X ticks (min, mean, max)
    ctx.fillStyle = '#475569';
    ctx.font = '9.5px sans-serif';
    ctx.fillText(minV.toFixed(1), x0 + pad.left, baseY + 12);
    ctx.fillText(popMean.toFixed(1), meanPx, baseY + 12);
    ctx.fillText(maxV.toFixed(1), x0 + pad.left + plotW, baseY + 12);
  }

  function drawPlaceholderCanvas(canvasId, label) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#64748b';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, w / 2, h / 2);
  }

  function clearCltOutputs(message) {
    cltOutputs.error.textContent = message;
    cltOutputs.error.hidden = false;
    cltOutputs.mean.textContent = '--';
    cltOutputs.seTh.textContent = '--';
    cltOutputs.seEmp.textContent = '--';
    cltOutputs.compare.innerHTML = '';
    cltOutputs.interpretation.className = 'interpretation-box status-bad';
    cltOutputs.interpretation.innerHTML = `<p><strong>Invalid Input:</strong> ${message}</p>`;
    drawPlaceholderCanvas('clt-canvas', 'Fix input parameters to run CLT simulation');
  }

  function updateCltModule() {
    const popMean = parseFloat(cltInputs.popMean.value);
    const popSd = parseFloat(cltInputs.popSd.value);
    const nSelected = parseInt(cltInputs.sampleSize.value, 10);
    const numBatches = parseInt(cltInputs.numBatches.value, 10);

    if ([popMean, popSd, nSelected, numBatches].some((v) => Number.isNaN(v))) {
      clearCltOutputs('Please enter valid numbers for all parameters.');
      return;
    }
    if (popMean <= 0 || popSd <= 0) {
      clearCltOutputs('Population mean (μ) and standard deviation (σ) must be greater than 0.');
      return;
    }
    if (nSelected < 1 || nSelected > 500) {
      clearCltOutputs('Batch size (n) must be between 1 and 500.');
      return;
    }
    if (numBatches < 50 || numBatches > 5000) {
      clearCltOutputs('Number of simulated batches must be between 50 and 5000.');
      return;
    }

    cltOutputs.error.hidden = true;

    const compareNs = [1, 5, 30, 50];
    const sims = compareNs.map((nVal) => simulateBatchMeans(popMean, popSd, nVal, numBatches));
    const selectedSim = compareNs.includes(nSelected)
      ? sims.find((s) => s.n === nSelected)
      : simulateBatchMeans(popMean, popSd, nSelected, numBatches);

    cltOutputs.nLabel.textContent = String(nSelected);
    cltOutputs.mean.textContent = `${popMean.toFixed(2)} min / ${selectedSim.meanOfMeans.toFixed(3)} min`;
    cltOutputs.seTh.textContent = `${selectedSim.thSe.toFixed(4)} min`;
    cltOutputs.seEmp.textContent = `${selectedSim.empSe.toFixed(4)} min`;

    cltOutputs.compare.innerHTML = sims
      .map(
        (s) =>
          `<div style="display:flex;justify-content:space-between;padding:2px 0;border-bottom:1px dashed #e2e8f0;">` +
          `<span>n = ${s.n}</span>` +
          `<span>Mean = ${s.meanOfMeans.toFixed(3)} min</span>` +
          `<span>Theory SE = ${s.thSe.toFixed(4)} | Emp SE = ${s.empSe.toFixed(4)}</span>` +
          `</div>`
      )
      .join('');

    const canvas = cltOutputs.canvas;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const gap = 8;
      const pw = (w - gap * 3) / 2;
      const ph = (h - gap * 3) / 2;
      const positions = [
        [gap, gap],
        [gap * 2 + pw, gap],
        [gap, gap * 2 + ph],
        [gap * 2 + pw, gap * 2 + ph],
      ];
      sims.forEach((sim, idx) => {
        const [px, py] = positions[idx];
        drawCltPanel(ctx, sim, popMean, px, py, pw, ph, sim.n === nSelected);
      });
    }

    const popType = Math.abs(popMean - popSd) < 1e-9
      ? `skewed Exponential(μ = ${popMean.toFixed(1)} min, σ = ${popSd.toFixed(1)} min)`
      : `positively skewed Gamma(μ = ${popMean.toFixed(1)} min, σ = ${popSd.toFixed(1)} min)`;

    cltOutputs.interpretation.className = nSelected >= 30 ? 'interpretation-box status-good' : 'interpretation-box status-warn';
    cltOutputs.interpretation.innerHTML = `
      <p>
        <strong>CLT Simulation Summary (${numBatches} batches from ${popType}):</strong>
        At <strong>n = 1</strong>, individual order times are strongly right-skewed (Empirical SE = <strong>${sims[0].empSe.toFixed(3)} min</strong>).
        As batch size increases to <strong>n = ${nSelected}</strong>, the sampling distribution of batch means becomes symmetric and bell-shaped around
        <strong>${selectedSim.meanOfMeans.toFixed(3)} min</strong>, with Empirical SE = <strong>${selectedSim.empSe.toFixed(4)} min</strong>
        closely matching Theoretical SE = &sigma;/&radic;n = <strong>${selectedSim.thSe.toFixed(4)} min</strong>.
      </p>
      <p style="margin-top: 0.45rem;">
        <strong>Warehouse Impact:</strong> Averaging batches of 30+ orders cuts variability by more than 5.4&times; compared to single orders,
        allowing managers to forecast shift completion times reliably using the Normal approximation.
      </p>
    `;
  }

  if (cltOutputs.runBtn) {
    cltOutputs.runBtn.addEventListener('click', updateCltModule);
  }
  Object.values(cltInputs).forEach((inputEl) => {
    if (inputEl) {
      inputEl.addEventListener('input', updateCltModule);
      inputEl.addEventListener('change', updateCltModule);
    }
  });

  // Initialize Module 3 on load
  updateCltModule();
})();
